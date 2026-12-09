"""Shared types for scraper adapters.

Every adapter turns one Source into a list of RawEvent. The pipeline (pipeline.py) then
normalizes, matches venues, dedupes and saves them. Adapters never touch the database
except to read their Source, which keeps them easy to test against saved fixtures.
"""

from dataclasses import dataclass, field
from datetime import datetime
from typing import Protocol

from events.models import Source


@dataclass
class RawVenue:
    name: str
    address: str = ""
    city: str = ""
    state: str = ""
    zip: str = ""
    lat: float | None = None
    lng: float | None = None
    website: str = ""
    external_id: str = ""  # e.g. Ticketmaster venue id


@dataclass
class RawEvent:
    title: str
    starts_at: datetime  # timezone-aware
    source_url: str
    ends_at: datetime | None = None
    venue: RawVenue | None = None  # None = use Source.venue
    category_hint: str = ""  # adapter's best guess, or a raw genre/type string
    keywords: list[str] = field(default_factory=list)  # genres, tags, schema.org types
    price_min: float | None = None
    price_max: float | None = None
    is_free: bool = False
    currency: str = "USD"
    image_url: str = ""
    description: str = ""
    external_id: str = ""
    is_cancelled: bool = False


class Adapter(Protocol):
    def fetch(self, source: Source) -> list[RawEvent]: ...


class AdapterError(Exception):
    """Raised for expected failures (missing key, blocked by robots.txt, bad response)."""
