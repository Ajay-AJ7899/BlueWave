import math


EARTH_RADIUS_KM = 6371.0


def calculate_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculate the great-circle distance between two points using the Haversine formula."""
    lat1_rad = math.radians(lat1)
    lon1_rad = math.radians(lon1)
    lat2_rad = math.radians(lat2)
    lon2_rad = math.radians(lon2)

    delta_lat = lat2_rad - lat1_rad
    delta_lon = lon2_rad - lon1_rad

    haversine = (
        math.sin(delta_lat / 2) ** 2
        + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lon / 2) ** 2
    )
    arc = 2 * math.atan2(math.sqrt(haversine), math.sqrt(1 - haversine))
    return EARTH_RADIUS_KM * arc


def determine_relative_position(
    ship_lat: float,
    ship_lng: float,
    zone_lat: float,
    zone_lng: float,
) -> tuple[str | None, str | None]:
    """Return the ship position relative to the pollution zone on latitude and longitude axes."""
    lat_relation = None
    lng_relation = None

    if ship_lat < zone_lat:
        lat_relation = "south"
    elif ship_lat > zone_lat:
        lat_relation = "north"

    if ship_lng < zone_lng:
        lng_relation = "west"
    elif ship_lng > zone_lng:
        lng_relation = "east"

    return lat_relation, lng_relation


def km_to_latitude_delta(distance_km: float) -> float:
    """Convert kilometers into latitude degree offset."""
    return distance_km / 111.32


def km_to_longitude_delta(distance_km: float, latitude: float) -> float:
    """Convert kilometers into longitude degree offset at a given latitude."""
    cosine = math.cos(math.radians(latitude))
    if abs(cosine) < 1e-6:
        return 0.0
    return distance_km / (111.32 * cosine)


def project_point(
    latitude: float,
    longitude: float,
    bearing_degrees: float,
    distance_km: float,
) -> tuple[float, float]:
    """Project a point by bearing and distance using simple lat/lon deltas."""
    angle = math.radians(bearing_degrees % 360)
    next_lat = latitude + math.cos(angle) * km_to_latitude_delta(distance_km)
    next_lon = longitude + math.sin(angle) * km_to_longitude_delta(distance_km, latitude)
    return round(next_lat, 5), round(next_lon, 5)


def route_intersects_zone(
    route_points: list[list[float]] | list[tuple[float, float]],
    zone_center: tuple[float, float],
    radius_km: float,
    *,
    buffer_km: float = 0.0,
    samples_per_segment: int = 16,
) -> bool:
    """Return whether a polyline passes through a circular risk zone."""
    if len(route_points) < 2:
        point = route_points[0]
        return (
            calculate_distance_km(point[0], point[1], zone_center[0], zone_center[1])
            <= radius_km + buffer_km
        )

    safe_radius = radius_km + buffer_km

    for start, end in zip(route_points, route_points[1:]):
        for sample_index in range(samples_per_segment + 1):
            ratio = sample_index / samples_per_segment
            lat = start[0] + (end[0] - start[0]) * ratio
            lon = start[1] + (end[1] - start[1]) * ratio
            if calculate_distance_km(lat, lon, zone_center[0], zone_center[1]) <= safe_radius:
                return True

    return False
