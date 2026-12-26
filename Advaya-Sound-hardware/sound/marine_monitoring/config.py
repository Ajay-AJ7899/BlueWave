from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path


@dataclass(slots=True)
class AnalysisConfig:
    sample_rate: int = 16000
    duration_seconds: int = 10
    n_fft: int = 1024
    hop_length: int = 256
    low_freq_max_hz: int = 400
    bio_freq_min_hz: int = 800
    bio_freq_max_hz: int = 7000
    output_dir: Path = field(default_factory=lambda: Path("outputs"))
    presets_dir: Path = field(default_factory=lambda: Path("outputs") / "presets")
