from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from .config import AnalysisConfig
from .processing import SpectrogramData, band_energy_db


@dataclass(slots=True)
class TrendResult:
    trend: str
    slope: float
    details: str


def predict_trend(spectrogram: SpectrogramData, config: AnalysisConfig) -> TrendResult:
    segments = max(4, min(8, spectrogram.magnitude_db.shape[1] // 24))
    chunk_size = max(1, spectrogram.magnitude_db.shape[1] // segments)
    bio_scores: list[float] = []
    noise_scores: list[float] = []

    for index in range(segments):
        start = index * chunk_size
        end = spectrogram.magnitude_db.shape[1] if index == segments - 1 else min(
            spectrogram.magnitude_db.shape[1], (index + 1) * chunk_size
        )
        sub = SpectrogramData(
            magnitude_db=spectrogram.magnitude_db[:, start:end],
            frequencies_hz=spectrogram.frequencies_hz,
            times_s=spectrogram.times_s[start:end],
        )
        bio_scores.append(band_energy_db(sub, config.bio_freq_min_hz, config.bio_freq_max_hz))
        noise_scores.append(band_energy_db(sub, 0, config.low_freq_max_hz))

    ratio = np.array(bio_scores) - np.array(noise_scores)
    if len(ratio) < 2:
        return TrendResult(trend="stable", slope=0.0, details="Insufficient time windows for trend prediction.")

    x_axis = np.arange(len(ratio))
    slope = float(np.polyfit(x_axis, ratio, 1)[0])

    if slope > 0.4:
        trend = "improving"
        details = "Biological acoustic activity strengthens over time relative to low-frequency disturbance."
    elif slope < -0.4:
        trend = "degrading"
        details = "Low-frequency disturbance grows or biological activity fades across the recording."
    else:
        trend = "stable"
        details = "The bio-to-noise balance remains broadly steady over the analyzed windows."

    return TrendResult(trend=trend, slope=slope, details=details)

