import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

from events.models import Venue


class Command(BaseCommand):
    help = "Load (or update) the seed venue directory from data/venues.json."

    def add_arguments(self, parser):
        parser.add_argument("--path", default=str(Path(settings.BASE_DIR) / "data" / "venues.json"))

    def handle(self, *args, path, **opts):
        data = json.loads(Path(path).read_text())
        created = updated = 0
        for row in data["venues"]:
            defaults = {k: row[k] for k in ("name", "categories", "address", "city", "state", "zip", "website", "tier", "verified")}
            existing = Venue.objects.filter(slug=row["slug"]).first()
            # Don't overwrite coordinates that were refined by geocode_venues or by hand.
            if not existing or existing.coords_precision == Venue.CoordsPrecision.ZIP:
                defaults.update(lat=row["lat"], lng=row["lng"], coords_precision=row["coords_precision"])
            _, was_created = Venue.objects.update_or_create(slug=row["slug"], defaults=defaults)
            created += was_created
            updated += not was_created
        self.stdout.write(self.style.SUCCESS(f"Venues: {created} created, {updated} updated."))
