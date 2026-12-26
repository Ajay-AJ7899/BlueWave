from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


DirectionType = Literal[
    "north",
    "south",
    "east",
    "west",
    "towards_protected_area",
]
CurrentDirectionType = Literal["north", "south", "east", "west"]


def _clamp_percentage(value: float) -> float:
    return max(0.0, min(100.0, value))


def _validate_coordinate_pair(coordinates: list[float], *, field_name: str) -> None:
    if len(coordinates) != 2:
        raise ValueError(f"{field_name} must contain exactly two values: [latitude, longitude].")

    latitude, longitude = coordinates
    if not -90 <= latitude <= 90:
        raise ValueError(f"{field_name} latitude must be between -90 and 90.")
    if not -180 <= longitude <= 180:
        raise ValueError(f"{field_name} longitude must be between -180 and 180.")


class SimulationRequest(BaseModel):
    """
    Example request body:
    {
      "waste_location": [12.97, 77.59],
      "ship_density": 75,
      "current_direction": "east",
      "wind_speed": 30,
      "biodiversity_risk": 80
    }
    """

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "waste_location": [12.97, 77.59],
                "ship_density": 75,
                "current_direction": "east",
                "wind_speed": 30,
                "biodiversity_risk": 80,
            }
        }
    )

    waste_location: list[float] = Field(
        ...,
        description="Latitude and longitude for detected waste.",
        min_length=2,
        max_length=2,
    )
    ship_density: float = Field(..., description="Ship density on a 0-100 scale.")
    current_direction: DirectionType = Field(
        ...,
        description="Ocean current direction or a protected-area drift flag.",
    )
    wind_speed: float = Field(..., description="Wind speed in km/h.")
    biodiversity_risk: float = Field(..., description="Biodiversity sensitivity on a 0-100 scale.")

    @field_validator("ship_density", "wind_speed", "biodiversity_risk", mode="before")
    @classmethod
    def clamp_numeric_fields(cls, value: float) -> float:
        return _clamp_percentage(float(value))

    @field_validator("current_direction", mode="before")
    @classmethod
    def normalize_direction(cls, value: str) -> str:
        return str(value).strip().lower()

    @model_validator(mode="after")
    def validate_coordinates(self) -> "SimulationRequest":
        _validate_coordinate_pair(self.waste_location, field_name="waste_location")
        return self

    @property
    def latitude(self) -> float:
        return self.waste_location[0]

    @property
    def longitude(self) -> float:
        return self.waste_location[1]


class ScenarioResult(BaseModel):
    title: str
    time_required: str
    cost: str
    impact_score: float = Field(..., ge=0, le=100)
    time_efficiency: float = Field(..., ge=0, le=100)
    cost_efficiency: float = Field(..., ge=0, le=100)
    final_score: float = Field(..., ge=0, le=100)
    ranking: int = Field(..., ge=1)


class SimulationResponse(BaseModel):
    risk_score: float = Field(..., ge=0, le=100)
    scenarios: list[ScenarioResult]
    best_action: str
    explanation: str
    alert_triggered: bool = False
    alert_id: str | None = None


class PollutionZone(BaseModel):
    center: list[float] = Field(
        ...,
        description="Latitude and longitude of the pollution zone center.",
        min_length=2,
        max_length=2,
    )
    radius_km: float = Field(..., gt=0, description="Pollution zone radius in kilometers.")

    @model_validator(mode="after")
    def validate_center(self) -> "PollutionZone":
        _validate_coordinate_pair(self.center, field_name="pollution_zone.center")
        return self

    @property
    def latitude(self) -> float:
        return self.center[0]

    @property
    def longitude(self) -> float:
        return self.center[1]


class ShipRedirectRequest(BaseModel):
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "ship_coordinates": [12.97, 77.59],
                "pollution_zone": {
                    "center": [12.95, 77.60],
                    "radius_km": 5,
                },
                "current_direction": "north",
            }
        }
    )

    ship_coordinates: list[float] = Field(
        ...,
        description="Current ship latitude and longitude.",
        min_length=2,
        max_length=2,
    )
    pollution_zone: PollutionZone
    current_direction: CurrentDirectionType
    planned_route: list[list[float]] | None = Field(
        default=None,
        description="Projected or recent route points for route comparison.",
    )
    wind_speed: float | None = Field(default=None, ge=0, description="Wind speed in km/h.")
    wind_direction: float | None = Field(
        default=None,
        ge=0,
        lt=360,
        description="Wind direction in degrees.",
    )

    @field_validator("current_direction", mode="before")
    @classmethod
    def normalize_current_direction(cls, value: str) -> str:
        return str(value).strip().lower()

    @model_validator(mode="after")
    def validate_ship_coordinates(self) -> "ShipRedirectRequest":
        _validate_coordinate_pair(self.ship_coordinates, field_name="ship_coordinates")
        if self.planned_route:
            for point in self.planned_route:
                _validate_coordinate_pair(point, field_name="planned_route point")
        return self

    @property
    def ship_latitude(self) -> float:
        return self.ship_coordinates[0]

    @property
    def ship_longitude(self) -> float:
        return self.ship_coordinates[1]


class ShipRedirectResponse(BaseModel):
    risk_detected: bool
    original_route: list[float] | None = None
    suggested_route: list[float] | None = None
    distance_shift_km: float | None = Field(default=None, ge=0)
    severity_level: Literal["Low", "Medium", "High"] | None = None
    path_points: list[list[float]] | None = None
    original_path_points: list[list[float]] | None = None
    recommended_path_points: list[list[float]] | None = None
    route_intersects_pollution: bool = False
    current_push_risk: bool = False
    recommendation_label: str | None = None
    message: str
