"""normalize -> match venue -> categorize -> dedupe -> save.

`run_source(source)` is the one entry point used by the `scrape` command, the scheduler
and the admin "Scrape selected sources now" action.
"""

import hashlib
import json
import logging
import re
import traceback
from datetime import timedelta
from functools import lru_cache
from pathlib import Path

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from django.utils.text import slugify

from events.geo import in_service_area
from events.models import Event, ScrapeRun, Source, Venue

from .adapters import ADAPTERS
from .base import AdapterError, RawEvent, RawVenue
from .categorize import categorize

log = logging.getLogger("scrapers")


@lru_cache(maxsize=1)
def zip_centroids() -> dict[str, list[float]]:
    path = Path(settings.BASE_DIR) / "data" / "zip_centroids.json"
    return json.loads(path.read_text())


def normalize_title(title: str) -> str:
    t = title.lower()
    t = re.sub(r"\(.*?\)|\[.*?\]", " ", t)  # drop "(21+)", "[SOLD OUT]" etc.
    t = re.sub(r"\b(sold out|all ages|21\+|18\+|live)\b", " ", t)
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def fingerprint(title: str, venue_id: int, starts_at) -> str:
    # Round to 30 minutes so "8:00" and "8:05" listings of the same show collapse.
    ts = int(starts_at.timestamp()) // 1800
    return hashlib.sha256(f"{normalize_title(title)}|{venue_id}|{ts}".encode()).hexdigest()


def resolve_venue(raw: RawVenue | None, source: Source) -> Venue | None:
    # A source pinned to one venue wins, even if the page names it differently
    # (Club Passim's JSON-LD says "Passim", which would otherwise create a duplicate).
    if raw is None or source.venue_id:
        return source.venue
    if raw.external_id:
        v = Venue.objects.filter(**{f"external_ids__{source.kind}": raw.external_id}).first()
        if v:
            return v
    slug = slugify(raw.name)[:80]
    v = Venue.objects.filter(slug=slug).first() or Venue.objects.filter(name__iexact=raw.name).first()
    if v is None:
        lat, lng, precision = raw.lat, raw.lng, Venue.CoordsPrecision.SOURCE
        if (lat is None or lng is None) and raw.zip[:5] in zip_centroids():
            lat, lng = zip_centroids()[raw.zip[:5]]
            precision = Venue.CoordsPrecision.ZIP
        if lat is not None and lng is not None and not in_service_area(lat, lng):
            return None
        v = Venue.objects.create(
            slug=slug or f"venue-{timezone.now().timestamp():.0f}",
            name=raw.name[:200], address=raw.address[:200], city=raw.city[:80], state=(raw.state or "MA")[:2],
            zip=raw.zip[:10], lat=lat, lng=lng, coords_precision=precision, website=raw.website[:200], tier=3,
        )
        log.info("Created venue %s", v)
    if raw.external_id and v.external_ids.get(source.kind) != raw.external_id:
        v.external_ids = {**v.external_ids, source.kind: raw.external_id}
        v.save(update_fields=["external_ids"])
    return v


def save_events(source: Source, raws: list[RawEvent], run: ScrapeRun) -> None:
    skipped: list[str] = []
    horizon = timezone.now() - timedelta(hours=6)
    for raw in raws:
        if not raw.title or raw.starts_at < horizon:
            continue
        venue = resolve_venue(raw.venue, source)
        if venue is None:
            skipped.append(f"no venue: {raw.title}")
            continue
        category = categorize(
            hint=raw.category_hint, keywords=raw.keywords, title=raw.title,
            default=source.default_category, venue_categories=venue.categories,
        )
        if not category:
            skipped.append(f"no category: {raw.title} {raw.keywords}")
            continue
        _, created = Event.objects.update_or_create(
            fingerprint=fingerprint(raw.title, venue.id, raw.starts_at),
            defaults=dict(
                title=raw.title[:300], category=category, venue=venue, starts_at=raw.starts_at,
                # Date-only end dates ("2026-12-11") parse as midnight, before an evening start.
                ends_at=raw.ends_at if raw.ends_at and raw.ends_at > raw.starts_at else None,
                price_min=raw.price_min, price_max=raw.price_max,
                is_free=raw.is_free, currency=raw.currency or "USD", image_url=raw.image_url[:800],
                short_description=raw.description[:500], source=source, source_url=raw.source_url[:800],
                external_id=raw.external_id[:200], is_cancelled=raw.is_cancelled, is_demo=False,
            ),
        )
        if created:
            run.events_created += 1
        else:
            run.events_updated += 1
    if skipped:
        run.error_log += "Skipped:\n" + "\n".join(skipped[:200])


def run_source(source: Source) -> ScrapeRun:
    run = ScrapeRun.objects.create(source=source)
    source.last_run_at = timezone.now()
    try:
        adapter = ADAPTERS.get(source.kind)
        if adapter is None:
            raise AdapterError(f"No adapter for kind '{source.kind}'")
        raws = adapter.fetch(source)
        run.events_found = len(raws)
        with transaction.atomic():
            save_events(source, raws, run)
        run.status = "ok"
        source.last_success_at = timezone.now()
    except AdapterError as e:
        run.status = "error"
        run.error_log = str(e) + "\n" + run.error_log
        log.warning("%s: %s", source.key, e)
    except Exception:  # keep the scheduler alive no matter what one source does
        run.status = "error"
        run.error_log = traceback.format_exc() + run.error_log
        log.exception("%s crashed", source.key)
    run.finished_at = timezone.now()
    run.save()
    source.last_status = run.status
    source.save(update_fields=["last_run_at", "last_success_at", "last_status"])
    log.info("%s: %s (%d found, %d new, %d updated)", source.key, run.status,
             run.events_found, run.events_created, run.events_updated)
    return run
