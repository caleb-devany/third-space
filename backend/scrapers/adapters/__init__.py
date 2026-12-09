from .ical import ICalAdapter
from .jsonld import JsonLdAdapter
from .ticketmaster import TicketmasterAdapter

# Source.kind -> adapter. Add new adapters here (e.g. a Playwright-based one for JS-only sites).
ADAPTERS = {
    "ticketmaster": TicketmasterAdapter(),
    "jsonld": JsonLdAdapter(),
    "ical": ICalAdapter(),
}
