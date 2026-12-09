"""Keeps data fresh while it's running: re-scrapes each enabled source every
SCRAPE_INTERVAL_HOURS (or the source's own interval). Run it in its own terminal:

    npm run api:scheduler

No Redis or Celery needed for the local PoC. See PROJECT_CONTEXT.md for the upgrade path.
"""

import logging

from apscheduler.schedulers.blocking import BlockingScheduler
from django.conf import settings
from django.core.management.base import BaseCommand

from events.models import Source
from scrapers.pipeline import run_source

log = logging.getLogger("scrapers")


def _job(source_id: int):
    source = Source.objects.filter(pk=source_id, enabled=True).first()
    if source:
        run_source(source)


class Command(BaseCommand):
    help = "Run enabled scrapers on a schedule (blocking)."

    def add_arguments(self, parser):
        parser.add_argument("--run-now", action="store_true", help="Also run every source immediately on start.")

    def handle(self, *args, run_now, **opts):
        sched = BlockingScheduler(timezone="America/New_York")
        sources = Source.objects.filter(enabled=True).exclude(kind=Source.Kind.DEMO)
        for s in sources:
            hours = s.interval_hours or settings.SCRAPE_INTERVAL_HOURS
            sched.add_job(_job, "interval", hours=hours, args=[s.id], id=s.key, jitter=300,
                          coalesce=True, max_instances=1)
            self.stdout.write(f"Scheduled {s.key} every {hours}h")
            if run_now:
                _job(s.id)
        if not sources:
            self.stdout.write(self.style.WARNING("No enabled sources. Enable some in the admin first."))
            return
        self.stdout.write(self.style.SUCCESS("Scheduler running. Ctrl+C to stop."))
        try:
            sched.start()
        except (KeyboardInterrupt, SystemExit):
            pass
