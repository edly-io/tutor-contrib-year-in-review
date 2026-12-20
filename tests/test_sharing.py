"""Public sharing: model fields, enable API, public API and public page."""

import json
import re
import uuid
from datetime import UTC, datetime

import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.urls import reverse
from rest_framework.test import APIClient

from year_in_review import registry, services, sharing
from year_in_review.models import UserYearReview
from year_in_review.stats.base import BaseStat, Service

pytestmark = pytest.mark.django_db

IN_WINDOW = datetime(2026, 12, 14, 12, 0, tzinfo=UTC)
OUTSIDE_WINDOW = datetime(2026, 6, 1, tzinfo=UTC)
COMPUTED: list[str] = []


class ShareRoot(BaseStat):
    abstract = True

    def compute(self, ctx):
        COMPUTED.append(self.id)
        return {"value": 99}


class ShareBadges(ShareRoot):
    id = "share_badges"
    title = "Badges earned"
    order = 1


class ShareDays(ShareRoot):
    id = "share_days"
    title = "Days you learned"
    order = 2


class SharePrivate(ShareRoot):
    id = "share_private"
    title = "Private notes"
    order = 3
    public = False


class ShareStaffOnly(ShareRoot):
    id = "share_staff_only"
    title = "Staff only"
    order = 4

    def is_enabled(self, user, site=None):
        return user.is_staff


class ShareAuthor(ShareRoot):
    id = "share_author"
    title = "Library publishes"
    order = 5
    service = Service.CMS


class ShareEmpty(ShareRoot):
    id = "share_empty"
    title = "Empty"
    order = 6


@pytest.fixture(autouse=True)
def only_these_stats(monkeypatch):
    COMPUTED.clear()
    original = registry.stat_classes
    monkeypatch.setattr(registry, "stat_classes", lambda root=BaseStat: original(ShareRoot))


@pytest.fixture(autouse=True)
def in_window(monkeypatch):
    monkeypatch.setattr("django.utils.timezone.now", lambda: IN_WINDOW)


@pytest.fixture(autouse=True)
def no_remote(monkeypatch):
    calls = []
    monkeypatch.setattr(services, "request_remote_compute", lambda *args: calls.append(args))
    return calls


@pytest.fixture
def user():
    return get_user_model().objects.create(
        username="alex_rivera_42", email="alex.rivera@example.com", first_name="Alex Jordan", last_name="Rivera"
    )


@pytest.fixture
def client(user):
    api = APIClient()
    api.force_authenticate(user)
    return api


def entry(data):
    return {"data": data, "computed_at": IN_WINDOW.isoformat()}


def store_review(user, year=2026):
    services.save_results(
        user,
        year,
        "lms",
        {
            "share_badges": entry({"value": 14}),
            "share_days": entry({"value": 104, "unit": "days"}),
            "share_private": entry({"value": 3}),
            "share_staff_only": entry({"value": 1}),
            "share_empty": entry({"value": 0}),
        },
    )
    services.save_results(user, year, "cms", {"share_author": entry({"value": 7})})


def share(user, year=2026):
    return sharing.enable_sharing(user, year)


def enable(api):
    return api.post(reverse("year_in_review:share_enable"))


# ----------------------------------------------------------------------------------------- model


def test_rows_are_not_shared_and_have_no_share_id_by_default(user):
    services.save_results(user, 2026, "lms", {})
    row = UserYearReview.objects.get(user=user)
    assert row.is_shared is False
    assert row.share_id is None


def test_many_unshared_rows_coexist(user):
    """share_id is unique, but NULL (not shared) is not a value: any number of rows may have it."""
    others = [get_user_model().objects.create(username=f"other{i}") for i in range(3)]
    for person in [user, *others]:
        services.save_results(person, 2026, "lms", {})
        services.save_results(person, 2026, "cms", {})
    services.bulk_save_results(2025, "lms", {person.id: {} for person in [user, *others]})
    assert UserYearReview.objects.filter(share_id__isnull=True).count() == 12


def test_share_id_is_unique(user):
    row = share(user)
    from django.db import IntegrityError, transaction

    with pytest.raises(IntegrityError), transaction.atomic():
        UserYearReview.objects.create(user=user, year=2025, service="lms", updated_at=IN_WINDOW, share_id=row.share_id)


def test_enable_sharing_makes_the_id_once(user):
    row = share(user)
    assert row.is_shared is True
    assert isinstance(row.share_id, uuid.UUID)
    again = share(user)
    assert again.pk == row.pk
    assert again.share_id == row.share_id
    # Stopped and shared again: still the same link.
    sharing.disable_sharing(user, 2026)
    assert UserYearReview.objects.get(pk=row.pk).is_shared is False
    assert share(user).share_id == row.share_id


