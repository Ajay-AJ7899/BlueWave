"""Provider-backed vessel retrieval with fallback mock data."""

from __future__ import annotations

from copy import deepcopy
from functools import lru_cache
import json
import logging
from math import cos, radians, sin
from random import Random
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.core.config import Settings, get_settings
from app.models.vessel import VesselQuery, VesselRecord, VesselsResponse
from app.utils.geo import calculate_distance_km


logger = logging.getLogger(__name__)


MOCK_VESSELS: list[dict] = [
    {
        "id": "v-001",
        "name": "Atlas Meridian",
        "mmsi": "419002381",
        "type": "Cargo",
        "speed": 14.8,
        "heading": 58,
        "risk_score": 28,
        "updated_at": "17 sec ago",
        "position": (36.18, -6.42),
        "trail": [(35.82, -7.32), (35.94, -7.04), (36.02, -6.78), (36.1, -6.56), (36.18, -6.42)],
        "speed_trend": [12.6, 13.1, 13.8, 14.4, 14.8, 15.1, 14.8],
        "risk_trend": [20, 23, 24, 26, 27, 29, 28],
        "density_trend": [54, 56, 59, 58, 61, 60, 62],
    },
    {
        "id": "v-002",
        "name": "Strait Horizon",
        "mmsi": "228014920",
        "type": "Cargo",
        "speed": 12.9,
        "heading": 113,
        "risk_score": 41,
        "updated_at": "24 sec ago",
        "position": (36.09, -5.81),
        "trail": [(36.15, -6.32), (36.14, -6.18), (36.12, -6.04), (36.11, -5.93), (36.09, -5.81)],
        "speed_trend": [11.8, 12.1, 12.4, 12.8, 13.0, 13.1, 12.9],
        "risk_trend": [34, 35, 37, 39, 41, 42, 41],
        "density_trend": [58, 60, 61, 63, 65, 64, 62],
    },
    {
        "id": "v-003",
        "name": "Cadiz Current",
        "mmsi": "215445870",
        "type": "Fishing",
        "speed": 8.7,
        "heading": 146,
        "risk_score": 52,
        "updated_at": "39 sec ago",
        "position": (36.46, -6.25),
        "trail": [(36.59, -6.61), (36.55, -6.52), (36.52, -6.43), (36.49, -6.34), (36.46, -6.25)],
        "speed_trend": [8.0, 8.2, 8.4, 8.8, 9.0, 8.9, 8.7],
        "risk_trend": [43, 46, 47, 49, 51, 53, 52],
        "density_trend": [46, 48, 50, 52, 53, 51, 49],
    },
    {
        "id": "v-004",
        "name": "Nereid Vector",
        "mmsi": "563114205",
        "type": "Tanker",
        "speed": 11.3,
        "heading": 134,
        "risk_score": 82,
        "updated_at": "42 sec ago",
        "position": (25.14, 54.96),
        "trail": [(25.76, 54.34), (25.58, 54.48), (25.4, 54.66), (25.27, 54.82), (25.14, 54.96)],
        "speed_trend": [10.1, 10.3, 10.8, 11.2, 11.5, 11.4, 11.3],
        "risk_trend": [69, 72, 76, 79, 81, 84, 82],
        "density_trend": [74, 77, 79, 81, 82, 83, 84],
    },
    {
        "id": "v-005",
        "name": "Blue Frontier",
        "mmsi": "374280119",
        "type": "Fishing",
        "speed": 8.4,
        "heading": 201,
        "risk_score": 61,
        "updated_at": "1 min ago",
        "position": (18.84, 72.74),
        "trail": [(19.18, 72.28), (19.04, 72.41), (18.96, 72.54), (18.9, 72.65), (18.84, 72.74)],
        "speed_trend": [7.8, 8.1, 8.3, 8.5, 8.6, 8.5, 8.4],
        "risk_trend": [48, 53, 55, 58, 59, 63, 61],
        "density_trend": [43, 44, 46, 49, 52, 50, 48],
    },
    {
        "id": "v-006",
        "name": "Polar Crest",
        "mmsi": "271509442",
        "type": "Cargo",
        "speed": 16.9,
        "heading": 22,
        "risk_score": 35,
        "updated_at": "28 sec ago",
        "position": (37.84, 23.54),
        "trail": [(37.46, 23.08), (37.58, 23.2), (37.66, 23.3), (37.75, 23.42), (37.84, 23.54)],
        "speed_trend": [14.8, 15.3, 15.9, 16.2, 16.7, 17.1, 16.9],
        "risk_trend": [25, 28, 30, 31, 34, 36, 35],
        "density_trend": [51, 54, 56, 58, 60, 59, 57],
    },
    {
        "id": "v-007",
        "name": "Coral Sentinel",
        "mmsi": "533716028",
        "type": "Tanker",
        "speed": 12.4,
        "heading": 296,
        "risk_score": 74,
        "updated_at": "54 sec ago",
        "position": (1.08, 103.94),
        "trail": [(0.74, 104.26), (0.82, 104.18), (0.92, 104.1), (1.01, 104.02), (1.08, 103.94)],
        "speed_trend": [11.6, 11.8, 12.1, 12.5, 12.7, 12.6, 12.4],
        "risk_trend": [63, 66, 69, 72, 75, 77, 74],
        "density_trend": [66, 69, 72, 74, 76, 78, 79],
    },
    {
        "id": "v-008",
        "name": "Sea Lantern",
        "mmsi": "256834117",
        "type": "Fishing",
        "speed": 9.8,
        "heading": 172,
        "risk_score": 46,
        "updated_at": "2 min ago",
        "position": (59.76, 10.41),
        "trail": [(60.16, 9.96), (60.05, 10.08), (59.93, 10.18), (59.84, 10.28), (59.76, 10.41)],
        "speed_trend": [8.5, 8.9, 9.2, 9.5, 9.9, 10.1, 9.8],
        "risk_trend": [38, 41, 42, 44, 45, 48, 46],
        "density_trend": [31, 33, 34, 37, 39, 38, 36],
    },
    {
        "id": "v-009",
        "name": "Aquila Drift",
        "mmsi": "636028144",
        "type": "Cargo",
        "speed": 15.2,
        "heading": 248,
        "risk_score": 88,
        "updated_at": "11 sec ago",
        "position": (12.5, 45.08),
        "trail": [(12.88, 45.92), (12.76, 45.66), (12.64, 45.42), (12.56, 45.24), (12.5, 45.08)],
        "speed_trend": [13.7, 14.1, 14.3, 14.7, 15.1, 15.4, 15.2],
        "risk_trend": [76, 79, 82, 84, 87, 89, 88],
        "density_trend": [70, 71, 74, 76, 79, 80, 82],
    },
    {
        "id": "v-010",
        "name": "Ocean Relay",
        "mmsi": "205078993",
        "type": "Tanker",
        "speed": 13.1,
        "heading": 104,
        "risk_score": 57,
        "updated_at": "35 sec ago",
        "position": (31.12, 32.24),
        "trail": [(31.62, 31.68), (31.5, 31.82), (31.38, 31.96), (31.24, 32.11), (31.12, 32.24)],
        "speed_trend": [12.2, 12.5, 12.8, 13.2, 13.4, 13.3, 13.1],
        "risk_trend": [49, 51, 52, 55, 58, 59, 57],
        "density_trend": [57, 59, 62, 64, 63, 61, 60],
    },
]

