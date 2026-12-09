"""Generic adapter for pages that embed schema.org Event data as JSON-LD.

Many venue, ticketing and listings sites include <script type="application/ld+json">
blocks describing their events (search engines use them). Reading those is far more
robust than parsing the page layout, so this is the default adapter for venue sites.
Pages that mark events up with schema.org microdata (itemscope/itemprop attributes,
e.g. The Boston Calendar) are read too, by converting them to the same dict shape.

Source.config options:
  follow_links: CSS selector for links to event detail pages, when the calendar page
                itself has no JSON-LD but each event page does (e.g. "a.event-link").
  max_pages:    cap on detail pages fetched per run (default 40).
  url_contains: only follow links containing this substring.
  local_time:   true when the site labels Boston wall-clock times as UTC (Club Passim
                says "20:00+00:00" for an 8pm show). Times are re-read as local.
"""

import json
import re
from datetime import datetime
from html import unescape
from urllib.parse import urljoin

from bs4 import BeautifulSoup
from dateutil import parser as dtparser
from django.utils import timezone

from ..base import AdapterError, RawEvent, RawVenue
from ..http import get_text

EVENT_TYPES = {
    "Event", "MusicEvent", "TheaterEvent", "ComedyEvent", "ScreeningEvent", "SocialEvent",
    "Festival", "DanceEvent", "LiteraryEvent", "FoodEvent", "ExhibitionEvent", "ChildrensEvent",
    "EducationEvent", "SportsEvent",
}
TYPE_HINTS = {"MusicEvent": "live_music", "TheaterEvent": "play", "ComedyEvent": "standup",
              "ScreeningEvent": "movie", "SocialEvent": "social", "Festival": "social", "DanceEvent": "play"}
# Microdata dates are often human-readable, e.g. "2026-12-08 7:00pm EST".
US_EASTERN = {"EST": -5 * 3600, "EDT": -4 * 3600}


def _as_list(x):
    if x is None:
        return []
    return x if isinstance(x, list) else [x]


def _iter_nodes(data):
    """Walk JSON-LD (dicts, lists, @graph) and yield every dict."""
    for node in _as_list(data):
        if isinstance(node, dict):
            yield node
            for key in ("@graph", "itemListElement", "subEvent", "event", "events", "item"):
                if key in node:
                    yield from _iter_nodes(node[key])


def _types(node) -> set[str]:
    return {t.split("/")[-1] for t in _as_list(node.get("@type")) if isinstance(t, str)}


def _parse_dt(value) -> datetime | None:
    if not value or not isinstance(value, str):
        return None
    try:
        dt = dtparser.isoparse(value)
    except (ValueError, OverflowError):
        try:
            dt = dtparser.parse(value, tzinfos=US_EASTERN)
        except (ValueError, OverflowError):
            return None
    if timezone.is_naive(dt):
        dt = timezone.make_aware(dt)  # site didn't say; assume Boston time
    return dt


def _image(node) -> str:
    for img in _as_list(node.get("image")):
        if isinstance(img, str):
            return img
        if isinstance(img, dict) and img.get("url"):
            return img["url"]
    return ""


def _prices(node) -> tuple[float | None, float | None, bool, str]:
    prices, currency, free = [], "USD", bool(node.get("isAccessibleForFree"))
    for offer in _as_list(node.get("offers")):
        if not isinstance(offer, dict):
            continue
        currency = offer.get("priceCurrency") or currency
        for k in ("price", "lowPrice", "highPrice"):
            try:
                if offer.get(k) not in (None, ""):
                    prices.append(float(str(offer[k]).replace("$", "").replace(",", "")))
            except ValueError:
                pass
    if prices and max(prices) == 0:
        free = True
    nonzero = [p for p in prices if p > 0]
    return (min(nonzero) if nonzero else None, max(nonzero) if nonzero else None, free, currency)


def _venue(node) -> RawVenue | None:
    loc = next((l for l in _as_list(node.get("location")) if isinstance(l, dict)), None)
    if not loc or not loc.get("name"):
        return None
    addr = loc.get("address") or {}
    if isinstance(addr, str):
        return RawVenue(name=loc["name"], address=addr)
    geo = loc.get("geo") or {}
    try:
        lat = float(geo["latitude"]) if geo.get("latitude") else None
        lng = float(geo["longitude"]) if geo.get("longitude") else None
    except (TypeError, ValueError):
        lat = lng = None
    return RawVenue(
        name=loc["name"], address=addr.get("streetAddress", ""), city=addr.get("addressLocality", ""),
        state=addr.get("addressRegion", ""), zip=addr.get("postalCode", ""), lat=lat, lng=lng,
        website=loc.get("url", "") or "",
    )


def _microdata_value(el):
    if el.has_attr("itemscope"):
        return _microdata_item(el)
    for attr in ("content", "datetime"):
        if el.has_attr(attr):
            return el[attr]
    if el.name in ("a", "link") and el.has_attr("href"):
        return el["href"]
    if el.name in ("img", "source") and el.has_attr("src"):
        return el["src"]
    return el.get_text(" ", strip=True)


