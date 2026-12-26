from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


AlertStatus = Literal["pending", "approved", "rejected"]


def _validate_location(location: list[float]) -> None:
    if len(location) != 2:
        raise ValueError("location must contain exactly two values: [latitude, longitude].")

    latitude, longitude = location
    if not -90 <= latitude <= 90:
        raise ValueError("location latitude must be between -90 and 90.")
    if not -180 <= longitude <= 180:
        raise ValueError("location longitude must be between -180 and 180.")


class AlertRecord(BaseModel):
    id: str
    risk_score: float = Field(..., ge=0, le=100)
    location: list[float] = Field(..., min_length=2, max_length=2)
    message: str
    timestamp: str
    status: AlertStatus

    @model_validator(mode="after")
    def validate_location(self) -> "AlertRecord":
        _validate_location(self.location)
        return self


class NotificationRecord(BaseModel):
    status: str
    recipients: list[str]
    message: str
    time: str


class AlertActionResponse(BaseModel):
    alert: AlertRecord
    notification: NotificationRecord | None = None


class AlertCreatePayload(BaseModel):
    model_config = ConfigDict(extra="forbid")

    risk_score: float = Field(..., ge=0, le=100)
    location: list[float] = Field(..., min_length=2, max_length=2)
    message: str

    @model_validator(mode="after")
    def validate_location(self) -> "AlertCreatePayload":
        _validate_location(self.location)
        return self
