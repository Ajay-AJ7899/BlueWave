from datetime import datetime, timezone
import logging
from threading import Lock
from uuid import uuid4

from app.models.alert import AlertActionResponse, AlertCreatePayload, AlertRecord, NotificationRecord


logger = logging.getLogger(__name__)

RISK_THRESHOLD = 70.0
ALERT_MESSAGE = "High pollution risk detected. Action required immediately."


class AlertNotFoundError(Exception):
    """Raised when an alert ID does not exist in the in-memory store."""


class AlertEngine:
    """Manage simulation alerts and approval workflow using an in-memory store."""

    def __init__(self) -> None:
        self._alerts: list[AlertRecord] = []
        self._lock = Lock()

    def create_alert(self, payload: AlertCreatePayload) -> AlertRecord | None:
        """Create a pending alert when the risk score crosses the configured threshold."""
        if payload.risk_score <= RISK_THRESHOLD:
            logger.info("Risk score %.2f did not cross alert threshold %.2f", payload.risk_score, RISK_THRESHOLD)
            return None

        alert = AlertRecord(
            id=str(uuid4()),
            risk_score=round(payload.risk_score, 2),
            location=payload.location,
            message=payload.message,
            timestamp=datetime.now(timezone.utc).isoformat(),
            status="pending",
        )

        with self._lock:
            self._alerts.insert(0, alert)

        logger.warning("Created pending alert id=%s risk_score=%.2f", alert.id, alert.risk_score)
        return alert

    def list_alerts(self) -> list[AlertRecord]:
        """Return all known alerts with newest alerts first."""
        with self._lock:
            return [alert.model_copy() for alert in self._alerts]

    def approve_alert(self, alert_id: str) -> AlertActionResponse:
        """Approve an alert and trigger a mock notification."""
        alert = self._update_alert_status(alert_id, "approved")
        notification = self.send_notification(alert)
        logger.info("Approved alert id=%s", alert_id)
        return AlertActionResponse(alert=alert, notification=notification)

    def reject_alert(self, alert_id: str) -> AlertActionResponse:
        """Reject an alert without sending notifications."""
        alert = self._update_alert_status(alert_id, "rejected")
        logger.info("Rejected alert id=%s", alert_id)
        return AlertActionResponse(alert=alert, notification=None)

    def _update_alert_status(self, alert_id: str, status: str) -> AlertRecord:
        with self._lock:
            for index, alert in enumerate(self._alerts):
                if alert.id == alert_id:
                    updated_alert = alert.model_copy(update={"status": status})
                    self._alerts[index] = updated_alert
                    return updated_alert

        raise AlertNotFoundError(f"Alert '{alert_id}' was not found.")

    def send_notification(self, alert: AlertRecord) -> NotificationRecord:
        """Simulate sending a notification to emergency recipients."""
        notification_time = datetime.now(timezone.utc).isoformat()
        latitude, longitude = alert.location
        message = (
            f"High pollution risk detected at ({latitude:.2f}, {longitude:.2f}) "
            f"at {alert.timestamp}. Immediate action required. Risk score: {alert.risk_score:.2f}."
        )

        print(f"ALERT: {message}")
        logger.warning("Notification sent for alert id=%s message=%s", alert.id, message)

        return NotificationRecord(
            status="sent",
            recipients=["user1", "user2"],
            message=message,
            time=notification_time,
        )


_alert_engine = AlertEngine()


def get_alert_engine() -> AlertEngine:
    """Return a shared alert engine instance for FastAPI dependency injection."""
    return _alert_engine
