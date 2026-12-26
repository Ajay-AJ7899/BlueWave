"""Ocean wind/current overlay service with OpenWeather + mock fallback."""

from __future__ import annotations

from datetime import datetime, timezone
from functools import lru_cache
import json
import logging
from math import cos, radians, sin
from random import Random
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.core.config import Settings, get_settings
from app.models.ocean import OceanConditionsResponse, OceanFlowLine, OceanVector


logger = logging.getLogger(__name__)


def _km_to_lat(km: float) -> float:
    return km / 111.32


def _km_to_lon(km: float, lat: float) -> float:
    return km / (111.32 * max(0.2, cos(radians(lat))))


def _project(lat: float, lon: float, direction: float, distance_km: float) -> tuple[float, float]:
    angle = radians(direction)
    return (
        round(lat + cos(angle) * _km_to_lat(distance_km), 4),
        round(lon + sin(angle) * _km_to_lon(distance_km, lat), 4),
    )


class OceanConditionsService:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def get_conditions(self, lat: float, lon: float, radius_km: float) -> OceanConditionsResponse:
        wind_speed, wind_direction, wind_source = self._load_wind(lat, lon)
        current_direction, current_speed = self._build_mock_current(lat, lon, wind_direction)

        return OceanConditionsResponse(
            center=(lat, lon),
            radius_km=radius_km,
            updated_at=datetime.now(timezone.utc).isoformat(),
            wind_source=wind_source,
            current_source="mock",
            wind_speed=wind_speed,
            wind_direction=wind_direction,
            wind_vectors=self._build_wind_vectors(lat, lon, radius_km, wind_speed, wind_direction),
            current_vectors=self._build_current_vectors(
                lat,
                lon,
                radius_km,
                current_speed,
                current_direction,
            ),
        )

    def _load_wind(self, lat: float, lon: float) -> tuple[float, float, str]:
        if self._settings.openweather_api_key:
            try:
                return (*self._fetch_openweather_wind(lat, lon), "openweather")
            except Exception:
                logger.exception("Falling back to mock wind after OpenWeather failure")

        return (*self._build_mock_wind(lat, lon), "mock")

    def _fetch_openweather_wind(self, lat: float, lon: float) -> tuple[float, float]:
        params = {
            "lat": f"{lat:.4f}",
            "lon": f"{lon:.4f}",
            "appid": self._settings.openweather_api_key,
            "units": "metric",
        }
        url = f"https://api.openweathermap.org/data/2.5/weather?{urlencode(params)}"
        request = Request(
            url,
            headers={"Accept": "application/json", "User-Agent": "BioTwinX/1.0"},
        )

        try:
            with urlopen(request, timeout=self._settings.vessel_provider_timeout_seconds) as response:
                payload = json.loads(response.read().decode("utf-8"))
        except HTTPError as exc:
            raise RuntimeError(f"OpenWeather request failed with {exc.code}") from exc
        except URLError as exc:
            raise RuntimeError("OpenWeather request failed") from exc

        wind = payload.get("wind", {})
        speed = round(float(wind.get("speed") or 0), 1)
        direction = float(wind.get("deg") or 0) % 360
        return speed, direction

    def _build_mock_wind(self, lat: float, lon: float) -> tuple[float, float]:
        seed = Random(f"wind:{lat:.3f}:{lon:.3f}")
        speed = round(4.8 + seed.uniform(0.8, 4.2), 1)
        direction = round((seed.uniform(0, 360) + (lat + lon) * 3) % 360, 1)
        return speed, direction

    def _build_mock_current(self, lat: float, lon: float, wind_direction: float) -> tuple[float, float]:
        seed = Random(f"current:{lat:.3f}:{lon:.3f}")
        direction = round((wind_direction + 18 + seed.uniform(-22, 22)) % 360, 1)
        speed = round(0.7 + seed.uniform(0.2, 0.9), 2)
        return direction, speed

    def _build_wind_vectors(
        self,
        lat: float,
        lon: float,
        radius_km: float,
        wind_speed: float,
        wind_direction: float,
    ) -> list[OceanVector]:
        vectors: list[OceanVector] = []
        offsets = [(-0.34, -0.18), (0.1, -0.24), (0.36, -0.02), (-0.18, 0.22), (0.22, 0.28)]
        lat_scale = _km_to_lat(radius_km * 0.55)
        lon_scale = _km_to_lon(radius_km * 0.55, lat)

        for index, (offset_lat, offset_lon) in enumerate(offsets):
            vector_speed = round(max(0.5, wind_speed + (index - 2) * 0.4), 1)
            vector_direction = round((wind_direction + (index - 2) * 8) % 360, 1)
            vectors.append(
                OceanVector(
                    id=f"wind-{index}",
                    position=(
                        round(lat + offset_lat * lat_scale, 4),
                        round(lon + offset_lon * lon_scale, 4),
                    ),
                    speed=vector_speed,
                    direction=vector_direction,
                )
            )

        return vectors

    def _build_current_vectors(
        self,
        lat: float,
        lon: float,
        radius_km: float,
        current_speed: float,
        current_direction: float,
    ) -> list[OceanFlowLine]:
        lines: list[OceanFlowLine] = []
        seeds = [(-0.28, -0.12), (0.02, 0.04), (0.26, 0.18)]
        lat_scale = _km_to_lat(radius_km * 0.45)
        lon_scale = _km_to_lon(radius_km * 0.45, lat)

        for index, (offset_lat, offset_lon) in enumerate(seeds):
            start = (
                round(lat + offset_lat * lat_scale, 4),
                round(lon + offset_lon * lon_scale, 4),
            )
            mid = _project(start[0], start[1], current_direction, radius_km * 0.12)
            end = _project(mid[0], mid[1], current_direction, radius_km * 0.12)
            lines.append(
                OceanFlowLine(
                    id=f"current-{index}",
                    positions=[start, mid, end],
                    speed=round(current_speed + index * 0.1, 2),
                    direction=current_direction,
                )
            )

        return lines


@lru_cache
def get_ocean_conditions_service() -> OceanConditionsService:
    return OceanConditionsService(get_settings())
