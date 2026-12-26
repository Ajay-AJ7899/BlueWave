from __future__ import annotations

from pathlib import Path

import matplotlib
import librosa.display
import matplotlib.pyplot as plt

from .processing import SpectrogramData

matplotlib.use("Agg")


def plot_spectrogram(
    spectrogram: SpectrogramData,
    title: str,
    output_path: Path | None = None,
):
    fig, ax = plt.subplots(figsize=(12, 5))
    image = librosa.display.specshow(
        spectrogram.magnitude_db,
        x_axis="time",
        y_axis="hz",
        sr=None,
        hop_length=None,
        x_coords=spectrogram.times_s,
        y_coords=spectrogram.frequencies_hz,
        cmap="magma",
        ax=ax,
    )
    ax.set_title(title)
    ax.set_xlabel("Time (s)")
    ax.set_ylabel("Frequency (Hz)")
    colorbar = fig.colorbar(image, ax=ax, format="%+2.0f dB")
    colorbar.set_label("Amplitude (dB)")
    fig.tight_layout()
    if output_path is not None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(output_path, dpi=180, bbox_inches="tight")
    return fig


def close_figure(fig) -> None:
    plt.close(fig)
