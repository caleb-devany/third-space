"""REST endpoints. Responses use camelCase keys so the TypeScript clients can use them as-is
(see packages/shared/src/types.ts, which is the contract)."""

from collections import defaultdict
from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

import httpx
from django.conf import settings
from django.core.cache import cache
from django.contrib.auth import get_user_model
from django.db.models import Max, Q
from django.db.models.functions import ExtractHour
from django.utils.text import slugify
from rest_framework.authtoken.models import Token
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .geo import bounding_box, haversine_mi, in_service_area
from .models import Category, Event, SavedEvent, Source, Venue

BOSTON = ZoneInfo("America/New_York")
ALLOWED_RADII = {3, 5, 10, 25, 50}
MAX_WINDOW_DAYS = 62
MAX_RESULTS = 1000
# Time-of-day buckets in Boston hours, [start, end). Mirrors TIME_OPTIONS in packages/shared.
TIME_BUCKETS = {"morning": range(0, 12), "afternoon": range(12, 17), "evening": range(17, 21), "night": range(21, 24)}


class BadRequest(Exception):
    def __init__(self, code: str, message: str):
        self.code, self.message = code, message


def _error(e: BadRequest) -> Response:
    return Response({"code": e.code, "detail": e.message}, status=400)


def parse_filters(params) -> dict:
    today = datetime.now(BOSTON).date()
    try:
        start = date.fromisoformat(params.get("start") or today.isoformat())
        end = date.fromisoformat(params.get("end") or (start + timedelta(days=30)).isoformat())
    except ValueError:
        raise BadRequest("bad_date", "start and end must be YYYY-MM-DD.")
    if end < start:
        raise BadRequest("bad_range", "end must be on or after start.")
    if (end - start).days > MAX_WINDOW_DAYS:
        raise BadRequest("range_too_long", f"Ask for at most {MAX_WINDOW_DAYS} days at a time.")

    cats = [c for c in (params.get("categories") or "").split(",") if c]
    invalid = [c for c in cats if c not in Category.values]
    if invalid:
        raise BadRequest("bad_category", f"Unknown categories: {', '.join(invalid)}")

    price = params.get("price") or "any"
    if price not in {"any", "free", "under25", "under50"}:
        raise BadRequest("bad_price", "price must be any, free, under25 or under50.")

    times = [t for t in (params.get("times") or "").split(",") if t]
    if bad := [t for t in times if t not in TIME_BUCKETS]:
        raise BadRequest("bad_time", f"Unknown times: {', '.join(bad)}")

    origin = None
    if params.get("lat") and params.get("lng"):
        try:
            lat, lng = float(params["lat"]), float(params["lng"])
            radius = int(params.get("radius") or 10)
        except ValueError:
            raise BadRequest("bad_origin", "lat, lng and radius must be numbers.")
        if radius not in ALLOWED_RADII:
            raise BadRequest("bad_radius", f"radius must be one of {sorted(ALLOWED_RADII)}.")
        if not in_service_area(lat, lng):
            raise BadRequest(
                "outside_service_area",
                "Third Space currently covers places within 50 miles of downtown Boston.",
            )
        origin = (lat, lng, radius)
    return {"start": start, "end": end, "categories": cats, "origin": origin, "price": price, "times": times}


def query_events(f: dict) -> list[tuple[Event, float | None]]:
    start_dt = datetime.combine(f["start"], time.min, tzinfo=BOSTON)
    end_dt = datetime.combine(f["end"] + timedelta(days=1), time.min, tzinfo=BOSTON)
    qs = (
        Event.objects.filter(is_cancelled=False, starts_at__gte=start_dt, starts_at__lt=end_dt)
        .select_related("venue", "source")
        .order_by("starts_at")
    )
    if f["categories"]:
        qs = qs.filter(category__in=f["categories"])
    if f.get("price") == "free":
        qs = qs.filter(is_free=True)
    elif f.get("price") in {"under25", "under50"}:
        cap = 25 if f["price"] == "under25" else 50
        # Events with no known price are left out of price-capped results.
        qs = qs.filter(Q(is_free=True) | Q(price_min__lte=cap))
    if f.get("times"):
        hours = sorted({h for t in f["times"] for h in TIME_BUCKETS[t]})
        qs = qs.annotate(local_hour=ExtractHour("starts_at", tzinfo=BOSTON)).filter(local_hour__in=hours)
    if not f["origin"]:
        return [(e, None) for e in qs[:MAX_RESULTS]]

    lat, lng, radius = f["origin"]
    min_lat, max_lat, min_lng, max_lng = bounding_box(lat, lng, radius)
    qs = qs.filter(venue__lat__range=(min_lat, max_lat), venue__lng__range=(min_lng, max_lng))
    out = []
    for e in qs[: MAX_RESULTS * 2]:
        d = haversine_mi(lat, lng, e.venue.lat, e.venue.lng)
        if d <= radius:
            out.append((e, round(d, 2)))
    return out[:MAX_RESULTS]


