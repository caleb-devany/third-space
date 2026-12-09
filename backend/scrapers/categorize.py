"""Map whatever a source calls an event onto the app's five categories.

Order of precedence:
 1. An explicit hint from the adapter that is already a category key.
 2. schema.org types / genres / tags / title keywords (rules below).
 3. The Source's default_category.
 4. The venue's first listed category.
Returns "" when nothing matches; the pipeline skips those events (they show up in the
ScrapeRun log so you can add a rule).
"""

import re

CATEGORY_KEYS = {"live_music", "movie", "play", "standup", "social"}

# (category, pattern) checked in order against "types + keywords + title", lowercased.
RULES: list[tuple[str, re.Pattern]] = [
    ("standup", re.compile(r"\b(comedyevent|comedy|stand[- ]?up|comedian|improv|sketch|open mic comedy)\b")),
    ("movie", re.compile(r"\b(screeningevent|film|movie|screening|cinema|70mm|35mm|double feature|premiere screening)\b")),
    ("play", re.compile(r"\b(theaterevent|theatre|theater|musical|play|opera|ballet|dance|broadway|staged reading)\b")),
    ("social", re.compile(r"\b(socialevent|festival|fair|market|bazaar|trivia|quiz|board ?games?|game night|bingo|karaoke|meetup|mixer|drag|flea|vendors?|pop[- ]?up|social)\b")),
    # Not "live" or "tour": too broad ("Photo Tour", "Podcast LIVE"). Unmatched events
    # fall back to the source's default category instead.
    ("live_music", re.compile(r"\b(musicevent|music|concert|band|dj|edm|jazz|rock|folk|hip[- ]?hop|r&b|indie|punk|metal|country|blues|orchestra|symphony)\b")),
]

# Ticketmaster classification segment/genre names -> category
TICKETMASTER_SEGMENTS = {"Music": "live_music", "Film": "movie"}
TICKETMASTER_GENRES = {"Comedy": "standup", "Theatre": "play", "Musical": "play", "Opera": "play",
                       "Dance": "play", "Fairs & Festivals": "social", "Community/Civic": "social"}


def categorize(*, hint: str = "", keywords: list[str] | None = None, title: str = "",
               default: str = "", venue_categories: list[str] | None = None) -> str:
    if hint in CATEGORY_KEYS:
        return hint
    haystack = " ".join([hint, *(keywords or []), title]).lower()
    for cat, pattern in RULES:
        if pattern.search(haystack):
            return cat
    if default in CATEGORY_KEYS:
        return default
    for c in venue_categories or []:
        if c in CATEGORY_KEYS:
            return c
    return ""