DEFAULT_TRACKED_MMSI = [vessel["mmsi"] for vessel in MOCK_VESSELS]
MOCK_VESSEL_LOOKUP = {vessel["mmsi"]: vessel for vessel in MOCK_VESSELS}


def _normalize_vessel_type(value: str | None) -> str:
    normalized_value = (value or "").lower()
    if "tanker" in normalized_value:
        return "Tanker"
    if "fish" in normalized_value:
        return "Fishing"
    return "Cargo"


def _derive_risk_score(speed: float, vessel_type: str) -> int:
    base_score = 18 + min(speed * 2.2, 34)
    if vessel_type == "Tanker":
        base_score += 22
    elif vessel_type == "Fishing":
        base_score += 9
    return max(0, min(100, round(base_score)))


def _parse_speed_knots(value: object) -> float:
    if value in (None, ""):
        return 0.0

    speed = float(value)

    # Some area-based AIS feeds encode speed in tenths of a knot.
    if speed > 70:
        speed = speed / 10

    return round(max(0.0, speed), 1)


def _build_synthetic_trail(lat: float, lon: float, heading: int) -> list[tuple[float, float]]:
    trail: list[tuple[float, float]] = []
    heading_radians = radians((heading + 180) % 360)

    for step in range(5, 0, -1):
        scale = step * 0.06
        back_lat = lat + sin(heading_radians) * scale
        back_lon = lon + cos(heading_radians) * scale
        trail.append((round(back_lat, 4), round(back_lon, 4)))

    return trail


def _advance_mock_vessel(vessel: dict, seed: Random) -> None:
    trail = vessel["trail"]
    previous_lat, previous_lon = trail[-2]
    current_lat, current_lon = trail[-1]
    delta_lat = current_lat - previous_lat
    delta_lon = current_lon - previous_lon

    # Keep the mock feed visibly alive without creating large jumps.
    if abs(delta_lat) < 0.003 and abs(delta_lon) < 0.003:
        delta_lat = sin(radians(vessel["heading"])) * 0.018
        delta_lon = cos(radians(vessel["heading"])) * 0.018

    next_lat = round(current_lat + delta_lat + seed.uniform(-0.003, 0.003), 4)
    next_lon = round(current_lon + delta_lon + seed.uniform(-0.003, 0.003), 4)

    vessel["position"] = (next_lat, next_lon)
    vessel["trail"] = [*trail[1:], (next_lat, next_lon)]
    vessel["speed"] = round(max(4, vessel["speed"] + seed.uniform(-0.5, 0.5)), 1)
    vessel["heading"] = int((vessel["heading"] + seed.uniform(-10, 10)) % 360)


