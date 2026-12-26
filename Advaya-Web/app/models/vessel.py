"""Pydantic models for vessel data queries and responses."""

from typing import Literal

from pydantic import BaseModel, Field, field_validator


RiskFilter = Literal["all", "green", "yellow", "red"]
VesselTypeFilter = Literal["all", "Cargo", "Tanker", "Fishing"]


class VesselQuery(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lon: float = Field(..., ge=-180, le=180)
    radius_km: float = Field(default=50, ge=1, le=500)
    vessel_type: VesselTypeFilter = "all"
    risk_filter: RiskFilter = "all"


class VesselRecord(BaseModel):
    id: str
    name: str
    mmsi: str
    type: str
    speed: float
    heading: int
    risk_score: int = Field(ge=0, le=100)
    updated_at: str
    position: tuple[float, float]
    trail: list[tuple[float, float]]
    speed_trend: list[float]
    risk_trend: list[float]
    density_trend: list[float]
    source: str = "mock"

    @field_validator("trail")
    @classmethod
    def validate_trail(cls, value: list[tuple[float, float]]) -> list[tuple[float, float]]:
        return value[-10:]


class VesselsResponse(BaseModel):
    center: tuple[float, float]
    radius_km: float
    count: int
    source: str
    vessels: list[VesselRecord]
