import logging

from app.models.simulation import ShipRedirectRequest, ShipRedirectResponse
from app.utils.geo import (
    calculate_distance_km,
    determine_relative_position,
    km_to_latitude_delta,
    km_to_longitude_delta,
    project_point,
    route_intersects_zone,
)


logger = logging.getLogger(__name__)


class RouteEngine:
    """Simple geospatial route-suggestion engine for pollution avoidance."""

    def suggest_redirection(self, payload: ShipRedirectRequest) -> ShipRedirectResponse:
        zone = payload.pollution_zone
        ship_lat = payload.ship_latitude
        ship_lng = payload.ship_longitude
        zone_lat = zone.latitude
        zone_lng = zone.longitude
        original_path_points = self._build_original_path(payload)

        distance_km = calculate_distance_km(ship_lat, ship_lng, zone_lat, zone_lng)
        near_risk_zone = distance_km <= (zone.radius_km + 5.0)
        current_toward_ship = self._is_current_pushing_toward_ship(payload)
        route_intersects_pollution = route_intersects_zone(
            original_path_points,
            (zone_lat, zone_lng),
            zone.radius_km,
            buffer_km=1.2,
        )

        logger.info(
            "Route evaluation ship=%s zone=%s distance=%.2f near_risk=%s route_intersects=%s current_toward_ship=%s",
            payload.ship_coordinates,
            zone.center,
            distance_km,
            near_risk_zone,
            route_intersects_pollution,
            current_toward_ship,
        )

        if not (route_intersects_pollution or (near_risk_zone and current_toward_ship)):
            return ShipRedirectResponse(
                risk_detected=False,
                original_route=payload.ship_coordinates,
                severity_level=self._severity_level(
                    distance_km,
                    zone.radius_km,
                    current_toward_ship,
                    route_intersects_pollution,
                ),
                path_points=original_path_points,
                original_path_points=original_path_points,
                route_intersects_pollution=route_intersects_pollution,
                current_push_risk=current_toward_ship,
                message="Current route is safe. No redirection needed.",
            )

        recommended_path_points, reroute_direction = self._build_recommended_path(
            payload,
            original_path_points=original_path_points,
            distance_km=distance_km,
        )
        safest_route = self._select_safest_route(
            original_path_points=original_path_points,
            recommended_path_points=recommended_path_points,
            zone_center=(zone_lat, zone_lng),
            radius_km=zone.radius_km,
        )
        recommended_route = safest_route[-1]
        shift_distance_km = calculate_distance_km(
            ship_lat,
            ship_lng,
            recommended_route[0],
            recommended_route[1],
        )
        rounded_shift = round(shift_distance_km, 2)
        severity_level = self._severity_level(
            distance_km,
            zone.radius_km,
            current_toward_ship,
            route_intersects_pollution,
        )
        message = self._build_message(
            reroute_direction=reroute_direction,
            shift_distance_km=rounded_shift,
            current_direction=payload.current_direction,
        )

        return ShipRedirectResponse(
            risk_detected=True,
            original_route=payload.ship_coordinates,
            suggested_route=recommended_route,
            distance_shift_km=rounded_shift,
            severity_level=severity_level,
            path_points=safest_route,
            original_path_points=original_path_points,
            recommended_path_points=safest_route,
            route_intersects_pollution=route_intersects_pollution,
            current_push_risk=current_toward_ship,
            recommendation_label="AI Recommended Route",
            message=message,
        )

    def _is_current_pushing_toward_ship(self, payload: ShipRedirectRequest) -> bool:
        lat_relation, lng_relation = determine_relative_position(
            payload.ship_latitude,
            payload.ship_longitude,
            payload.pollution_zone.latitude,
            payload.pollution_zone.longitude,
        )
        direction = payload.current_direction

        return (lat_relation == "south" and direction == "south") or (
            lat_relation == "north" and direction == "north"
        ) or (lng_relation == "east" and direction == "east") or (
            lng_relation == "west" and direction == "west"
        )

    def _build_original_path(self, payload: ShipRedirectRequest) -> list[list[float]]:
        if payload.planned_route and len(payload.planned_route) >= 2:
            return [list(point) for point in payload.planned_route[-6:]]

        ship_lat = payload.ship_latitude
        ship_lng = payload.ship_longitude
        destination = project_point(
            ship_lat,
            ship_lng,
            self._direction_to_bearing(payload.current_direction),
            16,
        )
        return [[ship_lat, ship_lng], [destination[0], destination[1]]]

    def _build_recommended_path(
        self,
        payload: ShipRedirectRequest,
        *,
        original_path_points: list[list[float]],
        distance_km: float,
    ) -> tuple[list[list[float]], str]:
        ship_lat = payload.ship_latitude
        ship_lng = payload.ship_longitude
        zone_lat = payload.pollution_zone.latitude
        zone_lng = payload.pollution_zone.longitude
        lat_relation, lng_relation = determine_relative_position(ship_lat, ship_lng, zone_lat, zone_lng)

        destination = original_path_points[-1]
        safety_buffer_km = payload.pollution_zone.radius_km + 4.0 + (payload.wind_speed or 0) * 0.03
        wind_bias = ((payload.wind_direction or self._direction_to_bearing(payload.current_direction)) % 360) / 12

        reroute_direction = "north"
        if lat_relation and (abs(ship_lat - zone_lat) >= abs(ship_lng - zone_lng) or lng_relation is None):
            if lat_relation == "north":
                reroute_direction = "north"
                detour_bearing = (315 + wind_bias) % 360
                exit_bearing = (45 + wind_bias) % 360
            else:
                reroute_direction = "south"
                detour_bearing = (135 + wind_bias) % 360
                exit_bearing = (225 + wind_bias) % 360
        elif lng_relation == "east":
            reroute_direction = "east"
            detour_bearing = (45 + wind_bias) % 360
            exit_bearing = (315 + wind_bias) % 360
        else:
            reroute_direction = "west"
            detour_bearing = (225 + wind_bias) % 360
            exit_bearing = (135 + wind_bias) % 360

        waypoint_one = project_point(zone_lat, zone_lng, detour_bearing, safety_buffer_km)
        waypoint_two = project_point(zone_lat, zone_lng, exit_bearing, safety_buffer_km + max(2.0, distance_km * 0.1))

        recommended_path = [
            [ship_lat, ship_lng],
            [waypoint_one[0], waypoint_one[1]],
            [waypoint_two[0], waypoint_two[1]],
            [destination[0], destination[1]],
        ]

        return recommended_path, reroute_direction

    def _select_safest_route(
        self,
        *,
        original_path_points: list[list[float]],
        recommended_path_points: list[list[float]],
        zone_center: tuple[float, float],
        radius_km: float,
    ) -> list[list[float]]:
        original_intersects = route_intersects_zone(
            original_path_points,
            zone_center,
            radius_km,
            buffer_km=1.0,
        )
        recommended_intersects = route_intersects_zone(
            recommended_path_points,
            zone_center,
            radius_km,
            buffer_km=1.0,
        )

        if not recommended_intersects and original_intersects:
            return recommended_path_points
        if recommended_intersects and not original_intersects:
            return original_path_points

        original_min_distance = min(
            calculate_distance_km(point[0], point[1], zone_center[0], zone_center[1])
            for point in original_path_points
        )
        recommended_min_distance = min(
            calculate_distance_km(point[0], point[1], zone_center[0], zone_center[1])
            for point in recommended_path_points
        )

        return recommended_path_points if recommended_min_distance > original_min_distance else original_path_points

    def _severity_level(
        self,
        distance_km: float,
        radius_km: float,
        current_toward_ship: bool,
        route_intersects_pollution: bool,
    ) -> str:
        if route_intersects_pollution or (distance_km <= radius_km and current_toward_ship):
            return "High"
        if distance_km <= radius_km + 5.0 and current_toward_ship:
            return "Medium"
        return "Low"

    def _direction_to_bearing(self, direction: str) -> float:
        mapping = {
            "north": 0.0,
            "east": 90.0,
            "south": 180.0,
            "west": 270.0,
        }
        return mapping.get(direction, 0.0)

    def _build_message(
        self,
        *,
        reroute_direction: str,
        shift_distance_km: float,
        current_direction: str,
    ) -> str:
        rounded_km = max(1, round(shift_distance_km))
        return (
            f"Redirect ship {rounded_km} km {reroute_direction} to avoid pollution spread "
            f"caused by the incoming {current_direction} current."
        )


def get_route_engine() -> RouteEngine:
    """Return a route engine instance for FastAPI dependency injection."""
    return RouteEngine()
