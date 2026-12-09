"""Ticketmaster Discovery API v2 adapter.

One API call pattern covers every Ticketmaster / Live Nation venue in the service area:
events within `radius` miles of downtown Boston for the next `days` days.
Free key: https://developer.ticketmaster.com (default 5,000 calls/day).

Source.config options: radius (default 50), days (default 60), max_pages (default 5),
page_size (default 200; Ticketmaster caps size*page at 1000).
"""

from datetime import datetime, timedelta, timezone as dt_timezone

from dateutil import parser as dtparser
from django.conf import settings

from ..base import AdapterError, RawEvent, RawVenue
from ..categorize import TICKETMASTER_GENRES, TICKETMASTER_SEGMENTS
from ..http import get_json

URL = "https://app.ticketmaster.com/discovery/v2/events.json"


def _best_image(images: list[dict]) -> str:
    wide = [i for i in images or [] if i.get("ratio") == "16_9"] or images or []
    wide.sort(key=lambda i: i.get("width", 0), reverse=True)
    return wide[0]["url"] if wide else ""


def map_category(ev: dict) -> tuple[str, list[str]]:
    keywords: list[str] = []
    hint = ""
    for c in ev.get("classifications", []):
        seg = (c.get("segment") or {}).get("name", "")
        genre = (c.get("genre") or {}).get("name", "")
        sub = (c.get("subGenre") or {}).get("name", "")
        keywords += [x for x in (seg, genre, sub) if x and x != "Undefined"]
        if seg == "Sports":
            return "", keywords  # out of scope
        hint = hint or TICKETMASTER_GENRES.get(genre, "") or TICKETMASTER_SEGMENTS.get(seg, "")
    return hint, keywords


def parse_event(ev: dict) -> RawEvent | None:
    dates = ev.get("dates", {})
    start = dates.get("start", {})
    if start.get("dateTime"):
        starts_at = dtparser.isoparse(start["dateTime"])
    elif start.get("localDate"):
        from zoneinfo import ZoneInfo
        local = f"{start['localDate']}T{start.get('localTime') or '19:00:00'}"
        starts_at = dtparser.isoparse(local).replace(tzinfo=ZoneInfo("America/New_York"))
    else:
        return None

    hint, keywords = map_category(ev)
    if not hint and "Sports" in keywords:
        return None

    venue = None
    vs = (ev.get("_embedded") or {}).get("venues") or []
    if vs:
        v = vs[0]
        loc = v.get("location") or {}
        venue = RawVenue(
            name=v.get("name", "Unknown venue"),
            address=(v.get("address") or {}).get("line1", ""),
            city=(v.get("city") or {}).get("name", ""),
            state=(v.get("state") or {}).get("stateCode", ""),
            zip=v.get("postalCode", ""),
            lat=float(loc["latitude"]) if loc.get("latitude") else None,
            lng=float(loc["longitude"]) if loc.get("longitude") else None,
            website=v.get("url", ""),
            external_id=v.get("id", ""),
        )

    prices = ev.get("priceRanges") or []
    pmin = min((p["min"] for p in prices if p.get("min") is not None), default=None)
    pmax = max((p["max"] for p in prices if p.get("max") is not None), default=None)
    status = (dates.get("status") or {}).get("code", "")

    return RawEvent(
        title=ev.get("name", "").strip(),
        starts_at=starts_at,
        source_url=ev.get("url", ""),
        venue=venue,
        category_hint=hint,
        keywords=keywords,
        price_min=pmin,
        price_max=pmax,
        currency=(prices[0].get("currency") if prices else "USD") or "USD",
        image_url=_best_image(ev.get("images", [])),
        description=(ev.get("info") or ev.get("pleaseNote") or "")[:500],
        external_id=ev.get("id", ""),
        is_cancelled=status in {"cancelled", "canceled"},
    )


class TicketmasterAdapter:
    def fetch(self, source) -> list[RawEvent]:
        key = settings.TICKETMASTER_API_KEY
        if not key:
            raise AdapterError("TICKETMASTER_API_KEY is not set in .env")
        cfg = source.config or {}
        lat, lng = settings.SERVICE_CENTER
        now = datetime.now(dt_timezone.utc).replace(microsecond=0)
        params = {
            "apikey": key,
            "latlong": f"{lat},{lng}",
            "radius": cfg.get("radius", 50),
            "unit": "miles",
            "startDateTime": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "endDateTime": (now + timedelta(days=cfg.get("days", 60))).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "size": cfg.get("page_size", 200),
            "sort": "date,asc",
            "locale": "*",
        }
        out: list[RawEvent] = []
        for page in range(cfg.get("max_pages", 5)):
            data = get_json(URL, {**params, "page": page})
            for ev in (data.get("_embedded") or {}).get("events", []):
                raw = parse_event(ev)
                if raw and raw.source_url:
                    out.append(raw)
            info = data.get("page") or {}
            if page + 1 >= info.get("totalPages", 0) or (page + 1) * params["size"] >= 1000:
                break
        return out
