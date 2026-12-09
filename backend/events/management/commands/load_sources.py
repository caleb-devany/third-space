import json
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand

from events.models import Source, Venue


class Command(BaseCommand):
    help = "Create Sources from data/sources.json plus a disabled JSON-LD source per tier-1 venue."

    def handle(self, *args, **opts):
        data = json.loads((Path(settings.BASE_DIR) / "data" / "sources.json").read_text())
        n = 0
        for row in data["sources"]:
            _, created = Source.objects.get_or_create(
                key=row["key"],
                defaults={k: row[k] for k in ("name", "kind", "url", "enabled", "config", "notes") if k in row}
                | {"default_category": row.get("default_category", ""),
                   "venue": Venue.objects.filter(slug=row["venue"]).first() if row.get("venue") else None},
            )
            n += created
        for v in Venue.objects.filter(tier=1):
            _, created = Source.objects.get_or_create(
                key=f"venue-{v.slug}"[:80],
                defaults=dict(
                    name=v.name, kind=Source.Kind.JSONLD, url=v.website, venue=v, enabled=False,
                    default_category=v.categories[0] if v.categories else "",
                    notes="Replace the URL with this venue's events/calendar page, then enable and test from the admin.",
                ),
            )
            n += created
        Source.objects.get_or_create(key="demo", defaults=dict(name="Demo data", kind=Source.Kind.DEMO, enabled=False))
        self.stdout.write(self.style.SUCCESS(f"Sources: {n} created ({Source.objects.count()} total)."))
