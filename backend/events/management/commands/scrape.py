from django.core.management.base import BaseCommand, CommandError

from events.models import Source
from scrapers.pipeline import run_source


class Command(BaseCommand):
    help = "Run scrapers now. `scrape --all` runs every enabled source; `scrape KEY [KEY...]` runs specific ones (even if disabled)."

    def add_arguments(self, parser):
        parser.add_argument("keys", nargs="*")
        parser.add_argument("--all", action="store_true")

    def handle(self, *args, keys, all, **opts):
        if all:
            sources = list(Source.objects.filter(enabled=True).exclude(kind=Source.Kind.DEMO))
        elif keys:
            sources = list(Source.objects.filter(key__in=keys))
            missing = set(keys) - {s.key for s in sources}
            if missing:
                raise CommandError(f"Unknown source keys: {', '.join(sorted(missing))}")
        else:
            raise CommandError("Pass source keys or --all.")
        for s in sources:
            run = run_source(s)
            style = self.style.SUCCESS if run.status == "ok" else self.style.WARNING
            self.stdout.write(style(f"{s.key}: {run.status} | found {run.events_found}, new {run.events_created}, updated {run.events_updated}"))
            if run.status != "ok":
                self.stdout.write(run.error_log.splitlines()[0] if run.error_log else "")
