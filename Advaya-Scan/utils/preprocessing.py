from __future__ import annotations

from dataclasses import asdict, dataclass
from datetime import datetime
from pathlib import Path
from typing import Any

import cv2

try:
    import torch
except ImportError:  # pragma: no cover
    torch = None


DEFAULT_MODEL_CANDIDATES = {
    "oil": [
        Path("models/oil_spill.pt"),
        Path("Oil spill/OpenCV/runs/detect/runs/train/vision_sense_oil_spill/weights/best.pt"),
        Path("Oil spill/OpenCV/yolov8n.pt"),
    ],
    "trash": [
        Path("models/trash.pt"),
        Path("Ocean trash/runs/detect/runs/train/visionsense/weights/best.pt"),
        Path("Ocean trash/yolov8n.pt"),
    ],
}

IGNORED_TRASH_CLASSES = {
    "boat",
    "bird",
    "fish",
    "person",
    "seal",
    "turtle",
    "whale",
    "dolphin",
    "animal",
}


@dataclass
class Detection:
    source_model: str
    raw_label: str
    label: str
    category: str
    confidence: float
    bbox: tuple[int, int, int, int]

    def to_dict(self) -> dict[str, Any]:
        payload = asdict(self)
        payload["bbox"] = list(self.bbox)
        return payload


def ensure_dir(path: str | Path) -> Path:
    path = Path(path)
    path.mkdir(parents=True, exist_ok=True)
    return path


def resolve_model_path(explicit_path: str | None, model_key: str) -> Path:
    candidates = [Path(explicit_path)] if explicit_path else []
    candidates.extend(DEFAULT_MODEL_CANDIDATES[model_key])
    for candidate in candidates:
        if candidate.exists():
            return candidate.resolve()
    searched = ", ".join(str(path) for path in candidates)
    raise FileNotFoundError(f"No {model_key} model weights found. Checked: {searched}")


def pick_device(requested_device: str | None = None) -> str | int:
    if requested_device:
        normalized = requested_device.strip().lower()
        if normalized in {"cuda", "gpu"}:
            if torch is not None and torch.cuda.is_available():
                return 0
            return "cpu"
        if normalized.isdigit():
            if torch is not None and torch.cuda.is_available():
                return int(normalized)
            return "cpu"
        return requested_device
    if torch is not None and torch.cuda.is_available():
        return 0
    return "cpu"


def use_half_precision(device: str | int) -> bool:
    return torch is not None and device != "cpu" and torch.cuda.is_available()


def normalize_label(raw_label: str, source_model: str) -> tuple[str, str] | None:
    # Map model-specific class names into one shared vocabulary for the overlay.
    normalized = raw_label.strip().lower().replace("-", " ").replace("_", " ")
    normalized = " ".join(normalized.split())

    if source_model == "oil":
        if "oil" in normalized:
            return "Oil Spill", "oil"
        return None

    if normalized in IGNORED_TRASH_CLASSES:
        return None
    if any(token in normalized for token in ("plastic", "bag", "bottle")):
        return "Plastic Waste", "trash"
    if any(token in normalized for token in ("trash", "garbage", "debris")):
        return "Trash", "trash"
    if any(token in normalized for token in ("waste", "can", "wrapper", "net")):
        return "Ocean Waste", "trash"
    return None


def parse_result(result: Any, source_model: str) -> list[Detection]:
    if result is None or getattr(result, "boxes", None) is None or len(result.boxes) == 0:
        return []

    names = result.names if isinstance(result.names, dict) else {}
    if isinstance(result.names, list):
        names = {index: name for index, name in enumerate(result.names)}

    boxes = result.boxes.xyxy.cpu().tolist()
    confidences = result.boxes.conf.cpu().tolist()
    class_ids = result.boxes.cls.cpu().tolist()

    detections: list[Detection] = []
    for box, confidence, class_id in zip(boxes, confidences, class_ids, strict=False):
        raw_label = str(names.get(int(class_id), class_id))
        normalized = normalize_label(raw_label, source_model)
        if normalized is None:
            continue
        x1, y1, x2, y2 = [int(round(value)) for value in box]
        label, category = normalized
        detections.append(
            Detection(
                source_model=source_model,
                raw_label=raw_label,
                label=label,
                category=category,
                confidence=float(confidence),
                bbox=(x1, y1, x2, y2),
            )
        )
    return detections


def resize_frame(frame, max_width: int) -> Any:
    height, width = frame.shape[:2]
    if max_width <= 0 or width <= max_width:
        return frame
    scale = max_width / float(width)
    resized = cv2.resize(frame, (max_width, int(height * scale)), interpolation=cv2.INTER_AREA)
    return resized


def bbox_iou(first: tuple[int, int, int, int], second: tuple[int, int, int, int]) -> float:
    ax1, ay1, ax2, ay2 = first
    bx1, by1, bx2, by2 = second

    inter_x1 = max(ax1, bx1)
    inter_y1 = max(ay1, by1)
    inter_x2 = min(ax2, bx2)
    inter_y2 = min(ay2, by2)
    inter_w = max(0, inter_x2 - inter_x1)
    inter_h = max(0, inter_y2 - inter_y1)
    inter_area = inter_w * inter_h

    first_area = max(0, ax2 - ax1) * max(0, ay2 - ay1)
    second_area = max(0, bx2 - bx1) * max(0, by2 - by1)
    union = first_area + second_area - inter_area
    if union <= 0:
        return 0.0
    return inter_area / union


def apply_nms(detections: list[Detection], iou_threshold: float = 0.5) -> list[Detection]:
    # Both models can produce nearby boxes, so we suppress overlaps after merging.
    kept: list[Detection] = []
    for label in sorted({detection.label for detection in detections}):
        candidates = sorted(
            [detection for detection in detections if detection.label == label],
            key=lambda item: item.confidence,
            reverse=True,
        )
        while candidates:
            current = candidates.pop(0)
            kept.append(current)
            survivors: list[Detection] = []
            for candidate in candidates:
                if bbox_iou(current.bbox, candidate.bbox) <= iou_threshold:
                    survivors.append(candidate)
            candidates = survivors
    return kept


def counts_by_label(detections: list[Detection]) -> dict[str, int]:
    counts: dict[str, int] = {}
    for detection in detections:
        counts[detection.label] = counts.get(detection.label, 0) + 1
    return counts


def new_capture_path(output_dir: str | Path, prefix: str) -> Path:
    output_dir = ensure_dir(output_dir)
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S_%f")
    return output_dir / f"{prefix}_{timestamp}.jpg"
