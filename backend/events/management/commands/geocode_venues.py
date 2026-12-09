"""Replace approximate ZIP-centroid coordinates with geocoded street addresses.

Uses OpenStreetMap's Nominatim, whose usage policy allows small one-off jobs like this
(about 120 venues) at no more than 1 request per second with an identifying User-Agent:
https://operations.osmfoundation.org/policies/nominatim/
Don't put this on a schedule.
"""

import time

import httpx
from django.conf import settings
from django.core.management.base import BaseCommand

from events.geo import in_service_area
from events.models import Venue


class Command(BaseCommand):
    help = "Geocode venues that only have ZIP-centroid coordinates (1 request/second)."

    def add_arguments(self, parser):
        parser.add_argument("--limit", type=int, default=200)

    def handle(self, *args, limit, **opts):
        qs = Venue.objects.filter(coords_precision=Venue.CoordsPrecision.ZIP).exclude(address="")[:limit]
        headers = {"User-Agent": settings.SCRAPER_USER_AGENT}
        ok = 0
        with httpx.Client(headers=headers, timeout=15) as client:
            for v in qs:
                params = {"street": v.address, "city": v.city, "state": v.state, "postalcode": v.zip,
                          "country": "USA", "format": "jsonv2", "limit": 1}
                try:
                    r = client.get(settings.NOMINATIM_URL, params=params)
                    r.raise_for_status()
                    hits = r.json()
                except httpx.HTTPError as e:
                    self.stdout.write(self.style.WARNING(f"{v.name}: {e}"))
                    hits = []
                if hits:
                    lat, lng = float(hits[0]["lat"]), float(hits[0]["lon"])
                    if in_service_area(lat, lng):
                        v.lat, v.lng, v.coords_precision = lat, lng, Venue.CoordsPrecision.GEOCODED
                        v.save(update_fields=["lat", "lng", "coords_precision"])
                        ok += 1
                        self.stdout.write(f"✓ {v.name}")
                else:
                    self.stdout.write(self.style.WARNING(f"✗ {v.name} (kept ZIP centroid)"))
                time.sleep(1.1)
        self.stdout.write(self.style.SUCCESS(f"Geocoded {ok} venues."))
