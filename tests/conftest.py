"""Shared test setup."""
import pytest


@pytest.fixture(autouse=True)
def fresh_rate_limiter(monkeypatch):
    """Give each test its own rate-limit window.

    The limiter is a module-level object, so without this the requests of earlier tests
    count against later ones and unrelated tests get HTTP 429.
    """
    import api

    limiter = api._http_limiter
    monkeypatch.setattr(api, "_http_limiter", type(limiter)(limit=limiter.limit, window_seconds=60))
