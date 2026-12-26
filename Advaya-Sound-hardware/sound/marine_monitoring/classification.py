from __future__ import annotations

from dataclasses import dataclass

from .processing import FeatureSet


@dataclass(slots=True)
class ClassificationResult:
    label: str
    reef_state: str
    summary: str
    confidence: float
    health_score: float


def classify_ecosystem(features: FeatureSet) -> ClassificationResult:
    score = 50.0

    if features.variability_index > 0.45:
        score += 16
    elif features.variability_index < 0.2:
        score -= 14

    if features.frequency_spread_ratio > 0.18:
        score += 15
    elif features.frequency_spread_ratio < -0.05:
        score -= 12

    if features.bio_to_noise_ratio > 7:
        score += 18
    elif features.bio_to_noise_ratio < -5:
        score -= 22

    if features.intensity_score > 16:
        score += 10
    elif features.intensity_score < 8:
        score -= 10

    if features.overall_energy_db < -48:
        score -= 12

    score = max(0.0, min(100.0, score))

    if features.low_band_energy_db > -20 and features.bio_to_noise_ratio < -4:
        reef_state = "Anthropogenic Noise"
        label = "Risk"
        summary = "Persistent low-frequency energy suggests strong ship or human-generated disturbance."
    elif score >= 70:
        reef_state = "Healthy Reef"
        label = "Healthy"
        summary = "High acoustic variability and broad biological frequency activity indicate an active reef."
    elif score >= 45:
        reef_state = "Moderate Reef"
        label = "Moderate"
        summary = "Mixed reef activity is present, but the soundscape shows reduced richness or growing disturbance."
    else:
        reef_state = "Degraded Reef"
        label = "Risk"
        summary = "Low-energy or narrow-band activity suggests a stressed or quiet ecosystem."

    confidence = min(0.98, 0.5 + abs(score - 50.0) / 70.0)
    return ClassificationResult(
        label=label,
        reef_state=reef_state,
        summary=summary,
        confidence=confidence,
        health_score=score,
    )