def test_upserts_keep_share_id_and_is_shared(user):
    row = share(user)
    services.save_results(user, 2026, "lms", {"share_badges": entry({"value": 1})})
    services.bulk_save_results(2026, "lms", {user.id: {"share_badges": entry({"value": 2})}})
    services.compute_for_users([user], 2026, [ShareBadges()], services.task_config(), force=True)

    shared_id = row.share_id
    row.refresh_from_db()
    assert row.is_shared is True
    assert row.share_id == shared_id
    assert row.results["share_badges"]["data"] == {"value": 99}


def test_upserts_do_not_share(user):
    services.save_results(user, 2026, "lms", {"share_badges": entry({"value": 1})})
    services.bulk_save_results(2026, "lms", {user.id: {"share_badges": entry({"value": 2})}})
    row = UserYearReview.objects.get(user=user, service="lms")
    assert (row.is_shared, row.share_id) == (False, None)


def test_migrations_are_up_to_date():
    call_command("makemigrations", "year_in_review", "--check", "--dry-run", verbosity=0)


# ------------------------------------------------------------------------------------ enable API


def test_enable_api_shares_and_makes_the_link(client, user):
    response = enable(client)
    assert response.status_code == 200
    assert response["Cache-Control"] == "private, no-store"
    row = UserYearReview.objects.get(user=user, year=2026, service="lms")
    assert row.is_shared is True
    assert isinstance(row.share_id, uuid.UUID)
    assert response.json() == {"enabled": True, "share_url": f"http://testserver/year-in-review/shared/{row.share_id}/"}


def test_enable_api_is_idempotent(client, user):
    first = enable(client).json()
    second = enable(client).json()
    assert first == second
    assert UserYearReview.objects.filter(user=user).count() == 1


def test_enable_api_keeps_stored_results(client, user):
    store_review(user)
    enable(client)
    assert services.load_results(user, 2026)["share_badges"]["data"] == {"value": 14}
    assert COMPUTED == []
    assert UserYearReview.objects.get(user=user, service="cms").share_id is None


def test_enable_api_only_shares_the_requesting_users_review(client, user):
    other = get_user_model().objects.create(username="other")
    store_review(other)
    url = f"{reverse('year_in_review:share_enable')}?user_id={other.id}&username={other.username}"
    for body in ({"user_id": other.id}, {"user": other.username, "username": other.username}):
        assert client.post(url, body, format="json").status_code == 200
    assert not UserYearReview.objects.filter(user=other, is_shared=True).exists()
    assert not UserYearReview.objects.filter(user=other, share_id__isnull=False).exists()
    assert UserYearReview.objects.get(user=user, service="lms").is_shared is True


def test_enable_api_needs_a_login(user):
    assert enable(APIClient()).status_code in (401, 403)
    assert not UserYearReview.objects.exists()


@pytest.mark.parametrize("method", ["get", "put", "patch", "delete"])
def test_enable_api_is_post_only(client, method):
    assert getattr(client, method)(reverse("year_in_review:share_enable")).status_code == 405
    assert not UserYearReview.objects.exists()


def test_enable_api_404_for_inactive_accounts(user):
    user.is_active = False
    user.save()
    api = APIClient()
    api.force_authenticate(user)
    assert enable(api).status_code == 404
    assert not UserYearReview.objects.exists()


def test_enable_api_404_outside_window(client, monkeypatch):
    monkeypatch.setattr("django.utils.timezone.now", lambda: OUTSIDE_WINDOW)
    assert enable(client).status_code == 404
    assert not UserYearReview.objects.exists()


@pytest.mark.parametrize("config", [{"ENABLED": False}, {"ENABLED": True, "SHARING_ENABLED": False}])
def test_enable_api_404_when_disabled(settings, client, config):
    settings.YEAR_IN_REVIEW = config
    response = enable(client)
    assert response.status_code == 404
    assert response["Cache-Control"] == "private, no-store"
    assert not UserYearReview.objects.exists()


def test_old_share_endpoint_is_gone(client):
    assert client.get("/api/year-in-review/v1/me/share/").status_code == 404


# --------------------------------------------------------------------------------- me: share block


def test_me_share_block_before_sharing(client, user):
    review = client.get(reverse("year_in_review:me")).json()
    assert review["share"] == {"available": True, "enabled": False, "share_url": None}
    # Reading the review makes no share id.
    assert not UserYearReview.objects.filter(share_id__isnull=False).exists()


def test_me_share_block_after_sharing(client, user):
    url = enable(client).json()["share_url"]
    review = client.get(reverse("year_in_review:me")).json()
    assert review["share"] == {"available": True, "enabled": True, "share_url": url}


