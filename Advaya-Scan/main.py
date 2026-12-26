from __future__ import annotations

import argparse
import json
import os
import time
from dataclasses import dataclass
from pathlib import Path

import cv2
from ultralytics import YOLO

from utils.preprocessing import (
    Detection,
    apply_nms,
    ensure_dir,
    new_capture_path,
    parse_result,
    pick_device,
    resize_frame,
    resolve_model_path,
    use_half_precision,
)
from utils.visualization import render_frame


@dataclass
class ModelRunner:
    key: str
    display_name: str
    explicit_path: str | None
    confidence: float
    enabled: bool
    model: YOLO | None = None
    path: Path | None = None
    last_error: str | None = None

    def load(self) -> None:
        try:
            self.path = resolve_model_path(self.explicit_path, self.key)
            self.model = YOLO(str(self.path))
            self.last_error = None
            print(f"[INFO] Loaded {self.display_name} model from: {self.path}")
        except Exception as exc:
            self.model = None
            self.last_error = str(exc)
            print(f"[WARN] {self.display_name} model unavailable: {exc}")

    def infer(self, frame, device: str | int, imgsz: int, half: bool) -> list[Detection]:
        if not self.enabled or self.model is None:
            return []

        try:
            results = self.model.predict(
                source=frame,
                conf=self.confidence,
                imgsz=imgsz,
                device=device,
                half=half,
                verbose=False,
            )
            self.last_error = None
            return parse_result(results[0], self.key)
        except Exception as exc:
            self.last_error = str(exc)
            print(f"[WARN] {self.display_name} inference failed: {exc}")
            return []


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Unified real-time oil spill and ocean trash detection.")
    parser.add_argument("--oil-model", default=None, help="Path to oil spill YOLO weights.")
    parser.add_argument("--trash-model", default=None, help="Path to trash/plastic YOLO weights.")
    parser.add_argument("--camera", type=int, default=0, help="Webcam index.")
    parser.add_argument("--imgsz", type=int, default=640, help="YOLO inference image size.")
    parser.add_argument("--frame-width", type=int, default=960, help="Resize webcam frames before inference.")
    parser.add_argument("--device", default=None, help='Use "cpu", "cuda", or a GPU index like "0".')
    parser.add_argument("--oil-conf", type=float, default=0.25, help="Oil spill confidence threshold.")
    parser.add_argument("--trash-conf", type=float, default=0.25, help="Trash/plastic confidence threshold.")
    parser.add_argument("--iou-thres", type=float, default=0.50, help="IoU threshold for merged NMS.")
    parser.add_argument("--disable-nms", action="store_true", help="Skip merged post-processing NMS.")
    parser.add_argument("--disable-oil", action="store_true", help="Start with the oil spill model disabled.")
    parser.add_argument("--disable-trash", action="store_true", help="Start with the trash model disabled.")
    parser.add_argument(
        "--cleanup-threshold",
        type=int,
        default=4,
        help="Raise a cleanup alert when trash-like detections reach this count.",
    )
    parser.add_argument(
        "--save-on-detection",
        action="store_true",
        help="Automatically save annotated screenshots when detections appear.",
    )
    parser.add_argument(
        "--screenshot-cooldown",
        type=float,
        default=5.0,
        help="Minimum seconds between automatic screenshots.",
    )
    parser.add_argument("--capture-dir", default="captures", help="Directory for screenshots.")
    parser.add_argument("--log-dir", default="logs", help="Directory for detection logs.")
    return parser.parse_args()


def open_webcam(camera_index: int) -> cv2.VideoCapture:
    if os.name == "nt":
        capture = cv2.VideoCapture(camera_index, cv2.CAP_DSHOW)
        if capture.isOpened():
            capture.set(cv2.CAP_PROP_BUFFERSIZE, 1)
            return capture
    capture = cv2.VideoCapture(camera_index)
    capture.set(cv2.CAP_PROP_BUFFERSIZE, 1)
    return capture


def format_device_label(device: str | int) -> str:
    if isinstance(device, int):
        return f"cuda:{device}"
    return str(device)


def append_detection_log(log_path: Path, frame_index: int, detections: list[Detection]) -> None:
    if not detections:
        return
    payload = {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "frame_index": frame_index,
        "detections": [detection.to_dict() for detection in detections],
    }
    with log_path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(payload) + "\n")


