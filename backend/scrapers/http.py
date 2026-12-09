"""A polite HTTP fetcher for scrapers.

- Identifies itself with a User-Agent that includes your contact (SCRAPER_CONTACT).
- Checks and obeys robots.txt for every domain (cached per process).
- Waits at least SCRAPER_MIN_DELAY_S seconds between requests to the same domain.
- Caches page bodies on disk for 1 hour so re-running a scrape while developing
  doesn't hit the venue's site again.
"""

import hashlib
import logging
import time
import urllib.robotparser
from urllib.parse import urlparse

import httpx
from django.conf import settings
from django.core.cache import cache

from .base import AdapterError

log = logging.getLogger("scrapers")

_robots: dict[str, urllib.robotparser.RobotFileParser | None] = {}
_last_hit: dict[str, float] = {}


def _client() -> httpx.Client:
    return httpx.Client(
        headers={"User-Agent": settings.SCRAPER_USER_AGENT, "Accept-Language": "en-US,en;q=0.8"},
        timeout=20,
        follow_redirects=True,
    )


def allowed_by_robots(url: str) -> bool:
    parts = urlparse(url)
    origin = f"{parts.scheme}://{parts.netloc}"
    if origin not in _robots:
        rp = urllib.robotparser.RobotFileParser()
        try:
            with _client() as c:
                r = c.get(f"{origin}/robots.txt")
            if r.status_code >= 400:
                _robots[origin] = None  # no robots.txt = no restrictions stated
            else:
                rp.parse(r.text.splitlines())
                _robots[origin] = rp
        except httpx.HTTPError:
            _robots[origin] = None
    rp = _robots[origin]
    return True if rp is None else rp.can_fetch(settings.SCRAPER_USER_AGENT, url)


def _throttle(url: str) -> None:
    domain = urlparse(url).netloc
    wait = settings.SCRAPER_MIN_DELAY_S - (time.monotonic() - _last_hit.get(domain, 0))
    if wait > 0:
        time.sleep(wait)
    _last_hit[domain] = time.monotonic()


def get_text(url: str, *, use_cache: bool = True, respect_robots: bool = True) -> str:
    key = "page:" + hashlib.sha1(url.encode()).hexdigest()
    if use_cache and (hit := cache.get(key)) is not None:
        return hit
    if respect_robots and not allowed_by_robots(url):
        raise AdapterError(f"robots.txt disallows {url}")
    _throttle(url)
    log.info("GET %s", url)
    with _client() as c:
        r = c.get(url)
    if r.status_code >= 400:
        raise AdapterError(f"HTTP {r.status_code} for {url}")
    cache.set(key, r.text, 60 * 60)
    return r.text


def get_json(url: str, params: dict | None = None) -> dict:
    """For official APIs (no robots check, no page cache; APIs have their own terms)."""
    _throttle(url)
    with _client() as c:
        r = c.get(url, params=params)
    if r.status_code == 429:
        raise AdapterError("Rate limited (HTTP 429). Try again later.")
    if r.status_code >= 400:
        raise AdapterError(f"HTTP {r.status_code}: {r.text[:200]}")
    return r.json()
