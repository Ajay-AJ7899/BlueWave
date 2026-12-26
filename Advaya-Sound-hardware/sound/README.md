# Marine Acoustic Monitoring System

Python-based digital twin prototype for Passive Acoustic Monitoring (PAM) of marine ecosystems using underwater audio files or synthetic soundscape presets.

## Features

- Accepts `.wav` input files
- Simulates hydrophone feeds with predefined marine acoustic presets
- Loads audio with `librosa`
- Computes STFT spectrograms and converts amplitude to decibels
- Separates low-frequency anthropogenic noise from higher-frequency biological activity
- Extracts interpretable acoustic features
- Classifies ecosystem condition as `Healthy`, `Moderate`, or `Risk`
- Predicts short-term trend as `improving`, `stable`, or `degrading`
- Saves spectrogram figures and JSON metrics
- Includes a Streamlit dashboard

## Project Structure

- `main.py` - CLI entry point
- `dashboard.py` - Streamlit UI
- `marine_monitoring/` - core modules
- `outputs/` - generated charts and reports

## Install

```bash
pip install -r requirements.txt
```

## Run CLI

Analyze a synthetic preset:

```bash
python main.py --preset healthy_reef --save-plots
```

Analyze a local `.wav` file:

```bash
python main.py --input sound.wav --save-plots
```

Generate reusable preset `.wav` files:

```bash
python main.py --generate-presets
```

## Run Dashboard

```bash
streamlit run dashboard.py
```

## Presets

- `healthy_reef`
- `moderate_reef`
- `degraded_reef`
- `ship_noise`
- `mixed_pressure`

These presets synthesize reef choruses, snaps, ambient water motion, and ship-like low-frequency tonal/noise energy to emulate a software-only hydrophone workflow.
