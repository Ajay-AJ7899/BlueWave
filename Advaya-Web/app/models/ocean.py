"""Pydantic models for ocean overlay data."""

from pydantic import BaseModel, Field


class OceanVector(BaseModel):
    id: str
    position: tuple[float, float]
    speed: float = Field(ge=0)
    direction: float = Field(ge=0, lt=360)


class OceanFlowLine(BaseModel):
    id: str
    positions: list[tuple[float, float]]
    speed: float = Field(ge=0)
    direction: float = Field(ge=0, lt=360)


class OceanConditionsResponse(BaseModel):
    center: tuple[float, float]
    radius_km: float = Field(ge=1, le=500)
    updated_at: str
    wind_source: str
    current_source: str
    wind_speed: float = Field(ge=0)
    wind_direction: float = Field(ge=0, lt=360)
    wind_vectors: list[OceanVector]
    current_vectors: list[OceanFlowLine]