def serialize_event(e: Event, distance: float | None) -> dict:
    v = e.venue
    return {
        "id": e.id,
        "title": e.title,
        "category": e.category,
        "venue": {
            "id": v.id,
            "name": v.name,
            "address": v.address,
            "city": v.city,
            "lat": v.lat,
            "lng": v.lng,
            "website": v.website or None,
        },
        "startsAt": e.starts_at.astimezone(BOSTON).isoformat(),
        "endsAt": e.ends_at.astimezone(BOSTON).isoformat() if e.ends_at else None,
        "priceMin": float(e.price_min) if e.price_min is not None else None,
        "priceMax": float(e.price_max) if e.price_max is not None else None,
        "isFree": e.is_free,
        "currency": e.currency,
        "imageUrl": e.image_url or None,
        "shortDescription": e.short_description or None,
        "sourceUrl": e.source_url,
        "sourceName": e.source.name,
        "distanceMi": distance,
    }


def last_updated() -> str | None:
    ts = Source.objects.aggregate(t=Max("last_success_at"))["t"]
    return ts.isoformat() if ts else None


class EventListView(APIView):
    """GET /api/v1/events/?start=&end=&categories=&lat=&lng=&radius="""

    def get(self, request):
        try:
            f = parse_filters(request.query_params)
        except BadRequest as e:
            return _error(e)
        rows = query_events(f)
        if request.query_params.get("ordering") == "distance" and f["origin"]:
            rows.sort(key=lambda r: (r[1] or 0, r[0].starts_at))
        results = [serialize_event(e, d) for e, d in rows]
        return Response({"count": len(results), "results": results, "lastUpdated": last_updated()})


class EventDetailView(APIView):
    def get(self, request, pk: int):
        e = Event.objects.select_related("venue", "source").filter(pk=pk).first()
        if not e:
            return Response({"code": "not_found", "detail": "No such event."}, status=404)
        return Response(serialize_event(e, None))


class SummaryView(APIView):
    """Per-day counts and a short preview list for the calendar grid."""

    PREVIEW_SIZE = 3

    def get(self, request):
        try:
            f = parse_filters(request.query_params)
        except BadRequest as e:
            return _error(e)
        days: dict[str, dict] = defaultdict(lambda: {"total": 0, "byCategory": {}, "preview": []})
        for e, _ in query_events(f):
            key = e.starts_at.astimezone(BOSTON).date().isoformat()
            d = days[key]
            d["total"] += 1
            d["byCategory"][e.category] = d["byCategory"].get(e.category, 0) + 1
            if len(d["preview"]) < self.PREVIEW_SIZE:
                d["preview"].append({"id": e.id, "title": e.title, "venueName": e.venue.name, "category": e.category})
        return Response({"days": days, "lastUpdated": last_updated()})


class CategoryListView(APIView):
    def get(self, request):
        return Response([{"key": k, "label": label} for k, label in Category.choices])


class VenueListView(APIView):
    def get(self, request):
        qs = Venue.objects.all()
        if cat := request.query_params.get("category"):
            qs = [v for v in qs if cat in (v.categories or [])]
        return Response(
            [
                {"id": v.id, "slug": v.slug, "name": v.name, "categories": v.categories, "address": v.address,
                 "city": v.city, "lat": v.lat, "lng": v.lng, "website": v.website or None, "tier": v.tier}
                for v in qs
            ]
        )


class MetaView(APIView):
    def get(self, request):
        lat, lng = settings.SERVICE_CENTER
        return Response(
            {
                "serviceArea": {"center": {"lat": lat, "lng": lng}, "radiusMi": settings.SERVICE_RADIUS_MI},
                "lastUpdated": last_updated(),
                "sources": [
                    {"key": s.key, "name": s.name, "enabled": s.enabled, "lastStatus": s.last_status,
                     "lastSuccessAt": s.last_success_at.isoformat() if s.last_success_at else None}
                    for s in Source.objects.all()
                ],
            }
        )


