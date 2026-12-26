from __future__ import annotations

import argparse
import json
import mimetypes
import threading
import time
from dataclasses import dataclass
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlparse

import cv2

from main import ModelRunner, append_detection_log, format_device_label, open_webcam
from utils.preprocessing import apply_nms, counts_by_label, ensure_dir, new_capture_path, pick_device, resize_frame, use_half_precision
from utils.visualization import render_frame


ROOT = Path(__file__).resolve().parent
STATIC_FILES = {"index.html", "app.html", "styles.css", "script.js"}
STATIC_ROOTS = {"assets"}


@dataclass
class WebConfig:
    host: str = "127.0.0.1"
    port: int = 9000
    oil_model: str | None = None
    trash_model: str | None = None
    camera: int = 0
    imgsz: int = 416
    frame_width: int = 640
    device: str | None = None
    oil_conf: float = 0.25
    trash_conf: float = 0.25
    iou_thres: float = 0.50
    disable_nms: bool = False
    disable_oil: bool = False
    disable_trash: bool = False
    cleanup_threshold: int = 4
    save_on_detection: bool = False
    screenshot_cooldown: float = 5.0
    max_infer_fps: float = 6.0
    capture_dir: str = "captures"
    log_dir: str = "logs"


class LatestFrameReader:
    def __init__(self, camera_index: int) -> None:
        self._capture = open_webcam(camera_index)
        if not self._capture.isOpened():
            raise RuntimeError(f"Unable to open webcam index {camera_index}.")

        self._lock = threading.Lock()
        self._condition = threading.Condition(self._lock)
        self._running = True
        self._frame = None
        self._frame_id = -1
        self._last_error: str | None = None
        self._thread = threading.Thread(target=self._reader_loop, name="latest-frame-reader", daemon=True)
        self._thread.start()

    def _reader_loop(self) -> None:
        while self._running:
            success, frame = self._capture.read()
            with self._condition:
                if success:
                    self._frame = frame
                    self._frame_id += 1
                    self._last_error = None
                else:
                    self._last_error = "Webcam frame read failed while the backend session was active."
                self._condition.notify_all()

            if not success:
                time.sleep(0.02)

    def wait_for_frame(self, last_frame_id: int, timeout: float = 0.25):
        with self._condition:
            self._condition.wait_for(
                lambda: self._frame_id != last_frame_id or self._last_error is not None or not self._running,
                timeout=timeout,
            )
            frame = None if self._frame is None else self._frame.copy()
            return frame, self._frame_id, self._last_error

    def close(self) -> None:
        self._running = False
        with self._condition:
            self._condition.notify_all()
        self._thread.join(timeout=1.0)
        self._capture.release()


