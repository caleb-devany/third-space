import json
from pathlib import Path
from unittest import mock

from django.test import TestCase, override_settings

from events.models import Event, Source, Venue
from scrapers.adapters.ical import events_from_ics
from scrapers.adapters.jsonld import JsonLdAdapter, events_from_html
from scrapers.adapters.ticketmaster import TicketmasterAdapter, parse_event
from scrapers.categorize import categorize
from scrapers.pipeline import fingerprint, run_source

FIX = Path(__file__).parent / "fixtures"


class CategorizeTests(TestCase):
    def test_rules(self):
        self.assertEqual(categorize(title="Stand-up Showcase"), "standup")
        self.assertEqual(categorize(keywords=["ScreeningEvent"]), "movie")
        self.assertEqual(categorize(title="Brighton Bazaar: Holiday Edition"), "social")
        self.assertEqual(categorize(title="Jazz Quartet"), "live_music")
        self.assertEqual(categorize(title="Mystery thing", default="play"), "play")
        self.assertEqual(categorize(title="Mystery thing"), "")
        self.assertEqual(categorize(title="PhotoWalks Beacon Hill Tour", default="social"), "social")
        self.assertEqual(categorize(title="Syd & Olivia Talk S&*t LIVE", default="standup"), "standup")
        self.assertEqual(categorize(title="Live Band Line Dancing", default="social"), "live_music")

    def test_fingerprint_rounds_to_half_hour(self):
        from datetime import datetime, timezone
        a = datetime(2030, 1, 1, 20, 0, tzinfo=timezone.utc)
        b = datetime(2030, 1, 1, 20, 10, tzinfo=timezone.utc)
        self.assertEqual(fingerprint("The Band (21+)", 1, a), fingerprint("the band", 1, b))


class JsonLdTests(TestCase):
    def test_extracts_events_and_skips_noise(self):
        events = events_from_html((FIX / "venue_calendar.html").read_text(), "https://venue.example/calendar")
        self.assertEqual(len(events), 2)
        band, trivia = events
        self.assertEqual(band.category_hint, "live_music")
        self.assertEqual(band.source_url, "https://venue.example/shows/example-band")
        self.assertEqual((band.price_min, band.price_max), (25.0, 40.0))
        self.assertEqual(band.image_url, "https://example.com/band.jpg")
        self.assertEqual(band.venue.city, "Cambridge")
        self.assertTrue(trivia.is_free)
        self.assertIn("trivia", trivia.keywords)
        self.assertIsNotNone(trivia.starts_at.tzinfo)

    def test_reads_microdata(self):
        events = events_from_html((FIX / "microdata_event.html").read_text(), "https://cal.example/events/trivia")
        self.assertEqual(len(events), 1)
        ev = events[0]
        self.assertEqual(ev.title, "Trivia Night")
        self.assertEqual(ev.starts_at.isoformat(), "2030-03-12T19:00:00-04:00")
        self.assertEqual(ev.source_url, "https://cal.example/events/trivia")  # Place url isn't the event's
        self.assertEqual((ev.venue.name, ev.venue.city, ev.venue.zip), ("Example Pub", "Brighton", "02135"))
        self.assertEqual(categorize(title=ev.title, keywords=ev.keywords), "social")

    def test_listing_item_borrows_time_from_text(self):
        page = ('<li itemscope itemtype="https://schema.org/Event"><h3 itemprop="name">Fossil Talk</h3>'
                '<p class="time">Wednesday, Dec 09, 2030 7:30p</p>'
                '<meta itemprop="startDate" content="2030-12-09"></li>')
        ev = events_from_html(page, "https://cal.example/events")[0]
        self.assertEqual(ev.starts_at.isoformat(), "2030-12-09T19:30:00-05:00")

    def test_title_cleanup_and_local_time(self):
        page = ('<script type="application/ld+json">{"@type":"ScreeningEvent",'
                '"name":"Twin Peaks (Part 15 &amp; 16) - 12/9/30 @ 8:00 pm",'
                '"startDate":"2030-12-09T20:00:00+00:00"}</script>')
        src = Source(key="cinema", name="Cinema", kind="jsonld", url="https://cinema.example/",
                     config={"local_time": True})
        with mock.patch("scrapers.adapters.jsonld.get_text", return_value=page):
            ev = JsonLdAdapter().fetch(src)[0]
        self.assertEqual(ev.title, "Twin Peaks (Part 15 & 16)")
        self.assertEqual(ev.starts_at.isoformat(), "2030-12-09T20:00:00-05:00")