def save_frame(image, output_dir: str | Path, prefix: str) -> Path:
    path = new_capture_path(output_dir, prefix)
    cv2.imwrite(str(path), image)
    return path


def main() -> None:
    args = parse_args()
    device = pick_device(args.device)
    half = use_half_precision(device)
    device_label = format_device_label(device)

    oil_runner = ModelRunner(
        key="oil",
        display_name="Oil Spill",
        explicit_path=args.oil_model,
        confidence=args.oil_conf,
        enabled=not args.disable_oil,
    )
    trash_runner = ModelRunner(
        key="trash",
        display_name="Trash / Plastic",
        explicit_path=args.trash_model,
        confidence=args.trash_conf,
        enabled=not args.disable_trash,
    )

    oil_runner.load()
    trash_runner.load()

    if oil_runner.model is None and trash_runner.model is None:
        raise RuntimeError("Neither model could be loaded. Check your weights paths and try again.")

    capture = open_webcam(args.camera)
    if not capture.isOpened():
        raise RuntimeError(f"Unable to open webcam index {args.camera}.")

    capture_dir = ensure_dir(args.capture_dir)
    log_dir = ensure_dir(args.log_dir)
    session_stamp = time.strftime("%Y%m%d_%H%M%S")
    log_path = log_dir / f"detections_{session_stamp}.jsonl"

    print("[INFO] Live detection started.")
    print("[INFO] Controls: q=quit, 1=toggle oil model, 2=toggle trash model, s=save screenshot")
    print(f"[INFO] Device: {device_label} | Half precision: {half}")

    frame_index = 0
    fps = 0.0
    last_auto_capture = 0.0

    while True:
        loop_started = time.perf_counter()
        success, frame = capture.read()
        if not success:
            print("[WARN] Webcam frame read failed. Stopping.")
            break

        frame = resize_frame(frame, args.frame_width)

        detections: list[Detection] = []
        # Run both models on the same resized frame so every box lands on one shared canvas.
        if oil_runner.enabled:
            detections.extend(oil_runner.infer(frame, device=device, imgsz=args.imgsz, half=half))
        if trash_runner.enabled:
            detections.extend(trash_runner.infer(frame, device=device, imgsz=args.imgsz, half=half))

        if detections and not args.disable_nms:
            detections = apply_nms(detections, iou_threshold=args.iou_thres)

        append_detection_log(log_path, frame_index, detections)

        elapsed = max(time.perf_counter() - loop_started, 1e-6)
        instant_fps = 1.0 / elapsed
        fps = instant_fps if fps == 0.0 else (fps * 0.85) + (instant_fps * 0.15)

        annotated = render_frame(
            frame=frame,
            detections=detections,
            fps=fps,
            device_label=device_label,
            oil_enabled=oil_runner.enabled,
            trash_enabled=trash_runner.enabled,
            oil_error=oil_runner.last_error,
            trash_error=trash_runner.last_error,
            cleanup_threshold=args.cleanup_threshold,
        )

        if args.save_on_detection and detections:
            now = time.time()
            # A short cooldown prevents a flood of nearly identical screenshots.
            if now - last_auto_capture >= args.screenshot_cooldown:
                saved_path = save_frame(annotated, capture_dir, "detection")
                print(f"[INFO] Detection screenshot saved: {saved_path}")
                last_auto_capture = now

        cv2.imshow("Unified Marine Detection", annotated)
        key = cv2.waitKey(1) & 0xFF

        if key == ord("q"):
            break
        if key == ord("1"):
            oil_runner.enabled = not oil_runner.enabled
            print(f"[INFO] Oil model {'enabled' if oil_runner.enabled else 'disabled'}.")
        if key == ord("2"):
            trash_runner.enabled = not trash_runner.enabled
            print(f"[INFO] Trash model {'enabled' if trash_runner.enabled else 'disabled'}.")
        if key == ord("s"):
            saved_path = save_frame(annotated, capture_dir, "manual")
            print(f"[INFO] Manual screenshot saved: {saved_path}")

        frame_index += 1

    capture.release()
    cv2.destroyAllWindows()
    print(f"[INFO] Detection log saved to: {log_path}")


if __name__ == "__main__":
    main()