def test_me_share_block_when_sharing_is_off(settings, client, user):
    share(user)
    settings.YEAR_IN_REVIEW = {"ENABLED": True, "SHARING_ENABLED": False}
    review = client.get(reverse("year_in_review:me")).json()
    assert review["available"] is True
    assert review["share"] == {"available": False, "enabled": True, "share_url": None}


def test_me_share_block_for_inactive_accounts(user):
    user.is_active = False
    user.save()
    api = APIClient()
    api.force_authenticate(user)
    assert api.get(reverse("year_in_review:me")).json()["share"] == {
        "available": False,
        "enabled": False,
        "share_url": None,
    }


def test_me_has_no_share_block_when_the_review_is_not_available(client, monkeypatch):
    monkeypatch.setattr("django.utils.timezone.now", lambda: OUTSIDE_WINDOW)
    review = client.get(reverse("year_in_review:me")).json()
    assert review["available"] is False
    assert "share" not in review


# ------------------------------------------------------------------------------------ public API


def public(share_id):
    return APIClient().get(reverse("year_in_review:shared", kwargs={"share_id": share_id}))


def test_public_api_404_when_not_shared(user):
    store_review(user)
    row = share(user)
    sharing.disable_sharing(user, 2026)
    assert public(row.share_id).status_code == 404


def test_unsharing_hides_the_review_at_once_and_nothing_is_cacheable(user):
    """A review seen while shared must not stay visible (from a cache) after its owner unshares."""
    store_review(user)
    row = share(user)
    page_url = f"/year-in-review/shared/{row.share_id}/"
    shared_api, shared_page = public(row.share_id), APIClient().get(page_url)
    assert (shared_api.status_code, shared_page.status_code) == (200, 200)
    for response in (shared_api, shared_page):
        assert response["Cache-Control"] == "no-store"
    UserYearReview.objects.filter(pk=row.pk).update(is_shared=False)  # e.g. set in the admin or shell
    assert public(row.share_id).status_code == 404
    assert APIClient().get(page_url).status_code == 404


def test_public_endpoints_ignore_rows_without_a_share_id(user):
    store_review(user)
    # A row marked shared but without an id (never made by the API) is not reachable.
    UserYearReview.objects.filter(user=user).update(is_shared=True)
    for share_id in (uuid.uuid4(), None, "", "not-a-uuid", "None"):
        assert sharing.get_shared_row(share_id) is None
        assert sharing.build_public_review(share_id) is None
    assert public(uuid.uuid4()).status_code == 404
    assert page(uuid.uuid4()).status_code == 404
    assert APIClient().get("/api/year-in-review/v1/shared/None/").status_code == 404
    assert APIClient().get("/year-in-review/shared/None/").status_code == 404


def test_public_api_404_for_unknown_ids_and_cms_rows(user):
    store_review(user)
    share(user)
    assert public(uuid.uuid4()).status_code == 404
    cms_row = UserYearReview.objects.get(user=user, service="cms")
    cms_id = uuid.uuid4()
    UserYearReview.objects.filter(pk=cms_row.pk).update(is_shared=True, share_id=cms_id)  # never read for sharing
    assert public(cms_id).status_code == 404


@pytest.mark.parametrize("config", [{"ENABLED": False}, {"ENABLED": True, "SHARING_ENABLED": False}])
def test_public_api_404_when_disabled(settings, user, config):
    store_review(user)
    row = share(user)
    settings.YEAR_IN_REVIEW = config
    assert public(row.share_id).status_code == 404


def test_public_api_404_for_inactive_owner(user):
    store_review(user)
    row = share(user)
    user.is_active = False
    user.save()
    assert public(row.share_id).status_code == 404


def test_public_api_serves_stored_results_only(user, no_remote):
    store_review(user)
    row = share(user)
    response = public(row.share_id)

    assert response.status_code == 200
    assert response["Cache-Control"] == "no-store"
    review = response.json()
    assert review["available"] is True
    assert review["public"] is True
    assert review["year"] == 2026
    assert review["owner"] == {"first_name": "Alex"}
    assert review["pending"] == []
    # Stored LMS and CMS results, in order; not the private (public=False), staff-only or empty ones.
    assert [card["id"] for card in review["stats"]] == ["share_badges", "share_days", "share_author"]
    assert review["stats"][0]["data"] == {"value": 14}
    assert COMPUTED == []
    assert no_remote == []


def test_public_api_shows_missing_stats_as_absent_without_computing(user):
    row = share(user)  # shared before anything was stored
    review = public(row.share_id).json()
    assert review["stats"] == []
    assert COMPUTED == []