class ICalTests(TestCase):
    def test_parses_feed_and_skips_untitled(self):
        events = events_from_ics((FIX / "venue_feed.ics").read_text(), "https://theatre.example/")
        self.assertEqual(len(events), 1)
        play = events[0]
        self.assertEqual(play.title, "Example Play")
        self.assertEqual(play.source_url, "https://theatre.example/shows/example-play/")
        self.assertEqual(play.keywords, ["Performance"])
        self.assertEqual((play.starts_at.hour, play.starts_at.minute), (19, 30))

    def test_local_time_reads_mislabelled_utc_as_boston(self):
        ics = (FIX / "venue_feed.ics").read_text().replace("TZID=America/New_York", "TZID=UTC")
        utc = events_from_ics(ics, "https://theatre.example/")[0]
        local = events_from_ics(ics, "https://theatre.example/", local_time=True)[0]
        self.assertEqual(utc.starts_at.isoformat(), "2030-01-29T19:30:00+00:00")
        self.assertEqual(local.starts_at.isoformat(), "2030-01-29T19:30:00-05:00")

    def test_pinned_venue_wins_over_page_venue_name(self):
        venue = Venue.objects.create(slug="club-passim", name="Club Passim", city="Cambridge",
                                     lat=42.373, lng=-71.119, categories=["live_music"])
        src = Source.objects.create(key="passim", name="Passim", kind="jsonld", url="https://x.example/",
                                    venue=venue, default_category="live_music")
        html = (FIX / "venue_calendar.html").read_text()  # its events name other venues
        with mock.patch("scrapers.adapters.jsonld.get_text", return_value=html):
            run = run_source(src)
        self.assertEqual(run.status, "ok", run.error_log)
        self.assertEqual(Venue.objects.count(), 1)
        self.assertEqual(set(Event.objects.values_list("venue__slug", flat=True)), {"club-passim"})

    def test_end_before_start_is_dropped(self):
        venue = Venue.objects.create(slug="club-passim", name="Club Passim", city="Cambridge",
                                     lat=42.373, lng=-71.119, categories=["live_music"])
        src = Source.objects.create(key="passim", name="Passim", kind="jsonld", url="https://x.example/", venue=venue)
        page = ('<script type="application/ld+json">{"@type":"MusicEvent","name":"Show",'
                '"startDate":"2030-12-11T19:00:00-05:00","endDate":"2030-12-11"}</script>')
        with mock.patch("scrapers.adapters.jsonld.get_text", return_value=page):
            run_source(src)
        self.assertIsNone(Event.objects.get().ends_at)


@override_settings(TICKETMASTER_API_KEY="test", SCRAPER_MIN_DELAY_S=0)
class TicketmasterTests(TestCase):
    def setUp(self):
        self.page = json.loads((FIX / "ticketmaster_page.json").read_text())

    def test_parse_event(self):
        ev = parse_event(self.page["_embedded"]["events"][0])
        self.assertEqual(ev.category_hint, "live_music")
        self.assertEqual(ev.image_url, "https://img/big.jpg")
        self.assertEqual((ev.price_min, ev.price_max), (45.0, 125.0))
        self.assertIsNone(parse_event(self.page["_embedded"]["events"][2]))  # sports skipped

    def test_run_source_saves_and_dedupes(self):
        src = Source.objects.create(key="ticketmaster", name="Ticketmaster", kind="ticketmaster", enabled=True)
        with mock.patch("scrapers.adapters.ticketmaster.get_json", return_value=self.page):
            run = run_source(src)
            self.assertEqual(run.status, "ok", run.error_log)
            self.assertEqual(run.events_created, 2)
            run2 = run_source(src)
        self.assertEqual(run2.events_created, 0)
        self.assertEqual(run2.events_updated, 2)
        self.assertEqual(Event.objects.count(), 2)
        venue = Venue.objects.get(external_ids__ticketmaster="KovZ-test")
        self.assertAlmostEqual(venue.lat, 42.366)
        self.assertEqual(set(Event.objects.values_list("category", flat=True)), {"live_music", "standup"})

    def test_missing_key_is_reported_not_raised(self):
        src = Source.objects.create(key="tm", name="TM", kind="ticketmaster", enabled=True)
        with override_settings(TICKETMASTER_API_KEY=""):
            run = run_source(src)
        self.assertEqual(run.status, "error")
        self.assertIn("TICKETMASTER_API_KEY", run.error_log)
