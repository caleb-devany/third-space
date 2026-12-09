"""Fill the database with clearly-labelled fake events at real venues, so the API has
something to serve before any scraper has run. Remove them with --clear."""

import random
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.core.management.base import BaseCommand

from events.models import Event, Source, Venue
from scrapers.pipeline import fingerprint

BOSTON = ZoneInfo("America/New_York")
TITLES = {
    "live_music": ["The Midnight Hours", "Harbor Lights (album release)", "Jazz Night: Quartet Sessions", "Indie Showcase", "Folk in the Round", "Brass & Soul Revue"],
    "movie": ["70mm Classics", "Midnight Cult Movie", "Director Q&A Screening", "Animated Shorts Program", "Noir Double Feature"],
    "play": ["A Doll's House", "New Works Reading Series", "Into the Woods", "Our Town", "World Premiere: The Harbor"],
    "standup": ["Headliner Friday", "Best of Boston Stand-up", "New Talent Showcase", "Late Show", "Improv Battle"],
    "social": ["Trivia Night", "Board Game Social", "Weekend Makers Bazaar", "Vintage & Vinyl Market", "Drag Bingo", "Karaoke Night"],
}


class Command(BaseCommand):
    help = "Create demo events for the next N days (default 60) at venues in the directory."

    def add_arguments(self, parser):
        parser.add_argument("--days", type=int, default=60)
        parser.add_argument("--clear", action="store_true", help="Delete all demo events and exit.")

    def handle(self, *args, days, clear, **opts):
        n, _ = Event.objects.filter(is_demo=True).delete()
        if clear:
            self.stdout.write(self.style.SUCCESS(f"Deleted {n} demo events."))
            return
        source, _ = Source.objects.get_or_create(key="demo", defaults=dict(name="Demo data", kind=Source.Kind.DEMO))
        venues = list(Venue.objects.filter(tier__in=[1, 2], lat__isnull=False))
        if not venues:
            self.stdout.write(self.style.ERROR("No venues. Run load_venues first."))
            return
        rnd = random.Random(42)
        today = datetime.now(BOSTON).date()
        batch = []
        for i in range(days):
            day = today + timedelta(days=i)
            for j in range(rnd.randint(6, 14)):
                v = rnd.choice(venues)
                cat = rnd.choice(v.categories)
                hour = rnd.randint(11, 20) if cat == "social" else rnd.randint(17, 21)
                starts = datetime.combine(day, time(hour, rnd.choice([0, 30])), tzinfo=BOSTON)
                title = rnd.choice(TITLES[cat])
                free = cat == "social" and rnd.random() < 0.6
                pmin = None if free else rnd.randint(2, 12) * 5
                batch.append(Event(
                    title=title, category=cat, venue=v, starts_at=starts, is_free=free,
                    price_min=pmin, price_max=(pmin + 20) if pmin and rnd.random() < 0.5 else pmin,
                    short_description="Demo event. Run a scrape to replace these with real listings.",
                    source=source, source_url=v.website or "https://www.boston.gov",
                    fingerprint=fingerprint(f"demo {title} {j}", v.id, starts), is_demo=True,
                ))
        Event.objects.bulk_create(batch, ignore_conflicts=True)
        self.stdout.write(self.style.SUCCESS(f"Created {len(batch)} demo events over {days} days."))