# ---------------------------------------------------------------------------
# Geocoding proxy. Uses Photon (OpenStreetMap data, free, built for search-as-you-type)
# so no API key is needed and the provider can be swapped without touching the apps.
# Results are cached for a day to stay well within Photon's fair-use limits.
# ---------------------------------------------------------------------------

def _photon_label(props: dict) -> str:
    street = " ".join(p for p in [props.get("housenumber"), props.get("street")] if p)
    parts = [props.get("name") if props.get("name") != props.get("street") else None, street,
             props.get("city") or props.get("district"), props.get("state")]
    seen, out = set(), []
    for p in parts:
        if p and p not in seen:
            seen.add(p)
            out.append(p)
    return ", ".join(out)


def _photon(url: str, params: dict) -> list[dict]:
    headers = {"User-Agent": settings.SCRAPER_USER_AGENT}
    r = httpx.get(url, params=params, headers=headers, timeout=8)
    r.raise_for_status()
    results = []
    for feat in r.json().get("features", []):
        lng, lat = feat["geometry"]["coordinates"]
        if in_service_area(lat, lng):
            results.append({"label": _photon_label(feat.get("properties", {})), "lat": lat, "lng": lng})
    return results


class GeocodeSearchView(APIView):
    def get(self, request):
        q = (request.query_params.get("q") or "").strip()
        if len(q) < 3:
            return Response([])
        key = f"geo:search:{q.lower()}"
        if (hit := cache.get(key)) is not None:
            return Response(hit)
        lat, lng = settings.SERVICE_CENTER
        try:
            results = _photon(
                settings.GEOCODER_SEARCH_URL,
                {"q": q, "lat": lat, "lon": lng, "limit": 8, "lang": "en",
                 "bbox": "-72.05,41.63,-70.0,43.09"},  # ~50 mi box around Boston
            )[:6]
        except httpx.HTTPError:
            return Response({"code": "geocoder_unavailable", "detail": "Address lookup is unavailable."}, status=503)
        cache.set(key, results, 60 * 60 * 24)
        return Response(results)


class ReverseGeocodeView(APIView):
    def get(self, request):
        try:
            lat, lng = float(request.query_params["lat"]), float(request.query_params["lng"])
        except (KeyError, ValueError):
            return _error(BadRequest("bad_origin", "lat and lng are required numbers."))
        if not in_service_area(lat, lng):
            return _error(BadRequest("outside_service_area", "That location is more than 50 miles from Boston."))
        key = f"geo:rev:{lat:.4f},{lng:.4f}"
        if (hit := cache.get(key)) is not None:
            return Response(hit)
        try:
            results = _photon(settings.GEOCODER_REVERSE_URL, {"lat": lat, "lon": lng, "limit": 1, "lang": "en"})
        except httpx.HTTPError:
            results = []
        out = results[0] if results else {"label": "Your location", "lat": lat, "lng": lng}
        out = {**out, "lat": lat, "lng": lng}  # keep the precise device position
        cache.set(key, out, 60 * 60 * 24)
        return Response(out)


# ---------------------------------------------------------------------------
# PoC profile: name-only "demo profiles" with saved events. Anyone who types the
# same name gets the same profile, which is fine for local demos and nothing else.
# Swap for real sign-up/login (e.g. django-allauth + JWT) before going public.
# ---------------------------------------------------------------------------

class DemoSignInView(APIView):
    def post(self, request):
        name = str(request.data.get("name", "")).strip()[:40]
        username = slugify(name)
        if not username:
            return _error(BadRequest("bad_name", "Enter a name to create a demo profile."))
        user, _ = get_user_model().objects.get_or_create(username=f"demo-{username}", defaults={"first_name": name})
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"name": user.first_name or name, "token": token.key})


class SavedEventsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        saved = (SavedEvent.objects.filter(user=request.user)
                 .select_related("event__venue", "event__source").order_by("event__starts_at"))
        return Response({"results": [serialize_event(s.event, None) for s in saved]})


class SavedEventDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, pk: int):
        event = Event.objects.filter(pk=pk).first()
        if not event:
            return Response({"code": "not_found", "detail": "No such event."}, status=404)
        SavedEvent.objects.get_or_create(user=request.user, event=event)
        return Response(status=204)

    def delete(self, request, pk: int):
        SavedEvent.objects.filter(user=request.user, event_id=pk).delete()
        return Response(status=204)
