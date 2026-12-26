from __future__ import annotations

from pathlib import Path

import numpy as np
from scipy.io import wavfile

from .config import AnalysisConfig


PRESET_NAMES = (
    "healthy_reef",
    "moderate_reef",
    "degraded_reef",
    "ship_noise",
    "mixed_pressure",
)


def _normalize(audio: np.ndarray) -> np.ndarray:
    peak = np.max(np.abs(audio))
    if peak == 0:
        return audio
    return audio / peak


def _noise_burst(rng: np.random.Generator, length: int, amplitude: float) -> np.ndarray:
    burst = rng.standard_normal(length)
    window = np.hanning(length)
    return amplitude * burst * window


def _reef_snaps(
    rng: np.random.Generator,
    sr: int,
    seconds: int,
    density: int,
    amplitude: float,
) -> np.ndarray:
    total = sr * seconds
    signal = np.zeros(total, dtype=np.float32)
    burst_len = max(64, sr // 200)
    for _ in range(density):
        start = int(rng.integers(0, max(1, total - burst_len)))
        signal[start : start + burst_len] += _noise_burst(rng, burst_len, amplitude)
    return signal


def _bandpassed_texture(
    rng: np.random.Generator,
    sr: int,
    seconds: int,
    center_hz: float,
    spread_hz: float,
    amplitude: float,
) -> np.ndarray:
    total = sr * seconds
    t = np.arange(total) / sr
    modulation = 0.5 + 0.5 * np.sin(2 * np.pi * 0.08 * t + rng.uniform(0, np.pi))
    carrier = np.sin(2 * np.pi * center_hz * t + rng.uniform(0, np.pi))
    sideband = np.sin(2 * np.pi * (center_hz + spread_hz) * t + rng.uniform(0, np.pi))
    shimmer = rng.standard_normal(total) * 0.15
    return amplitude * modulation * (0.6 * carrier + 0.3 * sideband + 0.1 * shimmer)


def _ship_noise(rng: np.random.Generator, sr: int, seconds: int, amplitude: float) -> np.ndarray:
    total = sr * seconds
    t = np.arange(total) / sr
    slow_env = 0.7 + 0.3 * np.sin(2 * np.pi * 0.02 * t)
    propeller = (
        0.7 * np.sin(2 * np.pi * 40 * t)
        + 0.4 * np.sin(2 * np.pi * 80 * t + 0.4)
        + 0.2 * np.sin(2 * np.pi * 120 * t + 0.9)
    )
    rumble = rng.standard_normal(total) * 0.08
    return amplitude * slow_env * (propeller + rumble)


def _ambient_water(rng: np.random.Generator, sr: int, seconds: int, amplitude: float) -> np.ndarray:
    total = sr * seconds
    base = rng.standard_normal(total)
    kernel = np.hanning(max(16, sr // 60))
    kernel /= np.sum(kernel)
    smoothed = np.convolve(base, kernel, mode="same")
    return amplitude * smoothed


def synthesize_preset(name: str, config: AnalysisConfig, seed: int = 7) -> np.ndarray:
    if name not in PRESET_NAMES:
        raise ValueError(f"Unknown preset '{name}'. Valid presets: {', '.join(PRESET_NAMES)}")

    rng = np.random.default_rng(seed)
    sr = config.sample_rate
    seconds = config.duration_seconds
    signal = _ambient_water(rng, sr, seconds, 0.08)

    if name == "healthy_reef":
        signal += _reef_snaps(rng, sr, seconds, density=320, amplitude=0.65)
        signal += _bandpassed_texture(rng, sr, seconds, center_hz=1800, spread_hz=600, amplitude=0.35)
        signal += _bandpassed_texture(rng, sr, seconds, center_hz=4200, spread_hz=900, amplitude=0.2)
    elif name == "moderate_reef":
        signal += _reef_snaps(rng, sr, seconds, density=170, amplitude=0.45)
        signal += _bandpassed_texture(rng, sr, seconds, center_hz=1600, spread_hz=450, amplitude=0.22)
        signal += _ship_noise(rng, sr, seconds, amplitude=0.12)
    elif name == "degraded_reef":
        signal *= 0.35
        signal += _reef_snaps(rng, sr, seconds, density=40, amplitude=0.15)
    elif name == "ship_noise":
        signal *= 0.3
        signal += _ship_noise(rng, sr, seconds, amplitude=0.75)
    elif name == "mixed_pressure":
        signal += _reef_snaps(rng, sr, seconds, density=120, amplitude=0.35)
        signal += _bandpassed_texture(rng, sr, seconds, center_hz=2100, spread_hz=500, amplitude=0.15)
        signal += _ship_noise(rng, sr, seconds, amplitude=0.42)

    return _normalize(signal).astype(np.float32)


def save_preset_wav(name: str, config: AnalysisConfig, destination: Path | None = None) -> Path:
    destination = destination or config.presets_dir
    destination.mkdir(parents=True, exist_ok=True)
    audio = synthesize_preset(name, config)
    path = destination / f"{name}.wav"
    wavfile.write(path, config.sample_rate, (audio * 32767).astype(np.int16))
    return path


def generate_all_presets(config: AnalysisConfig) -> list[Path]:
    return [save_preset_wav(name, config) for name in PRESET_NAMES]

