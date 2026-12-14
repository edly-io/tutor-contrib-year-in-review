"""Public API for stat authors: subclass BaseStat (or CountStat) in a discovered module."""

from .base import Audience, BaseStat, CountStat, Service, StatContext, StatType

__all__ = ["Audience", "BaseStat", "CountStat", "Service", "StatContext", "StatType"]

# Modules holding the built-in stats; registry.autodiscover() imports them.
BUILTIN_MODULES = ["year_in_review.stats.learner", "year_in_review.stats.author"]