def _build_mock_response_payload() -> list[dict]:
    seed = Random()
    vessels = deepcopy(MOCK_VESSELS)

    for vessel in vessels:
        _advance_mock_vessel(vessel, seed)

    return vessels


class VesselProviderService:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def get_nearby_vessels(self, query: VesselQuery) -> VesselsResponse:
        records, source = self._load_records(query)
        filtered_records = self._filter_records(records, query)
        return VesselsResponse(
            center=(query.lat, query.lon),
            radius_km=query.radius_km,
            count=len(filtered_records),
            source=source,
            vessels=filtered_records,
        )

    def _load_records(self, query: VesselQuery) -> tuple[list[VesselRecord], str]:
        if (
            self._settings.vessel_provider == "vesselfinder"
            and self._settings.vesselfinder_api_key
        ):
            try:
                return self._fetch_vesselfinder_records(), "vesselfinder"
            except Exception:
                logger.exception("Falling back to mock vessel data after VesselFinder failure")

        return self._build_mock_records(), "mock"

    def _fetch_vesselfinder_records(self) -> list[VesselRecord]:
        tracked_mmsi = self._settings.vesselfinder_mmsi_list or DEFAULT_TRACKED_MMSI
        params = {
            "userkey": self._settings.vesselfinder_api_key,
            "mmsi": ",".join(tracked_mmsi),
            "format": "json",
            "sat": "1",
            "ait": "1",
        }
        url = f"https://api.vesselfinder.com/vessels?{urlencode(params)}"
        request = Request(
            url,
            headers={
                "Accept": "application/json",
                "User-Agent": "BioTwinX/1.0",
            },
        )

        try:
            with urlopen(request, timeout=self._settings.vessel_provider_timeout_seconds) as response:
                payload = json.loads(response.read().decode("utf-8"))
        except HTTPError as exc:
            raise RuntimeError(f"VesselFinder request failed with {exc.code}") from exc
        except URLError as exc:
            raise RuntimeError("VesselFinder request failed") from exc

        entries = payload.get("AIS", []) if isinstance(payload, dict) else []
        if not isinstance(entries, list):
            raise RuntimeError("Unexpected VesselFinder payload")

        records: list[VesselRecord] = []
        for index, entry in enumerate(entries):
            lat = float(entry.get("LAT"))
            lon = float(entry.get("LON"))
            speed = round(float(entry.get("SPEED") or 0), 1)
            heading = int(round(float(entry.get("HEADING") or entry.get("COURSE") or 0))) % 360
            mmsi = str(entry.get("MMSI") or "")
            vessel_seed = MOCK_VESSEL_LOOKUP.get(mmsi)
            vessel_type = (
                vessel_seed["type"]
                if vessel_seed
                else _normalize_vessel_type(entry.get("TYPE_SUMMARY") or entry.get("TYPE_NAME"))
            )
            risk_score = _derive_risk_score(speed, vessel_type)
            trail = _build_synthetic_trail(lat, lon, heading)

            records.append(
                VesselRecord(
                    id=f"vf-{mmsi or index}",
                    name=entry.get("NAME") or f"Tracked Vessel {index + 1}",
                    mmsi=mmsi,
                    type=vessel_type,
                    speed=speed,
                    heading=heading,
                    risk_score=risk_score,
                    updated_at="Live API",
                    position=(round(lat, 4), round(lon, 4)),
                    trail=trail,
                    speed_trend=[
                        max(0, round(speed - 1.4, 1)),
                        max(0, round(speed - 0.9, 1)),
                        max(0, round(speed - 0.5, 1)),
                        max(0, round(speed - 0.2, 1)),
                        speed,
                    ],
                    risk_trend=[
                        max(0, risk_score - 7),
                        max(0, risk_score - 5),
                        max(0, risk_score - 3),
                        max(0, risk_score - 1),
                        risk_score,
                    ],
                    density_trend=[52, 55, 58, 60, 63],
                    source="vesselfinder",
                )
            )

        return records

    def _build_mock_records(self) -> list[VesselRecord]:
        return [
            VesselRecord(**payload, source="mock")
            for payload in _build_mock_response_payload()
        ]

    def _filter_records(self, records: list[VesselRecord], query: VesselQuery) -> list[VesselRecord]:
        filtered: list[VesselRecord] = []

        for record in records:
            distance_km = calculate_distance_km(
                query.lat,
                query.lon,
                record.position[0],
                record.position[1],
            )
            if distance_km > query.radius_km:
                continue
            if query.vessel_type != "all" and record.type != query.vessel_type:
                continue
            if query.risk_filter == "green" and record.risk_score >= 40:
                continue
            if query.risk_filter == "yellow" and not (40 <= record.risk_score < 70):
                continue
            if query.risk_filter == "red" and record.risk_score < 70:
                continue

            filtered.append(record)

        return filtered


@lru_cache
def get_vessel_provider_service() -> VesselProviderService:
    return VesselProviderService(get_settings())
