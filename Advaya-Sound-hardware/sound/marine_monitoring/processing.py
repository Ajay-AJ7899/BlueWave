from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import librosa
import numpy as np

from .config import AnalysisConfig


@dataclass(slots=True)
class SpectrogramData:
    magnitude_db: np.ndarray
    frequencies_hz: np.ndarray
    times_s: np.ndarray


@dataclass(slots=True)
class FeatureSet:
    overall_energy_db: float
    spectral_centroid_hz: float
    spectral_bandwidth_hz: float
    spectral_rolloff_hz: float
    spectral_flatness: float
    low_band_energy_db: float
    biological_band_energy_db: float
    bio_to_noise_ratio: float
    variability_index: float
    frequency_spread_ratio: float
    intensity_score: float


def load_audio(path: str | Path, sample_rate: int, duration_seconds: int | None = None) -> tuple[np.ndarray, int]:
    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(
            f"Media file not found: {path}. Put your media file in the project folder and run "
            f"'python main.py --input sound.wav --save-plots'."
        )
    audio, sr = librosa.load(path, sr=sample_rate, mono=True, duration=duration_seconds)
    return audio.astype(np.float32), sr


def compute_spectrogram(audio: np.ndarray, sr: int, config: AnalysisConfig) -> SpectrogramData:
    stft = librosa.stft(audio, n_fft=config.n_fft, hop_length=config.hop_length)
    magnitude = np.abs(stft)
    magnitude_db = librosa.amplitude_to_db(magnitude + 1e-10, ref=np.max)
    frequencies = librosa.fft_frequencies(sr=sr, n_fft=config.n_fft)
    times = librosa.frames_to_time(np.arange(magnitude_db.shape[1]), sr=sr, hop_length=config.hop_length)
    return SpectrogramData(magnitude_db=magnitude_db, frequencies_hz=frequencies, times_s=times)


def _band_mask(frequencies: np.ndarray, low: float, high: float | None = None) -> np.ndarray:
    if high is None:
        return frequencies >= low
    return (frequencies >= low) & (frequencies <= high)


def band_energy_db(spectrogram: SpectrogramData, low_hz: float, high_hz: float | None = None) -> float:
    mask = _band_mask(spectrogram.frequencies_hz, low_hz, high_hz)
    if not np.any(mask):
        return -80.0
    band = spectrogram.magnitude_db[mask]
    return float(np.mean(band))


def extract_features(audio: np.ndarray, sr: int, spectrogram: SpectrogramData, config: AnalysisConfig) -> FeatureSet:
    magnitude_linear = librosa.db_to_amplitude(spectrogram.magnitude_db)
    freq_weights = magnitude_linear.mean(axis=1)
    total_weight = float(freq_weights.sum()) + 1e-9
    normalized_weights = freq_weights / total_weight
    power = magnitude_linear**2

    low_band_db = band_energy_db(spectrogram, 0, config.low_freq_max_hz)
    bio_band_db = band_energy_db(spectrogram, config.bio_freq_min_hz, config.bio_freq_max_hz)

    freqs = spectrogram.frequencies_hz[:, None]
    frame_energy = power.sum(axis=0) + 1e-9
    centroid = (freqs * power).sum(axis=0) / frame_energy
    bandwidth = np.sqrt((((freqs - centroid[None, :]) ** 2) * power).sum(axis=0) / frame_energy)
    cumulative_power = np.cumsum(power, axis=0)
    rolloff_threshold = 0.85 * frame_energy
    rolloff_idx = np.argmax(cumulative_power >= rolloff_threshold[None, :], axis=0)
    rolloff = spectrogram.frequencies_hz[rolloff_idx]
    flatness = np.exp(np.mean(np.log(power + 1e-12), axis=0)) / (np.mean(power, axis=0) + 1e-12)

    frame_length = min(1024, len(audio))
    hop = max(256, frame_length // 4)
    rms = librosa.feature.rms(y=audio, frame_length=frame_length, hop_length=hop)[0]

    variability = float(np.std(rms) / (np.mean(rms) + 1e-8))
    spread_ratio = float(
        np.sum(normalized_weights[spectrogram.frequencies_hz >= config.bio_freq_min_hz])
        - np.sum(normalized_weights[spectrogram.frequencies_hz <= config.low_freq_max_hz])
    )
    intensity_score = float(np.percentile(spectrogram.magnitude_db, 90) - np.percentile(spectrogram.magnitude_db, 25))

    return FeatureSet(
        overall_energy_db=float(np.mean(spectrogram.magnitude_db)),
        spectral_centroid_hz=float(np.mean(centroid)),
        spectral_bandwidth_hz=float(np.mean(bandwidth)),
        spectral_rolloff_hz=float(np.mean(rolloff)),
        spectral_flatness=float(np.mean(flatness)),
        low_band_energy_db=low_band_db,
        biological_band_energy_db=bio_band_db,
        bio_to_noise_ratio=float(bio_band_db - low_band_db),
        variability_index=variability,
        frequency_spread_ratio=spread_ratio,
        intensity_score=intensity_score,
    )


def make_band_limited_view(
    spectrogram: SpectrogramData,
    low_hz: float,
    high_hz: float,
) -> SpectrogramData:
    mask = _band_mask(spectrogram.frequencies_hz, low_hz, high_hz)
    return SpectrogramData(
        magnitude_db=spectrogram.magnitude_db[mask],
        frequencies_hz=spectrogram.frequencies_hz[mask],
        times_s=spectrogram.times_s,
    )
