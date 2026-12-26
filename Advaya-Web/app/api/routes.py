import logging

from fastapi import APIRouter, Depends, HTTPException, status

from app.models.alert import AlertActionResponse, AlertCreatePayload, AlertRecord
from app.models.ocean import OceanConditionsResponse
from app.models.simulation import (
    ShipRedirectRequest,
    ShipRedirectResponse,
    SimulationRequest,
    SimulationResponse,
)
from app.models.vessel import VesselQuery, VesselsResponse
from app.services.alert_engine import ALERT_MESSAGE, AlertEngine, AlertNotFoundError, get_alert_engine
from app.services.route_engine import RouteEngine, get_route_engine
from app.services.ocean_conditions import (
    OceanConditionsService,
    get_ocean_conditions_service,
)
from app.services.simulation_engine import SimulationEngine, get_simulation_engine
from app.services.vessel_provider import (
    VesselProviderService,
    get_vessel_provider_service,
)


logger = logging.getLogger(__name__)
router = APIRouter(tags=["simulation"])


@router.get("/health", summary="Health check")
async def health_check() -> dict[str, str]:
    return {"status": "ok"}


@router.post(
    "/simulate",
    response_model=SimulationResponse,
    status_code=status.HTTP_200_OK,
    summary="Run a marine pollution simulation",
)
async def simulate_pollution_response(
    payload: SimulationRequest,
    simulation_engine: SimulationEngine = Depends(get_simulation_engine),
    alert_engine: AlertEngine = Depends(get_alert_engine),
) -> SimulationResponse:
    """
    Evaluate marine pollution response scenarios and return the strongest action.

    Example request:
    {
      "waste_location": [12.97, 77.59],
      "ship_density": 75,
      "current_direction": "east",
      "wind_speed": 30,
      "biodiversity_risk": 80
    }
    """

    try:
        simulation_result = simulation_engine.run_simulation(payload)
        alert = alert_engine.create_alert(
            AlertCreatePayload(
                risk_score=simulation_result.risk_score,
                location=payload.waste_location,
                message=ALERT_MESSAGE,
            )
        )

        return simulation_result.model_copy(
            update={
                "alert_triggered": alert is not None,
                "alert_id": alert.id if alert else None,
            }
        )
    except Exception as exc:  # pragma: no cover - defensive error handling
        logger.exception("Simulation request failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Simulation could not be completed.",
        ) from exc


@router.post(
    "/redirect-ship",
    response_model=ShipRedirectResponse,
    status_code=status.HTTP_200_OK,
    summary="Suggest a safer ship route around a pollution zone",
)
async def redirect_ship_route(
    payload: ShipRedirectRequest,
    route_engine: RouteEngine = Depends(get_route_engine),
) -> ShipRedirectResponse:
    """
    Detect whether a ship is at risk of entering a pollution zone and suggest a safer waypoint.

    Example request:
    {
      "ship_coordinates": [12.97, 77.59],
      "pollution_zone": {
        "center": [12.95, 77.60],
        "radius_km": 5
      },
      "current_direction": "north"
    }
    """

    try:
        return route_engine.suggest_redirection(payload)
    except Exception as exc:  # pragma: no cover - defensive error handling
        logger.exception("Ship redirection request failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Ship redirection could not be completed.",
        ) from exc


@router.get(
    "/alerts",
    response_model=list[AlertRecord],
    status_code=status.HTTP_200_OK,
    summary="List all simulation alerts",
)
async def list_alerts(alert_engine: AlertEngine = Depends(get_alert_engine)) -> list[AlertRecord]:
    return alert_engine.list_alerts()


@router.get(
    "/vessels",
    response_model=VesselsResponse,
    status_code=status.HTTP_200_OK,
    summary="List nearby vessels using the configured provider",
)
async def list_nearby_vessels(
    lat: float,
    lon: float,
    radius_km: float = 50,
    vessel_type: str = "all",
    risk_filter: str = "all",
    vessel_provider: VesselProviderService = Depends(get_vessel_provider_service),
) -> VesselsResponse:
    try:
        return vessel_provider.get_nearby_vessels(
            VesselQuery(
                lat=lat,
                lon=lon,
                radius_km=radius_km,
                vessel_type=vessel_type,
                risk_filter=risk_filter,
            )
        )
    except Exception as exc:  # pragma: no cover - defensive error handling
        logger.exception("Nearby vessel lookup failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Nearby vessel data could not be loaded.",
        ) from exc


@router.get(
    "/ocean-conditions",
    response_model=OceanConditionsResponse,
    status_code=status.HTTP_200_OK,
    summary="Fetch wind and current overlay data for the map",
)
async def get_ocean_conditions(
    lat: float,
    lon: float,
    radius_km: float = 50,
    ocean_service: OceanConditionsService = Depends(get_ocean_conditions_service),
) -> OceanConditionsResponse:
    try:
        return ocean_service.get_conditions(lat=lat, lon=lon, radius_km=radius_km)
    except Exception as exc:  # pragma: no cover - defensive error handling
        logger.exception("Ocean conditions lookup failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Ocean conditions could not be loaded.",
        ) from exc


@router.post(
    "/alerts/approve/{alert_id}",
    response_model=AlertActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Approve an alert and send a notification",
)
async def approve_alert(
    alert_id: str,
    alert_engine: AlertEngine = Depends(get_alert_engine),
) -> AlertActionResponse:
    try:
        return alert_engine.approve_alert(alert_id)
    except AlertNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except Exception as exc:  # pragma: no cover - defensive error handling
        logger.exception("Alert approval failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Alert approval could not be completed.",
        ) from exc


@router.post(
    "/alerts/reject/{alert_id}",
    response_model=AlertActionResponse,
    status_code=status.HTTP_200_OK,
    summary="Reject an alert",
)
async def reject_alert(
    alert_id: str,
    alert_engine: AlertEngine = Depends(get_alert_engine),
) -> AlertActionResponse:
    try:
        return alert_engine.reject_alert(alert_id)
    except AlertNotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
    except Exception as exc:  # pragma: no cover - defensive error handling
        logger.exception("Alert rejection failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Alert rejection could not be completed.",
        ) from exc