class DetectionController:
    def __init__(self, config: WebConfig) -> None:
        self.config = config
        self._lock = threading.Lock()
        self._frame_condition = threading.Condition(self._lock)
        self._runner_lock = threading.Lock()
        self._thread: threading.Thread | None = None
        self._stop_event: threading.Event | None = None
        self._oil_runner: ModelRunner | None = None
        self._trash_runner: ModelRunner | None = None

        self._state = "idle"
        self._error: str | None = None
        self._started_at: str | None = None
        self._stopped_at: str | None = None
        self._updated_at: str | None = None
        self._last_detection_at: str | None = None
        self._device_label = "Awaiting session"
        self._latest_frame: bytes | None = None
        self._frame_version = 0
        self._frame_index = 0
        self._fps = 0.0
        self._total_detections = 0
        self._frames_with_detections = 0
        self._current_detections = 0
        self._latest_counts: dict[str, int] = {}
        self._latest_labels: list[str] = []
        self._session_log: str | None = None
        self._capture_count = 0

    def start(self) -> dict[str, Any]:
        with self._lock:
            if self._thread is not None and self._thread.is_alive():
                return self._snapshot_unlocked()

            self._stop_event = threading.Event()
            self._thread = threading.Thread(target=self._run_loop, name="rural-vision-detector", daemon=True)
            self._state = "starting"
            self._error = None
            self._started_at = self._iso_now()
            self._stopped_at = None
            self._updated_at = None
            self._last_detection_at = None
            self._device_label = "Loading models"
            self._frame_index = 0
            self._fps = 0.0
            self._total_detections = 0
            self._frames_with_detections = 0
            self._current_detections = 0
            self._latest_counts = {}
            self._latest_labels = []
            self._session_log = None
            self._capture_count = 0
            self._thread.start()
            return self._snapshot_unlocked()

    def stop(self) -> dict[str, Any]:
        with self._lock:
            if self._thread is None or not self._thread.is_alive():
                self._state = "idle" if self._error is None else "error"
                self._stopped_at = self._stopped_at or self._iso_now()
                return self._snapshot_unlocked()

            self._state = "stopping"
            stop_event = self._stop_event

        if stop_event is not None:
            stop_event.set()

        return self.status()

    def status(self) -> dict[str, Any]:
        with self._lock:
            return self._snapshot_unlocked()

    def latest_frame(self) -> bytes | None:
        with self._lock:
            return self._latest_frame

    def wait_for_frame(self, last_version: int, timeout: float = 1.0) -> tuple[bytes | None, int, str]:
        with self._frame_condition:
            self._frame_condition.wait_for(
                lambda: self._frame_version != last_version or self._state not in {"starting", "running", "stopping"},
                timeout=timeout,
            )
            return self._latest_frame, self._frame_version, self._state

    def shutdown(self) -> None:
        self.stop()
        thread = self._thread
        if thread is not None:
            thread.join(timeout=2.5)

    def _get_or_load_runners(self) -> tuple[ModelRunner, ModelRunner]:
        with self._runner_lock:
            if self._oil_runner is None:
                self._oil_runner = ModelRunner(
                    key="oil",
                    display_name="Oil Spill",
                    explicit_path=self.config.oil_model,
                    confidence=self.config.oil_conf,
                    enabled=not self.config.disable_oil,
                )
                self._oil_runner.load()
            else:
                self._oil_runner.confidence = self.config.oil_conf
                self._oil_runner.enabled = not self.config.disable_oil
                if self._oil_runner.model is None:
                    self._oil_runner.load()

            if self._trash_runner is None:
                self._trash_runner = ModelRunner(
                    key="trash",
                    display_name="Trash / Plastic",
                    explicit_path=self.config.trash_model,
                    confidence=self.config.trash_conf,
                    enabled=not self.config.disable_trash,
                )
                self._trash_runner.load()
            else:
                self._trash_runner.confidence = self.config.trash_conf
                self._trash_runner.enabled = not self.config.disable_trash
                if self._trash_runner.model is None:
                    self._trash_runner.load()

            return self._oil_runner, self._trash_runner

    def _run_loop(self) -> None:
        camera_reader: LatestFrameReader | None = None

        try:
            device = pick_device(self.config.device)
            half = use_half_precision(device)
            device_label = format_device_label(device)
            self._set_device_label(device_label)

            oil_runner, trash_runner = self._get_or_load_runners()

            if oil_runner.model is None and trash_runner.model is None:
                raise RuntimeError("Neither model could be loaded. Check the configured weights paths.")

            camera_reader = LatestFrameReader(self.config.camera)

            capture_dir = ensure_dir(ROOT / self.config.capture_dir)
            log_dir = ensure_dir(ROOT / self.config.log_dir)
            session_stamp = time.strftime("%Y%m%d_%H%M%S")
            log_path = log_dir / f"detections_{session_stamp}.jsonl"

            with self._lock:
                self._session_log = self._relativize(log_path)
                self._state = "running"
                self._updated_at = self._iso_now()
                self._frame_condition.notify_all()

            frame_index = 0
            display_fps = 0.0
            last_auto_capture = 0.0
            latest_detections = []
            last_inference_at = 0.0
            latest_frame_id = -1
            has_inferred_once = False
            infer_interval = 1.0 / max(self.config.max_infer_fps, 0.5)

            while self._stop_event is not None and not self._stop_event.is_set():
                loop_started = time.perf_counter()
                frame, latest_frame_id, camera_error = camera_reader.wait_for_frame(latest_frame_id, timeout=0.3)
                if frame is None:
                    if camera_error:
                        raise RuntimeError(camera_error)
                    continue

                frame = resize_frame(frame, self.config.frame_width)
                should_infer = not has_inferred_once or (time.perf_counter() - last_inference_at) >= infer_interval

                if should_infer:
                    detections = []
                    if oil_runner.enabled:
                        detections.extend(oil_runner.infer(frame, device=device, imgsz=self.config.imgsz, half=half))
                    if trash_runner.enabled:
                        detections.extend(trash_runner.infer(frame, device=device, imgsz=self.config.imgsz, half=half))

                    if detections and not self.config.disable_nms:
                        detections = apply_nms(detections, iou_threshold=self.config.iou_thres)

                    latest_detections = detections
                    has_inferred_once = True
                    last_inference_at = time.perf_counter()
                    append_detection_log(log_path, frame_index, detections)

                elapsed = max(time.perf_counter() - loop_started, 1e-6)
                instant_fps = 1.0 / elapsed
                display_fps = instant_fps if display_fps == 0.0 else (display_fps * 0.85) + (instant_fps * 0.15)

                annotated = render_frame(
                    frame=frame,
                    detections=latest_detections,
                    fps=display_fps,
                    device_label=device_label,
                    oil_enabled=oil_runner.enabled,
                    trash_enabled=trash_runner.enabled,
                    oil_error=oil_runner.last_error,
                    trash_error=trash_runner.last_error,
                    cleanup_threshold=self.config.cleanup_threshold,
                )

                if self.config.save_on_detection and should_infer and latest_detections:
                    now = time.time()
                    if now - last_auto_capture >= self.config.screenshot_cooldown:
                        capture_path = new_capture_path(capture_dir, "web_detection")
                        cv2.imwrite(str(capture_path), annotated)
                        with self._lock:
                            self._capture_count += 1
                        last_auto_capture = now

                success, encoded = cv2.imencode(".jpg", annotated, [int(cv2.IMWRITE_JPEG_QUALITY), 72])
                if not success:
                    raise RuntimeError("Unable to encode the annotated camera frame for the web client.")

                counts = counts_by_label(latest_detections)
                timestamp = self._iso_now()

                with self._lock:
                    self._latest_frame = encoded.tobytes()
                    self._frame_version += 1
                    self._frame_index = frame_index
                    self._fps = display_fps
                    self._current_detections = len(latest_detections)
                    self._latest_counts = counts
                    self._latest_labels = sorted(counts)
                    self._updated_at = timestamp
                    if should_infer and latest_detections:
                        self._last_detection_at = timestamp
                        self._frames_with_detections += 1
                        self._total_detections += len(latest_detections)
                    self._frame_condition.notify_all()

                frame_index += 1

            with self._lock:
                self._state = "idle"
                self._stopped_at = self._iso_now()
                self._updated_at = self._stopped_at
                self._frame_condition.notify_all()

        except Exception as exc:
            with self._lock:
                self._state = "error"
                self._error = str(exc)
                self._stopped_at = self._iso_now()
                self._updated_at = self._stopped_at
                self._frame_condition.notify_all()
        finally:
            if camera_reader is not None:
                camera_reader.close()

    def _snapshot_unlocked(self) -> dict[str, Any]:
        running = self._state in {"starting", "running", "stopping"}
        return {
            "state": self._state,
            "running": running,
            "started_at": self._started_at,
            "stopped_at": self._stopped_at,
            "updated_at": self._updated_at,
            "last_detection_at": self._last_detection_at,
            "device_label": self._device_label,
            "camera": self.config.camera,
            "fps": round(self._fps, 1),
            "frame_index": self._frame_index,
            "total_detections": self._total_detections,
            "frames_with_detections": self._frames_with_detections,
            "current_detections": self._current_detections,
            "latest_counts": self._latest_counts,
            "latest_labels": self._latest_labels,
            "log_path": self._session_log,
            "capture_count": self._capture_count,
            "has_frame": self._latest_frame is not None,
            "frame_url": f"/api/frame?v={self._frame_version}" if self._latest_frame is not None else None,
            "stream_url": "/api/stream",
            "error": self._error,
        }

    def _set_device_label(self, value: str) -> None:
        with self._lock:
            self._device_label = value
            self._updated_at = self._iso_now()

    @staticmethod
    def _iso_now() -> str:
        return time.strftime("%Y-%m-%dT%H:%M:%S")

    @staticmethod
    def _relativize(path: Path) -> str:
        try:
            return str(path.relative_to(ROOT))
        except ValueError:
            return str(path)


