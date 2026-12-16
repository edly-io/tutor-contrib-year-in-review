import pytest

from year_in_review.stats.base import BaseStat


class Plain(BaseStat):
    id = "plain_empty_test"
    abstract = True  # only used for is_empty()

    def compute(self, ctx):
        return None


@pytest.mark.parametrize(
    "data",
    [
        None,
        {},
        {"value": 0},
        {"value": None},
        {"value": 0, "items": []},
        {"labels": ["Jan", "Feb"], "values": [0, 0]},
        {"days": {}},
        {"days": {"2026-01-01": 0}},
        {"label": "Top course", "value": ""},
    ],
)
def test_empty_shapes(data):
    assert Plain().is_empty(data)


@pytest.mark.parametrize(
    "data",
    [
        {"value": 3},
        {"value": 2, "items": [{"label": "A"}]},
        {"value": 0, "items": [{"label": "A"}]},
        {"labels": ["Jan"], "values": [4]},
        {"days": {"2026-01-01": 2}},
        {"label": "Top course", "value": "Python"},
        {"custom": "shape"},
    ],
)
def test_non_empty_shapes(data):
    assert not Plain().is_empty(data)


class Shown(BaseStat):
    id = "shown_test"
    title = "Things"
    abstract = True

    def compute(self, ctx):
        return None


@pytest.mark.parametrize(
    "data, summary",
    [
        ({"value": 3, "unit": "days"}, {"label": "Things", "value": 3, "unit": "days"}),
        ({"value": 2, "items": [{"label": "A"}]}, {"label": "Things", "value": 2}),
        ({"labels": ["Jan", "Feb"], "values": [1, 4]}, {"label": "Things", "value": 5}),
        ({"days": {"2026-01-01": 2, "2026-01-02": 1}}, {"label": "Things", "value": 3}),
        ({"label": "Top", "value": "Python"}, {"label": "Things", "value": "Python"}),
        ({"value": 0}, None),
        ({"custom": "shape"}, None),
    ],
)
def test_summary(data, summary):
    assert Shown().get_summary(data) == summary


def test_background_image(settings):
    settings.LMS_ROOT_URL = "https://lms.example.com/"
    stat = Shown()
    assert stat.get_background_image() is None
    stat.background_image = "/static/yir/streak.jpg"
    assert stat.get_background_image() == "https://lms.example.com/static/yir/streak.jpg"
    stat.background_image = "https://cdn.example.com/a.png"
    assert stat.get_background_image() == "https://cdn.example.com/a.png"
    stat.background_image = "javascript:alert(1)"
    assert stat.get_background_image() is None


def test_override_changes_background_image():
    from year_in_review import registry

    class BgRoot(BaseStat):
        abstract = True

    class Builtin(BgRoot):
        id = "bg_builtin"

        def compute(self, ctx):
            return {"value": 1}

    class Custom(Builtin):
        background_image = "https://cdn.example.com/custom.jpg"

    (cls,) = registry.stat_classes(BgRoot)
    assert cls is Custom
    assert cls().to_representation({"value": 1})["background_image"] == "https://cdn.example.com/custom.jpg"