def test_public_api_has_no_personal_data(user):
    store_review(user)
    row = share(user)
    body = public(row.share_id).content.decode()
    for value in ("alex_rivera_42", "alex.rivera@example.com", "Rivera", "Jordan"):
        assert value not in body
    review = json.loads(body)
    assert not re.search(rf'"(user_?id|id)":\s*{user.id}\b', body)
    assert set(review) == {"enabled", "available", "public", "year", "owner", "stats", "pending", "theme", "branding"}
    assert "timezone" not in review and "window" not in review and "share" not in review


def test_public_api_respects_disabled_stats(settings, user):
    store_review(user)
    row = share(user)
    settings.YEAR_IN_REVIEW = {"ENABLED": True, "DISABLED_STATS": ["share_days"]}
    assert [card["id"] for card in public(row.share_id).json()["stats"]] == ["share_badges", "share_author"]


def test_public_api_works_outside_the_window(user, monkeypatch):
    store_review(user)
    row = share(user)
    monkeypatch.setattr("django.utils.timezone.now", lambda: OUTSIDE_WINDOW)
    assert public(row.share_id).status_code == 200


def test_owner_first_name(user):
    assert sharing.owner_first_name(user) == "Alex"

    class Profile:
        name = "  Sam Lee "

    user.profile = Profile()
    assert sharing.owner_first_name(user) == "Sam"
    user.profile.name = ""
    user.first_name = ""
    assert sharing.owner_first_name(user) is None


# ----------------------------------------------------------------------------------- public page


def page(share_id):
    return APIClient().get(reverse("year_in_review:shared_page", kwargs={"share_id": share_id}))


def meta(html, attribute, name):
    match = re.search(rf'<meta {attribute}="{re.escape(name)}" content="([^"]*)"', html)
    return match and match.group(1)


def test_page_has_social_meta_tags(settings, user):
    settings.YEAR_IN_REVIEW = {"ENABLED": True, "MFE_URL": "https://apps.example.com/year-in-review/"}
    store_review(user)
    row = share(user)
    response = page(row.share_id)

    assert response.status_code == 200
    assert response["Cache-Control"] == "no-store"
    assert response["X-Robots-Tag"] == "noindex"
    html = response.content.decode()
    url = f"http://testserver/year-in-review/shared/{row.share_id}/"
    assert meta(html, "property", "og:title") == "Alex&#x27;s 2026 in review"
    assert meta(html, "property", "og:description") == (
        "Badges earned: 14 · Days you learned: 104 days · Library publishes: 7"
    )
    assert meta(html, "property", "og:url") == url
    assert meta(html, "property", "og:image") == "http://testserver/static/year_in_review/share.png"
    assert meta(html, "property", "og:image:width") == "1200"
    assert meta(html, "name", "twitter:card") == "summary_large_image"
    assert meta(html, "name", "twitter:image") == "http://testserver/static/year_in_review/share.png"
    story = f"https://apps.example.com/year-in-review/shared/{row.share_id}"
    assert f'<a href="{story}">' in html
    assert f'"{story}"' in html  # the redirect script's target
    for value in ("alex_rivera_42", "alex.rivera@example.com", "Rivera", "Private notes"):
        assert value not in html


def test_page_uses_the_theme_hero_image_and_a_neutral_title(settings, user):
    settings.YEAR_IN_REVIEW = {"ENABLED": True, "THEME": {"hero_image_url": "/static/hero.jpg"}}
    user.first_name = ""
    user.save()
    row = share(user)
    html = page(row.share_id).content.decode()
    assert meta(html, "property", "og:title") == "A 2026 in review"
    assert meta(html, "property", "og:image") == "http://testserver/static/hero.jpg"
    assert meta(html, "property", "og:image:width") is None
    assert meta(html, "property", "og:description") == "A year of learning, in review."
    assert "window.location.replace" not in html  # no MFE_URL: nowhere to send people


def test_page_404_when_not_shared(user):
    store_review(user)
    row = share(user)
    sharing.disable_sharing(user, 2026)
    assert page(row.share_id).status_code == 404
    assert page(uuid.uuid4()).status_code == 404


def test_page_404_when_sharing_is_off(settings, user):
    row = share(user)
    settings.YEAR_IN_REVIEW = {"ENABLED": True, "SHARING_ENABLED": False}
    assert page(row.share_id).status_code == 404


def test_me_and_public_reviews_carry_the_branding(settings, client, user):
    settings.PLATFORM_NAME = "My Open edX"
    settings.LOGO_URL = "https://cdn.example.com/logo.svg"
    settings.YEAR_IN_REVIEW = {**settings.YEAR_IN_REVIEW, "THEME": {"platform_name": "Toastmasters International"}}
    branding = {"platform_name": "Toastmasters International", "logo_url": "https://cdn.example.com/logo.svg"}
    assert client.get(reverse("year_in_review:me")).json()["branding"] == branding
    store_review(user)
    row = share(user)
    assert public(row.share_id).json()["branding"] == branding