class AppRequestHandler(BaseHTTPRequestHandler):
    controller: DetectionController
    root: Path

    def do_GET(self) -> None:
        self._handle_request(send_body=True)

    def do_HEAD(self) -> None:
        self._handle_request(send_body=False)

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Accept")
        self.end_headers()

    def do_POST(self) -> None:
        parsed = urlparse(self.path)

        if parsed.path == "/api/start":
            self._send_json(self.controller.start(), status=HTTPStatus.ACCEPTED)
            return
        if parsed.path == "/api/stop":
            self._send_json(self.controller.stop(), status=HTTPStatus.ACCEPTED)
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Unknown endpoint.")

    def _handle_request(self, send_body: bool) -> None:
        parsed = urlparse(self.path)

        if parsed.path == "/api/status":
            self._send_json(self.controller.status(), status=HTTPStatus.OK, send_body=send_body)
            return

        if parsed.path == "/api/frame":
            payload = self.controller.latest_frame()
            if payload is None:
                self.send_response(HTTPStatus.NO_CONTENT)
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                return

            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "image/jpeg")
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            if send_body:
                self.wfile.write(payload)
            return

        if parsed.path == "/api/stream":
            self._serve_stream()
            return

        self._serve_static(parsed.path, send_body=send_body)

    def _serve_static(self, raw_path: str, send_body: bool) -> None:
        requested_path = unquote(raw_path)
        if requested_path in {"", "/"}:
            relative = Path("index.html")
        elif requested_path in {"/app", "/app.html"}:
            relative = Path("app.html")
        else:
            relative = Path(requested_path.lstrip("/"))

        if relative.name in STATIC_FILES and len(relative.parts) == 1:
            file_path = self.root / relative
        elif relative.parts and relative.parts[0] in STATIC_ROOTS:
            file_path = self.root / relative
        else:
            self.send_error(HTTPStatus.NOT_FOUND, "Static resource not found.")
            return

        try:
            resolved = file_path.resolve()
        except OSError:
            self.send_error(HTTPStatus.NOT_FOUND, "Static resource not found.")
            return

        if not resolved.is_file() or not resolved.is_relative_to(self.root):
            self.send_error(HTTPStatus.NOT_FOUND, "Static resource not found.")
            return

        content_type = mimetypes.guess_type(str(resolved))[0] or "application/octet-stream"
        payload = resolved.read_bytes()

        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Access-Control-Allow-Origin", "*")
        if resolved.suffix.lower() in {".html", ".css", ".js", ".json"}:
            self.send_header("Cache-Control", "no-store")
        else:
            self.send_header("Cache-Control", "public, max-age=3600")
        self.end_headers()

        if send_body:
            self.wfile.write(payload)

    def _send_json(self, payload: dict[str, Any], status: HTTPStatus, send_body: bool = True) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()
        if send_body:
            self.wfile.write(body)

    def _serve_stream(self) -> None:
        boundary = "frame"
        self.send_response(HTTPStatus.OK)
        self.send_header("Age", "0")
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Content-Type", f"multipart/x-mixed-replace; boundary={boundary}")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.end_headers()

        last_version = -1

        try:
            while True:
                payload, version, state = self.controller.wait_for_frame(last_version=last_version, timeout=1.0)

                if payload is None:
                    if state not in {"starting", "running", "stopping"}:
                        return
                    continue

                if version == last_version:
                    if state not in {"starting", "running", "stopping"}:
                        return
                    continue

                self.wfile.write(f"--{boundary}\r\n".encode("ascii"))
                self.wfile.write(b"Content-Type: image/jpeg\r\n")
                self.wfile.write(f"Content-Length: {len(payload)}\r\n\r\n".encode("ascii"))
                self.wfile.write(payload)
                self.wfile.write(b"\r\n")
                self.wfile.flush()
                last_version = version
        except (BrokenPipeError, ConnectionResetError):
            return

    def log_message(self, format: str, *args) -> None:  # pragma: no cover
        return


class ReusableThreadingHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Serve the premium landing page with live detector APIs.")
    parser.add_argument("--host", default="127.0.0.1", help="Host interface to bind.")
    parser.add_argument("--port", type=int, default=9000, help="Port to bind.")
    parser.add_argument("--oil-model", default=None, help="Path to oil spill YOLO weights.")
    parser.add_argument("--trash-model", default=None, help="Path to trash YOLO weights.")
    parser.add_argument("--camera", type=int, default=0, help="Webcam index.")
    parser.add_argument("--imgsz", type=int, default=416, help="YOLO inference image size for the web session.")
    parser.add_argument("--frame-width", type=int, default=640, help="Resize webcam frames before inference.")
    parser.add_argument("--device", default=None, help='Use "cpu", "cuda", or a GPU index like "0".')
    parser.add_argument("--oil-conf", type=float, default=0.25, help="Oil spill confidence threshold.")
    parser.add_argument("--trash-conf", type=float, default=0.25, help="Trash confidence threshold.")
    parser.add_argument("--iou-thres", type=float, default=0.50, help="IoU threshold for merged NMS.")
    parser.add_argument("--disable-nms", action="store_true", help="Skip merged NMS.")
    parser.add_argument("--disable-oil", action="store_true", help="Start with the oil model disabled.")
    parser.add_argument("--disable-trash", action="store_true", help="Start with the trash model disabled.")
    parser.add_argument("--cleanup-threshold", type=int, default=4, help="Trash cleanup alert threshold.")
    parser.add_argument("--save-on-detection", action="store_true", help="Save annotated screenshots when detections appear.")
    parser.add_argument("--screenshot-cooldown", type=float, default=5.0, help="Minimum seconds between auto screenshots.")
    parser.add_argument("--max-infer-fps", type=float, default=6.0, help="Cap heavy inference frequency to keep the web preview smooth.")
    parser.add_argument("--capture-dir", default="captures", help="Directory for screenshots.")
    parser.add_argument("--log-dir", default="logs", help="Directory for session logs.")
    return parser


