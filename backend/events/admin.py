"""The admin is the main tool for reviewing scraped data during the PoC:
spot bad categories, wrong venues, duplicates and failing sources."""

from django.contrib import admin, messages
from django.utils.html import format_html

from .models import Event, SavedEvent, ScrapeRun, Source, Venue


@admin.register(Venue)
class VenueAdmin(admin.ModelAdmin):
    list_display = ("name", "city", "state", "tier", "verified", "coords_precision", "event_count", "site")
    list_filter = ("tier", "verified", "state", "coords_precision")
    search_fields = ("name", "city", "address")
    list_editable = ("tier", "verified")
    prepopulated_fields = {"slug": ("name",)}

    @admin.display(description="Events")
    def event_count(self, obj):
        return obj.events.count()

    @admin.display(description="Website")
    def site(self, obj):
        return format_html('<a href="{}" target="_blank" rel="noopener">open ↗</a>', obj.website) if obj.website else "-"


class ScrapeRunInline(admin.TabularInline):
    model = ScrapeRun
    extra = 0
    max_num = 10
    readonly_fields = ("started_at", "finished_at", "status", "events_found", "events_created", "events_updated", "error_log")
    can_delete = False


@admin.register(Source)
class SourceAdmin(admin.ModelAdmin):
    list_display = ("key", "kind", "enabled", "venue", "last_status", "last_success_at", "event_count")
    list_filter = ("kind", "enabled", "last_status")
    list_editable = ("enabled",)
    search_fields = ("key", "name", "url")
    inlines = [ScrapeRunInline]
    actions = ["run_now"]

    @admin.display(description="Events")
    def event_count(self, obj):
        return obj.events.count()

    @admin.action(description="Scrape selected sources now")
    def run_now(self, request, queryset):
        from scrapers.pipeline import run_source

        for source in queryset:
            run = run_source(source)
            level = messages.SUCCESS if run.status == "ok" else messages.WARNING
            self.message_user(request, f"{source.key}: {run.status}, {run.events_found} found, {run.events_created} new", level)


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "venue", "starts_at", "price_label", "source", "is_demo", "link")
    list_filter = ("category", "is_demo", "is_cancelled", "source", ("starts_at", admin.DateFieldListFilter))
    search_fields = ("title", "venue__name")
    date_hierarchy = "starts_at"
    list_editable = ("category",)
    raw_id_fields = ("venue",)
    actions = ["delete_demo"]

    @admin.display(description="Price")
    def price_label(self, obj):
        if obj.is_free:
            return "Free"
        return f"${obj.price_min:.0f}" if obj.price_min is not None else "-"

    @admin.display(description="Source page")
    def link(self, obj):
        return format_html('<a href="{}" target="_blank" rel="noopener">open ↗</a>', obj.source_url)

    @admin.action(description="Delete demo events in selection")
    def delete_demo(self, request, queryset):
        n, _ = queryset.filter(is_demo=True).delete()
        self.message_user(request, f"Deleted {n} demo rows.")


@admin.register(ScrapeRun)
class ScrapeRunAdmin(admin.ModelAdmin):
    list_display = ("source", "started_at", "status", "events_found", "events_created", "events_updated")
    list_filter = ("status", "source")
    readonly_fields = [f.name for f in ScrapeRun._meta.fields]


@admin.register(SavedEvent)
class SavedEventAdmin(admin.ModelAdmin):
    list_display = ("user", "event", "created_at")
    raw_id_fields = ("event",)
