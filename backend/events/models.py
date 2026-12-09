from django.conf import settings
from django.db import models


class Category(models.TextChoices):
    LIVE_MUSIC = "live_music", "Live music"
    MOVIE = "movie", "Movies"
    PLAY = "play", "Plays"
    STANDUP = "standup", "Stand-up"
    SOCIAL = "social", "Social"


class Venue(models.Model):
    class CoordsPrecision(models.TextChoices):
        ZIP = "zip_centroid", "ZIP centroid (approximate)"
        GEOCODED = "geocoded", "Geocoded address"
        SOURCE = "source", "Provided by source"
        MANUAL = "manual", "Set by hand"

    slug = models.SlugField(max_length=80, unique=True)
    name = models.CharField(max_length=200)
    categories = models.JSONField(default=list, help_text="Category keys this venue usually hosts.")
    address = models.CharField(max_length=200, blank=True)
    city = models.CharField(max_length=80, blank=True)
    state = models.CharField(max_length=2, default="MA")
    zip = models.CharField(max_length=10, blank=True)
    lat = models.FloatField(null=True, blank=True, db_index=True)
    lng = models.FloatField(null=True, blank=True, db_index=True)
    coords_precision = models.CharField(max_length=20, choices=CoordsPrecision.choices, default=CoordsPrecision.ZIP)
    website = models.URLField(blank=True)
    tier = models.PositiveSmallIntegerField(default=3, help_text="1 = PoC scraping target, 3 = directory only")
    verified = models.BooleanField(default=False, help_text="Address and website confirmed by a human.")
    external_ids = models.JSONField(default=dict, blank=True, help_text='e.g. {"ticketmaster": "KovZpZA..."}')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self) -> str:
        return f"{self.name} ({self.city})"


class Source(models.Model):
    """Somewhere we collect events from: an API, a venue calendar page, an iCal feed."""

    class Kind(models.TextChoices):
        TICKETMASTER = "ticketmaster", "Ticketmaster Discovery API"
        JSONLD = "jsonld", "Web page with schema.org Event JSON-LD"
        ICAL = "ical", "iCal (.ics) feed"
        DEMO = "demo", "Demo data generator"

    key = models.SlugField(max_length=80, unique=True)
    name = models.CharField(max_length=200)
    kind = models.CharField(max_length=20, choices=Kind.choices)
    url = models.URLField(blank=True, max_length=500)
    venue = models.ForeignKey(
        Venue, null=True, blank=True, on_delete=models.SET_NULL, related_name="sources",
        help_text="Set when every event from this source happens at one venue.",
    )
    default_category = models.CharField(max_length=20, choices=Category.choices, blank=True)
    config = models.JSONField(default=dict, blank=True, help_text="Adapter-specific options.")
    enabled = models.BooleanField(default=False)
    interval_hours = models.PositiveSmallIntegerField(null=True, blank=True, help_text="Blank = SCRAPE_INTERVAL_HOURS.")
    last_run_at = models.DateTimeField(null=True, blank=True)
    last_success_at = models.DateTimeField(null=True, blank=True)
    last_status = models.CharField(max_length=20, blank=True)
    notes = models.TextField(blank=True)

    class Meta:
        ordering = ["key"]

    def __str__(self) -> str:
        return self.name


class Event(models.Model):
    title = models.CharField(max_length=300)
    category = models.CharField(max_length=20, choices=Category.choices, db_index=True)
    venue = models.ForeignKey(Venue, on_delete=models.CASCADE, related_name="events")
    starts_at = models.DateTimeField(db_index=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    price_min = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    price_max = models.DecimalField(max_digits=8, decimal_places=2, null=True, blank=True)
    is_free = models.BooleanField(default=False)
    currency = models.CharField(max_length=3, default="USD")
    image_url = models.URLField(blank=True, max_length=800)
    short_description = models.CharField(max_length=500, blank=True)
    source = models.ForeignKey(Source, on_delete=models.CASCADE, related_name="events")
    source_url = models.URLField(max_length=800)
    external_id = models.CharField(max_length=200, blank=True)
    fingerprint = models.CharField(max_length=64, unique=True, help_text="Dedupe key: title + venue + start time.")
    is_cancelled = models.BooleanField(default=False)
    is_demo = models.BooleanField(default=False)
    first_seen_at = models.DateTimeField(auto_now_add=True)
    last_seen_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["starts_at"]
        indexes = [models.Index(fields=["starts_at", "category"])]

    def __str__(self) -> str:
        return f"{self.title} @ {self.venue.name} ({self.starts_at:%Y-%m-%d %H:%M})"


class ScrapeRun(models.Model):
    source = models.ForeignKey(Source, on_delete=models.CASCADE, related_name="runs")
    started_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, default="running")
    events_found = models.PositiveIntegerField(default=0)
    events_created = models.PositiveIntegerField(default=0)
    events_updated = models.PositiveIntegerField(default=0)
    error_log = models.TextField(blank=True)

    class Meta:
        ordering = ["-started_at"]

    def __str__(self) -> str:
        return f"{self.source.key} {self.started_at:%Y-%m-%d %H:%M} {self.status}"


class SavedEvent(models.Model):
    """An event a user added to "My events". The PoC's profile feature."""

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved_events")
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="saved_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["event__starts_at"]
        constraints = [models.UniqueConstraint(fields=["user", "event"], name="unique_saved_event")]

    def __str__(self) -> str:
        return f"{self.user} saved {self.event}"
