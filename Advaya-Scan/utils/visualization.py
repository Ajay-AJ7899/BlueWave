from __future__ import annotations

import cv2

from utils.preprocessing import Detection, counts_by_label


OIL_COLOR = (0, 0, 255)
TRASH_COLOR = (0, 180, 0)
PANEL_COLOR = (18, 30, 42)
PANEL_TEXT = (240, 244, 247)
HINT_TEXT = (189, 213, 226)
WARNING_COLOR = (10, 10, 210)
ALERT_COLOR = (0, 140, 255)


def box_color(detection: Detection) -> tuple[int, int, int]:
    return OIL_COLOR if detection.category == "oil" else TRASH_COLOR


def draw_detection(frame, detection: Detection) -> None:
    x1, y1, x2, y2 = detection.bbox
    color = box_color(detection)
    label_text = f"{detection.label} {detection.confidence:.2f}"
    cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)

    (text_width, text_height), _ = cv2.getTextSize(label_text, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 1)
    text_top = max(24, y1)
    cv2.rectangle(
        frame,
        (x1, text_top - text_height - 10),
        (x1 + text_width + 12, text_top),
        color,
        -1,
    )
    cv2.putText(
        frame,
        label_text,
        (x1 + 6, text_top - 7),
        cv2.FONT_HERSHEY_SIMPLEX,
        0.55,
        (255, 255, 255),
        1,
        cv2.LINE_AA,
    )


def draw_status_panel(
    frame,
    fps: float,
    device_label: str,
    oil_enabled: bool,
    trash_enabled: bool,
    oil_error: str | None,
    trash_error: str | None,
    detections: list[Detection],
) -> None:
    counts = counts_by_label(detections)
    lines = [
        "Unified Marine Detection",
        f"FPS: {fps:.1f}",
        f"Device: {device_label}",
        f"Oil model: {'ON' if oil_enabled else 'OFF'}",
        f"Trash model: {'ON' if trash_enabled else 'OFF'}",
        f"Oil Spill: {counts.get('Oil Spill', 0)}",
        f"Plastic Waste: {counts.get('Plastic Waste', 0)}",
        f"Trash: {counts.get('Trash', 0)}",
        f"Ocean Waste: {counts.get('Ocean Waste', 0)}",
    ]

    panel_height = 322
    panel_width = 280
    overlay = frame.copy()
    cv2.rectangle(overlay, (12, 12), (12 + panel_width, 12 + panel_height), PANEL_COLOR, -1)
    cv2.addWeighted(overlay, 0.72, frame, 0.28, 0, frame)

    y = 42
    for index, line in enumerate(lines):
        font_scale = 0.78 if index == 0 else 0.56
        thickness = 2 if index == 0 else 1
        cv2.putText(
            frame,
            line,
            (26, y),
            cv2.FONT_HERSHEY_SIMPLEX,
            font_scale,
            PANEL_TEXT,
            thickness,
            cv2.LINE_AA,
        )
        y += 28

    hint = "Keys: q quit | 1 oil | 2 trash | s screenshot"
    cv2.putText(frame, hint, (26, 268), cv2.FONT_HERSHEY_SIMPLEX, 0.48, HINT_TEXT, 1, cv2.LINE_AA)

    if oil_error:
        cv2.putText(frame, "Oil fallback active", (26, 292), cv2.FONT_HERSHEY_SIMPLEX, 0.48, ALERT_COLOR, 1, cv2.LINE_AA)
    if trash_error:
        cv2.putText(frame, "Trash fallback active", (26, 314), cv2.FONT_HERSHEY_SIMPLEX, 0.48, ALERT_COLOR, 1, cv2.LINE_AA)


def draw_alerts(frame, detections: list[Detection], cleanup_threshold: int) -> None:
    oil_count = sum(1 for detection in detections if detection.label == "Oil Spill")
    trash_like_count = sum(
        1 for detection in detections if detection.label in {"Plastic Waste", "Trash", "Ocean Waste"}
    )

    if oil_count > 0:
        cv2.rectangle(frame, (0, 0), (frame.shape[1], 36), WARNING_COLOR, -1)
        cv2.putText(
            frame,
            "Warning: Oil spill detected",
            (14, 24),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.68,
            (255, 255, 255),
            2,
            cv2.LINE_AA,
        )

    if trash_like_count >= cleanup_threshold:
        bottom_y = frame.shape[0] - 16
        cv2.putText(
            frame,
            "Cleanup alert: High trash density detected",
            (14, bottom_y),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.66,
            ALERT_COLOR,
            2,
            cv2.LINE_AA,
        )


def render_frame(
    frame,
    detections: list[Detection],
    fps: float,
    device_label: str,
    oil_enabled: bool,
    trash_enabled: bool,
    oil_error: str | None,
    trash_error: str | None,
    cleanup_threshold: int,
):
    annotated = frame.copy()
    for detection in detections:
        draw_detection(annotated, detection)
    draw_alerts(annotated, detections, cleanup_threshold)
    draw_status_panel(
        annotated,
        fps=fps,
        device_label=device_label,
        oil_enabled=oil_enabled,
        trash_enabled=trash_enabled,
        oil_error=oil_error,
        trash_error=trash_error,
        detections=detections,
    )
    return annotated
