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
