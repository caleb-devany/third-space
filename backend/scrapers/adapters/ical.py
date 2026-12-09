"""Adapter for iCal (.ics) feeds, which some venues and calendars publish.

Source.config options:
  default_url: link used when an event has no URL of its own (falls back to the venue website).
  local_time:  true when the feed labels Boston wall-clock times as UTC (a common WordPress
               misconfiguration: a 7:30pm show arrives as 19:30 UTC). The stated zone is
               dropped and the times are read as local.
"""

from datetime import date, datetime, time

from django.utils import timezone
from icalendar import Calendar

from ..base import AdapterError, RawEvent
from ..http import get_text


def _dt(v, local_time: bool = False) -> datetime | None:
    if v is None:
        return None
    v = v.dt
    if isinstance(v, datetime):
        if local_time:
            v = v.replace(tzinfo=None)
        return v if timezone.is_aware(v) else timezone.make_aware(v)
    if isinstance(v, date):
        return timezone.make_aware(datetime.combine(v, time(12, 0)))
    return None


def events_from_ics(text: str, fallback_url: str, *, local_time: bool = False) -> list[RawEvent]:
    cal = Calendar.from_ical(text)
    out = []
    for comp in cal.walk("VEVENT"):
        start = _dt(comp.get("DTSTART"), local_time)
        if not start or not comp.get("SUMMARY"):
            continue
        cats = comp.get("CATEGORIES")
        keywords = []
        for c in cats if isinstance(cats, list) else [cats] if cats else []:
            keywords += [str(x) for x in getattr(c, "cats", [])]
        out.append(RawEvent(
            title=str(comp.get("SUMMARY")).strip()[:300],
            starts_at=start,
            ends_at=_dt(comp.get("DTEND"), local_time),
            source_url=str(comp.get("URL") or fallback_url),
            keywords=keywords,
            description=str(comp.get("DESCRIPTION") or "")[:500],
            external_id=str(comp.get("UID") or ""),
            is_cancelled=str(comp.get("STATUS") or "").upper() == "CANCELLED",
        ))
    return out


class ICalAdapter:
    def fetch(self, source) -> list[RawEvent]:
        if not source.url:
            raise AdapterError("Source has no URL.")
        fallback = source.config.get("default_url") or (source.venue.website if source.venue else "") or source.url
        return events_from_ics(get_text(source.url), fallback, local_time=bool(source.config.get("local_time")))
