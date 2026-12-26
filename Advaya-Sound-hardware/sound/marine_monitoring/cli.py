from __future__ import annotations

import argparse
import json
from dataclasses import asdict
from pathlib import Path

from .config import AnalysisConfig
from .pipeline import analyze_audio_file, analyze_preset
from .simulation import PRESET_NAMES, generate_all_presets


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(description="Marine Acoustic Monitoring System")
    parser.add_argument("--input", type=str, help="Path to underwater .wav file")
    parser.add_argument("--preset", type=str, choices=PRESET_NAMES, help="Synthetic hydrophone preset")
    parser.add_argument("--save-plots", action="store_true", help="Save spectrogram outputs")
    parser.add_argument(
        "--generate-presets",
        action="store_true",
        help="Generate preset wav files into the outputs/presets directory",
    )
    return parser


def main() -> None:
    parser = build_parser()
    args = parser.parse_args()
    config = AnalysisConfig()

    if args.generate_presets:
        paths = generate_all_presets(config)
        print("Generated preset datasets:")
        for path in paths:
            print(f" - {path}")
        return

    if not args.input and not args.preset:
        parser.error("Provide either --input <wav_path> or --preset <preset_name>.")

    if args.input:
        input_path = Path(args.input)
        if not input_path.exists():
            parser.error(
                f"Audio file not found: {input_path}. Put your WAV beside main.py and run "
                f"'python main.py --input sound.wav --save-plots'."
            )
        result = analyze_audio_file(input_path, config=config, save_outputs=args.save_plots)
    else:
        result = analyze_preset(args.preset, config=config, save_outputs=args.save_plots)

    summary = {
        "source": result.source_name,
        "classification": asdict(result.classification),
        "trend": asdict(result.trend),
        "features": asdict(result.features),
        "saved_files": result.saved_files,
    }
    print(json.dumps(summary, indent=2))
