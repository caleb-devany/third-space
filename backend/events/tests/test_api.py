from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from django.test import TestCase

from events.models import Event, Source, Venue

BOSTON = ZoneInfo("America/New_York")


class ApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        src = Source.objects.create(key="t", name="Test source", kind="jsonld")
        cls.cambridge = Venue.objects.create(slug="sinclair", name="The Sinclair", city="Cambridge", lat=42.3736, lng=-71.1190, categories=["live_music"])
        cls.worcester = Venue.objects.create(slug="palladium", name="The Palladium", city="Worcester", lat=42.2626, lng=-71.8023, categories=["live_music"])
        day = datetime(2030, 5, 10, 20, 0, tzinfo=BOSTON)
        for i, (v, cat) in enumerate([(cls.cambridge, "live_music"), (cls.cambridge, "standup"), (cls.worcester, "live_music")]):
            Event.objects.create(title=f"E{i}", category=cat, venue=v, starts_at=day + timedelta(minutes=i),
                                 source=src, source_url="https://x.example", fingerprint=f"f{i}")
        # 11:30 PM Boston time is the next day in UTC; must still count as May 10.
        Event.objects.create(title="Late", category="social", venue=cls.cambridge,
                             starts_at=datetime(2030, 5, 10, 23, 30, tzinfo=BOSTON),
                             source=src, source_url="https://x.example", fingerprint="late")

    def get(self, url, **params):
        return self.client.get(url, params)

    def test_list_shape_and_category_filter(self):
        r = self.get("/api/v1/events/", start="2030-05-10", end="2030-05-10", categories="live_music")
        self.assertEqual(r.status_code, 200)
        body = r.json()
        self.assertEqual(body["count"], 2)
        e = body["results"][0]
        for key in ("id", "title", "category", "venue", "startsAt", "sourceUrl", "sourceName", "distanceMi", "isFree"):
            self.assertIn(key, e)

    def test_radius_filter(self):
        r = self.get("/api/v1/events/", start="2030-05-10", end="2030-05-10", lat=42.3601, lng=-71.0589, radius=10)
        titles = {e["title"] for e in r.json()["results"]}
        self.assertNotIn("E2", titles)  # Worcester is ~40 mi away
        self.assertIn("E0", titles)
        self.assertTrue(all(e["distanceMi"] <= 10 for e in r.json()["results"]))

    def test_summary_uses_boston_day_boundaries(self):
        r = self.get("/api/v1/events/summary/", start="2030-05-10", end="2030-05-11")
        days = r.json()["days"]
        self.assertEqual(days["2030-05-10"]["total"], 4)
        self.assertNotIn("2030-05-11", days)
        self.assertLessEqual(len(days["2030-05-10"]["preview"]), 3)

    def test_price_filter(self):
        Event.objects.filter(title="E0").update(is_free=True)
        Event.objects.filter(title="E1").update(price_min=30)
        Event.objects.filter(title="E2").update(price_min=20)
        free = {e["title"] for e in self.get("/api/v1/events/", start="2030-05-10", end="2030-05-10", price="free").json()["results"]}
        self.assertEqual(free, {"E0"})
        u25 = {e["title"] for e in self.get("/api/v1/events/", start="2030-05-10", end="2030-05-10", price="under25").json()["results"]}
        self.assertEqual(u25, {"E0", "E2"})

    def test_time_of_day_filter(self):
        night = {e["title"] for e in self.get("/api/v1/events/", start="2030-05-10", end="2030-05-10", times="night").json()["results"]}
        self.assertEqual(night, {"Late"})  # 11:30 PM Boston
        evening = {e["title"] for e in self.get("/api/v1/events/", start="2030-05-10", end="2030-05-10", times="evening").json()["results"]}
        self.assertEqual(evening, {"E0", "E1", "E2"})
        self.assertEqual(self.get("/api/v1/events/", times="brunch").status_code, 400)

    def test_demo_profile_saved_events(self):
        token = self.client.post("/api/v1/auth/demo/", {"name": "Alex"}, content_type="application/json").json()["token"]
        auth = {"HTTP_AUTHORIZATION": f"Token {token}"}
        eid = Event.objects.get(title="E0").id
        self.assertEqual(self.client.get("/api/v1/me/saved/").status_code, 401)
        self.assertEqual(self.client.put(f"/api/v1/me/saved/{eid}/", **auth).status_code, 204)
        self.client.put(f"/api/v1/me/saved/{eid}/", **auth)  # idempotent
        saved = self.client.get("/api/v1/me/saved/", **auth).json()["results"]
        self.assertEqual([e["title"] for e in saved], ["E0"])
        self.client.delete(f"/api/v1/me/saved/{eid}/", **auth)
        self.assertEqual(self.client.get("/api/v1/me/saved/", **auth).json()["results"], [])
        # Same name returns the same profile.
        again = self.client.post("/api/v1/auth/demo/", {"name": "alex"}, content_type="application/json").json()["token"]
        self.assertEqual(token, again)

    def test_validation(self):
        self.assertEqual(self.get("/api/v1/events/", categories="opera").status_code, 400)
        self.assertEqual(self.get("/api/v1/events/", lat=40.71, lng=-74.0, radius=10).json()["code"], "outside_service_area")
        self.assertEqual(self.get("/api/v1/events/", lat=42.36, lng=-71.05, radius=7).status_code, 400)
        self.assertEqual(self.get("/api/v1/events/", start="2030-01-01", end="2030-06-01").status_code, 400)
        self.assertEqual(self.get("/api/v1/events/", price="cheap").status_code, 400)
