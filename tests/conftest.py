import gc

import pytest


@pytest.fixture(autouse=True)
def _drop_stat_classes_defined_in_tests():
    """Stats are found through BaseStat.__subclasses__(); classes defined inside a test stay
    reachable until collected, so collect them to keep tests independent."""
    yield
    gc.collect()
