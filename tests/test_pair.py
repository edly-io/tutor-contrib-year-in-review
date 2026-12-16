"""StatType.PAIR (empty rule, summary line) and the `illustration` field of the API."""

import pytest

from year_in_review.stats.base import BaseStat, StatType


class Feedback(BaseStat):
    abstract = True  # only used for its methods
    id = "feedback_pair_test"
    title = "Feedback"
    type = StatType.PAIR
    illustration = "chat"

    def compute(self, ctx):
        return None


def pair(*values):
    return {"values": [{"label": label, "value": value} for label, value in values]}


@pytest.mark.parametrize(
    "data",
    [pair(("given", 0), ("received", 0)), pair(("given", None), ("received", "x")), {"values": []}],
)
def test_pair_with_only_zeros_is_empty(data):
    assert Feedback().is_empty(data)
    assert Feedback().get_summary(data) is None


def test_pair_with_any_value_is_not_empty():
    assert not Feedback().is_empty(pair(("given", 0), ("received", 3)))


def test_pair_summary_names_every_part():
    summary = Feedback().get_summary(pair(("given", 1200), ("received", 8), ("evaluated", 2.5)))
    assert summary == {
        "label": "Feedback",
        "value": "1,200 given · 8 received · 2.5 evaluated",
        "parts": [
            {"label": "given", "value": 1200},
            {"label": "received", "value": 8},
            {"label": "evaluated", "value": 2.5},
        ],
    }


def test_pair_summary_skips_non_numbers():
    summary = Feedback().get_summary(pair(("given", 3), ("received", True)))
    assert summary["value"] == "3 given"


def test_representation_has_the_illustration():
    data = pair(("given", 1), ("received", 2))
    representation = Feedback().to_representation(data)
    assert representation["type"] == "pair"
    assert representation["illustration"] == "chat"
    assert representation["summary"]["value"] == "1 given · 2 received"


def test_representation_without_illustration_is_null():
    class Plain(Feedback):
        illustration = "  "

    assert Plain().to_representation({"value": 1})["illustration"] is None