def make_handler(controller: DetectionController):
    class BoundHandler(AppRequestHandler):
        root = ROOT

    BoundHandler.controller = controller
    return BoundHandler


def main() -> None:
    args = build_arg_parser().parse_args()
    config = WebConfig(
        host=args.host,
        port=args.port,
        oil_model=args.oil_model,
        trash_model=args.trash_model,
        camera=args.camera,
        imgsz=args.imgsz,
        frame_width=args.frame_width,
        device=args.device,
        oil_conf=args.oil_conf,
        trash_conf=args.trash_conf,
        iou_thres=args.iou_thres,
        disable_nms=args.disable_nms,
        disable_oil=args.disable_oil,
        disable_trash=args.disable_trash,
        cleanup_threshold=args.cleanup_threshold,
        save_on_detection=args.save_on_detection,
        screenshot_cooldown=args.screenshot_cooldown,
        max_infer_fps=args.max_infer_fps,
        capture_dir=args.capture_dir,
        log_dir=args.log_dir,
    )

    controller = DetectionController(config)
    server = ReusableThreadingHTTPServer((config.host, config.port), make_handler(controller))

    print(f"[INFO] Frontend + backend available at http://{config.host}:{config.port}/")
    print("[INFO] Use the landing page buttons to start and stop the live detector session.")

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[INFO] Shutting down web app.")
    finally:
        controller.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