def _microdata_item(scope) -> dict:
    """Turn one itemscope element into a JSON-LD-shaped dict (nested items become dicts)."""
    item = {"@type": scope.get("itemtype", "")}
    for el in scope.find_all(attrs={"itemprop": True}):
        if el.find_parent(attrs={"itemscope": True}) is not scope:
            continue  # belongs to a nested item
        for prop in el["itemprop"].split():
            item.setdefault(prop, _microdata_value(el))
    return item


# Cinemas often append the showtime to the name: "Mulholland Drive - 12/9/26 @ 6:00 pm".
_SHOWTIME_SUFFIX = re.compile(r"\s+[-–]\s+\d{1,2}/\d{1,2}/\d{2,4}\s*@\s*\d{1,2}(:\d{2})?\s*[ap]\.?m\.?\s*$", re.I)


def _clean_title(title: str) -> str:
    return _SHOWTIME_SUFFIX.sub("", title.strip()).strip()


_DATE_ONLY = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_LISTED_TIME = re.compile(r"\b(\d{1,2})(?::(\d{2}))?\s*([ap])\.?m?\.?(?![a-z])", re.I)


def _with_listed_time(item: dict, scope) -> dict:
    """Listing pages often mark up only the date ("2026-12-09") and show the time as text
    ("Wednesday, Dec 09, 2026 9:00a"). Borrow that time so the event doesn't land at midnight
    and matches the timed copy from its detail page."""
    start = item.get("startDate")
    if isinstance(start, str) and _DATE_ONLY.match(start.strip()):
        if m := _LISTED_TIME.search(scope.get_text(" ", strip=True)):
            hour, minute, ampm = m.group(1), m.group(2) or "00", m.group(3).upper()
            item = {**item, "startDate": f"{start.strip()} {hour}:{minute} {ampm}M"}
    return item


def _event_from_node(node: dict, page_url: str) -> RawEvent | None:
    types = _types(node)
    if not types & EVENT_TYPES or not node.get("name"):
        return None
    start = _parse_dt(node.get("startDate"))
    if not start:
        return None
    pmin, pmax, free, currency = _prices(node)
    status = str(node.get("eventStatus", ""))
    hint = next((TYPE_HINTS[t] for t in types if t in TYPE_HINTS), "")
    kw = list(types) + [k.strip() for k in str(node.get("keywords", "")).split(",") if k.strip()]
    return RawEvent(
        # Some sites HTML-escape inside JSON-LD ("Part 15 &amp; 16"), so unescape text fields.
        title=_clean_title(unescape(str(node["name"])))[:300],
        starts_at=start,
        ends_at=_parse_dt(node.get("endDate")),
        source_url=urljoin(page_url, node.get("url") or page_url),
        venue=_venue(node),
        category_hint=hint,
        keywords=kw,
        price_min=pmin, price_max=pmax, is_free=free, currency=currency,
        image_url=_image(node),
        description=unescape(str(node.get("description", ""))).strip()[:500],
        external_id=str(node.get("@id", "") or ""),
        is_cancelled="Cancelled" in status,
    )


def events_from_html(html: str, page_url: str) -> list[RawEvent]:
    soup = BeautifulSoup(html, "html.parser")
    nodes: list[dict] = []
    for script in soup.find_all("script", attrs={"type": "application/ld+json"}):
        try:
            data = json.loads(script.string or script.get_text() or "")
        except json.JSONDecodeError:
            continue
        nodes.extend(_iter_nodes(data))
    for scope in soup.find_all(attrs={"itemscope": True, "itemtype": True}):
        if scope.find_parent(attrs={"itemscope": True}) is None:  # top-level items only
            nodes.append(_with_listed_time(_microdata_item(scope), scope))
    return [ev for node in nodes if (ev := _event_from_node(node, page_url))]


class JsonLdAdapter:
    def fetch(self, source) -> list[RawEvent]:
        if not source.url:
            raise AdapterError("Source has no URL.")
        html = get_text(source.url)
        events = events_from_html(html, source.url)
        selector = source.config.get("follow_links")
        if selector:
            soup = BeautifulSoup(html, "html.parser")
            needle = source.config.get("url_contains", "")
            links = []
            for a in soup.select(selector):
                href = a.get("href")
                if href and needle in href:
                    full = urljoin(source.url, href)
                    if full not in links:
                        links.append(full)
            for link in links[: int(source.config.get("max_pages", 40))]:
                try:
                    events += events_from_html(get_text(link), link)
                except AdapterError:
                    continue
        if source.config.get("local_time"):
            for ev in events:
                ev.starts_at = as_local_wall_clock(ev.starts_at)
                ev.ends_at = ev.ends_at and as_local_wall_clock(ev.ends_at)
        return events


def as_local_wall_clock(dt: datetime) -> datetime:
    """Keep the clock time but drop the stated zone, reading it as Boston time."""
    return timezone.make_aware(dt.replace(tzinfo=None))
