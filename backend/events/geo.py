import math

from django.conf import settings

EARTH_RADIUS_MI = 3958.8


def haversine_mi(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    p = math.radians
    h = math.sin(p(lat2 - lat1) / 2) ** 2 + math.cos(p(lat1)) * math.cos(p(lat2)) * math.sin(p(lng2 - lng1) / 2) ** 2
    return 2 * EARTH_RADIUS_MI * math.asin(math.sqrt(h))


def bounding_box(lat: float, lng: float, radius_mi: float) -> tuple[float, float, float, float]:
    """Cheap pre-filter for the DB query; exact distance is checked afterwards."""
    dlat = radius_mi / 69.0
    dlng = radius_mi / (69.0 * max(math.cos(math.radians(lat)), 0.01))
    return lat - dlat, lat + dlat, lng - dlng, lng + dlng


def in_service_area(lat: float, lng: float) -> bool:
    c_lat, c_lng = settings.SERVICE_CENTER
    return haversine_mi(c_lat, c_lng, lat, lng) <= settings.SERVICE_RADIUS_MI
