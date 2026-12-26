from __future__ import annotations

import json
from dataclasses import asdict, dataclass
from pathlib import Path

from .classification import ClassificationResult, classify_ecosystem
from .config import AnalysisConfig
from .prediction import TrendResult, predict_trend
from .processing import (
    FeatureSet,
    SpectrogramData,
    compute_spectrogram,
    extract_features,
    load_audio,
    make_band_limited_view,
)
from .simulation import PRESET_NAMES, synthesize_preset
from .visualization import close_figure, plot_spectrogram


@dataclass(slots=True)
class AnalysisArtifacts:
    source_name: str
    source_path: str
    spectrogram: SpectrogramData
    biological_view: SpectrogramData
    anthropogenic_view: SpectrogramData
    features: FeatureSet
    classification: ClassificationResult
    trend: TrendResult
    saved_files: dict[str, str]


def _save_outputs(
    artifacts: AnalysisArtifacts,
    output_dir: Path,
) -> dict[str, str]:
    output_dir.mkdir(parents=True, exist_ok=True)
    saved_files: dict[str, str] = {}

    full_path = output_dir / "full_soundscape_spectrogram.png"
    bio_path = output_dir / "biological_sound_layer.png"
    noise_path = output_dir / "anthropogenic_noise_layer.png"
    json_path = output_dir / "analysis_report.json"

    full_fig = plot_spectrogram(artifacts.spectrogram, "Full Soundscape Spectrogram", full_path)
    bio_fig = plot_spectrogram(artifacts.biological_view, "Biological Sound Layer", bio_path)
    noise_fig = plot_spectrogram(artifacts.anthropogenic_view, "Anthropogenic Noise Layer", noise_path)

    close_figure(full_fig)
    close_figure(bio_fig)
    close_figure(noise_fig)

    report = {
        "source_name": artifacts.source_name,
        "source_path": artifacts.source_path,
        "features": asdict(artifacts.features),
        "classification": asdict(artifacts.classification),
        "trend": asdict(artifacts.trend),
    }
    json_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    saved_files["full_spectrogram"] = str(full_path)
    saved_files["biological_layer"] = str(bio_path)
    saved_files["anthropogenic_layer"] = str(noise_path)
    saved_files["report"] = str(json_path)
    return saved_files


def analyze_audio_file(
    file_path: str | Path,
    config: AnalysisConfig | None = None,
    save_outputs: bool = True,
    source_name: str | None = None,
) -> AnalysisArtifacts:
    config = config or AnalysisConfig()
    audio, sr = load_audio(file_path, config.sample_rate, duration_seconds=config.duration_seconds)
    spectrogram = compute_spectrogram(audio, sr, config)
    features = extract_features(audio, sr, spectrogram, config)
    classification = classify_ecosystem(features)
    trend = predict_trend(spectrogram, config)
    biological_view = make_band_limited_view(spectrogram, config.bio_freq_min_hz, config.bio_freq_max_hz)
    anthropogenic_view = make_band_limited_view(spectrogram, 0, config.low_freq_max_hz)

    output_dir = config.output_dir / (source_name or Path(file_path).stem)
    artifacts = AnalysisArtifacts(
        source_name=source_name or Path(file_path).stem,
        source_path=str(file_path),
        spectrogram=spectrogram,
        biological_view=biological_view,
        anthropogenic_view=anthropogenic_view,
        features=features,
        classification=classification,
        trend=trend,
        saved_files={},
    )
    if save_outputs:
        artifacts.saved_files = _save_outputs(artifacts, output_dir)
    return artifacts


def analyze_preset(
    preset_name: str,
    config: AnalysisConfig | None = None,
    save_outputs: bool = True,
) -> AnalysisArtifacts:
    config = config or AnalysisConfig()
    if preset_name not in PRESET_NAMES:
        raise ValueError(f"Preset must be one of: {', '.join(PRESET_NAMES)}")

    config.output_dir.mkdir(parents=True, exist_ok=True)
    temp_path = config.output_dir / f"{preset_name}_temp.wav"

    from scipy.io import wavfile

    audio = synthesize_preset(preset_name, config)
    wavfile.write(temp_path, config.sample_rate, (audio * 32767).astype("int16"))
    return analyze_audio_file(temp_path, config=config, save_outputs=save_outputs, source_name=preset_name)
