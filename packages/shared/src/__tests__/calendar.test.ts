import { test } from "node:test";
import assert from "node:assert/strict";
import { buildMonthGrid, intersectRange, normalizeRange, addDays, presetRange } from "../calendar.ts";
import { exploreReducer, initialExploreState } from "../hooks.ts";
import { createDemoClient } from "../api.ts";

test("month grid is 6x7 and starts on a Sunday", () => {
  const g = buildMonthGrid(2026, 11); // December 2026
  assert.equal(g.length, 6);
  assert.ok(g.every((w) => w.length === 7));
  assert.equal(g[0][0], "2026-11-29");
  assert.ok(g.flat().includes("2026-12-31"));
});

test("ranges normalize and intersect", () => {
  assert.deepEqual(normalizeRange("2026-12-20", "2026-12-12"), { start: "2026-12-12", end: "2026-12-20" });
  assert.equal(intersectRange({ start: "2026-12-01", end: "2026-12-05" }, { start: "2026-12-10", end: "2026-12-12" }), null);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("range mode: two taps set a range, then taps open days and keep the range", () => {
  let s = initialExploreState();
  s = exploreReducer(s, { type: "toggleRangeMode" });
  s = exploreReducer(s, { type: "tapDay", day: "2026-12-20" });
  s = exploreReducer(s, { type: "tapDay", day: "2026-12-12" });
  assert.deepEqual(s.range, { start: "2026-12-12", end: "2026-12-20" });
  assert.equal(s.rangeMode, false);
  s = exploreReducer(s, { type: "tapDay", day: "2026-12-15" });
  assert.equal(s.selectedDay, "2026-12-15");
  s = exploreReducer(s, { type: "closeDay" });
  assert.equal(s.selectedDay, null);
  assert.deepEqual(s.range, { start: "2026-12-12", end: "2026-12-20" });
});

test("demo client filters by category and radius", async () => {
  const c = createDemoClient();
  const all = await c.listEvents({ start: "2026-12-12", end: "2026-12-12", categories: [], origin: null, radiusMi: 50, price: "any", times: [] });
  assert.ok(all.count > 0);
  const music = await c.listEvents({ start: "2026-12-12", end: "2026-12-12", categories: ["live_music"], origin: null, radiusMi: 50, price: "any", times: [] });
  assert.ok(music.results.every((e) => e.category === "live_music"));
  const near = await c.listEvents({
    start: "2026-12-12", end: "2026-12-12", categories: [],
    origin: { label: "Harvard Sq", lat: 42.3736, lng: -71.119 }, radiusMi: 3, price: "any", times: [],
  });
  assert.ok(near.results.every((e) => (e.distanceMi ?? 99) <= 3));
});

test("demo client: price filter and saved events", async () => {
  const c = createDemoClient();
  const free = await c.listEvents({ start: "2026-12-12", end: "2026-12-14", categories: [], origin: null, radiusMi: 50, price: "free", times: [] });
  assert.ok(free.results.every((e) => e.isFree));
  const p = await c.signIn("Alex");
  const all = await c.listEvents({ start: "2026-12-12", end: "2026-12-12", categories: [], origin: null, radiusMi: 50, price: "any", times: [] });
  await c.saveEvent(p.token, all.results[0]);
  await c.saveEvent(p.token, all.results[0]);
  assert.equal((await c.listSaved(p.token)).results.length, 1);
  await c.unsaveEvent(p.token, all.results[0].id);
  assert.equal((await c.listSaved(p.token)).results.length, 0);
});

test("date presets", () => {
  // 2026-12-09 is a Wednesday.
  assert.deepEqual(presetRange("weekend", "2026-12-09"), { start: "2026-12-11", end: "2026-12-13" });
  assert.deepEqual(presetRange("weekend", "2026-12-12"), { start: "2026-12-12", end: "2026-12-13" });
  assert.deepEqual(presetRange("next7", "2026-12-09"), { start: "2026-12-09", end: "2026-12-15" });
  assert.deepEqual(presetRange("month", "2026-12-09"), { start: "2026-12-09", end: "2026-12-31" });
});

test("time-of-day filter", async () => {
  const c = createDemoClient();
  const r = await c.listEvents({ start: "2026-12-12", end: "2026-12-13", categories: [], origin: null, radiusMi: 50, price: "any", times: ["evening"] });
  assert.ok(r.results.length > 0);
  for (const e of r.results) {
    const h = Number(e.startsAt.slice(11, 13));
    assert.ok(h >= 17 && h < 21, e.startsAt);
  }
});
