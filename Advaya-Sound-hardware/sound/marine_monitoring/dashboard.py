from __future__ import annotations

from dataclasses import asdict
from pathlib import Path

import streamlit as st

from .config import AnalysisConfig
from .pipeline import analyze_audio_file, analyze_preset
from .simulation import PRESET_NAMES

SUPPORTED_MEDIA_EXTENSIONS = (".wav", ".mkv", ".mp4", ".m4a", ".mp3")


def _inject_theme() -> None:
    st.markdown(
        """
<style>
:root {
  --bg: #07111d;
  --panel: rgba(235, 243, 255, 0.08);
  --panel-strong: rgba(235, 243, 255, 0.12);
  --line: rgba(255,255,255,0.14);
  --text: #f4f8ff;
  --muted: #b7c5da;
  --muted-2: #8ea2be;
  --accent: #8bd6ff;
}
#MainMenu, header, footer, [data-testid="stDecoration"], [data-testid="stToolbar"] { display: none !important; }
.stApp {
  background:
    radial-gradient(circle at 15% 10%, rgba(139, 214, 255, 0.12), transparent 24%),
    radial-gradient(circle at 86% 18%, rgba(139, 214, 255, 0.08), transparent 20%),
    linear-gradient(180deg, #08111d 0%, #0a1422 100%);
  color: var(--text);
}
.block-container {
  max-width: 1240px !important;
  padding-top: 1.2rem !important;
  padding-bottom: 3rem !important;
}
div[data-testid="stVerticalBlock"] > div:has(> div.glass-shell),
div[data-testid="stVerticalBlock"] > div:has(> div.glass-hero) {
  width: 100%;
}
.glass-hero, .glass-shell, .glass-card {
  position: relative;
  overflow: hidden;
  border: 1px solid var(--line);
  background: linear-gradient(180deg, var(--panel-strong), var(--panel));
  box-shadow: 0 18px 48px rgba(2, 10, 24, 0.28), inset 0 0 0 1px rgba(255,255,255,0.04);
  backdrop-filter: blur(10px) saturate(130%);
  -webkit-backdrop-filter: blur(10px) saturate(130%);
}
.glass-hero::before, .glass-shell::before, .glass-card::before {
  content: "";
  position: absolute;
  inset: 1px;
  border-radius: inherit;
  background: linear-gradient(135deg, rgba(255,255,255,0.16), rgba(255,255,255,0.02) 40%, rgba(255,255,255,0.07));
  opacity: 0.42;
  pointer-events: none;
}
.glass-hero {
  border-radius: 28px;
  padding: 2rem;
  margin-bottom: 1rem;
}
.glass-shell {
  border-radius: 22px;
  padding: 1.15rem 1.2rem;
}
.glass-card {
  border-radius: 20px;
  padding: 1rem 1.05rem;
}
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  font-size: 0.8rem;
  color: rgba(244,248,255,0.8);
}
.eyebrow-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: linear-gradient(135deg, #d5f4ff, #8bd6ff);
  box-shadow: 0 0 18px rgba(139,214,255,0.6);
}
.hero-title {
  margin: 0.8rem 0 0;
  font-size: clamp(2.5rem, 5vw, 4.1rem);
  line-height: 0.98;
  letter-spacing: -0.03em;
  color: var(--text);
}
.hero-copy {
  margin: 1rem 0 0;
  max-width: 52ch;
  color: var(--muted);
  line-height: 1.8;
}
.hero-link-row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 1.2rem;
}
.hero-link, .hero-link-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 46px;
  padding: 0 20px;
  border-radius: 999px;
  text-decoration: none;
  font-weight: 700;
}
.hero-link {
  color: #05111f;
  background: linear-gradient(135deg, #d6f3ff, #8fd8ff 55%, #6dbdff);
  box-shadow: 0 16px 40px rgba(109,189,255,0.24);
}
.hero-link-secondary {
  color: var(--text);
  border: 1px solid rgba(255,255,255,0.14);
  background: rgba(255,255,255,0.05);
}
.section-title {
  margin: 0;
  font-size: 1.25rem;
  color: var(--text);
}
.section-copy {
  margin: 0.35rem 0 0;
  color: var(--muted);
  line-height: 1.7;
}
.stRadio > label, .stSelectbox label, .stFileUploader label {
  color: var(--text) !important;
  font-weight: 600 !important;
}
.stMarkdown, .stCaption, .stText, p, li, label {
  color: var(--muted);
}
[data-testid="stMetric"] {
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 18px;
  padding: 0.85rem 1rem;
}
[data-testid="stMetricLabel"] {
  color: var(--muted) !important;
}
[data-testid="stMetricValue"] {
  color: var(--text) !important;
}
.stButton > button {
  border-radius: 999px !important;
  min-height: 48px !important;
  border: 1px solid rgba(255,255,255,0.14) !important;
  background: linear-gradient(135deg, #d6f3ff, #8fd8ff 55%, #6dbdff) !important;
  color: #05111f !important;
  font-weight: 700 !important;
  box-shadow: 0 16px 40px rgba(109,189,255,0.24) !important;
}
.stTabs [data-baseweb="tab-list"] {
  gap: 10px;
}
.stTabs [data-baseweb="tab"] {
  border-radius: 999px;
  background: rgba(255,255,255,0.04);
  border: 1px solid rgba(255,255,255,0.1);
  color: var(--muted);
}
.stTabs [aria-selected="true"] {
  background: rgba(255,255,255,0.1) !important;
  color: var(--text) !important;
}
.stAlert, .stCodeBlock, .stExpander {
  border-radius: 18px !important;
}
</style>
""",
        unsafe_allow_html=True,
    )


def _render_header() -> None:
    st.markdown(
        """
<div class="glass-hero">
  <div class="eyebrow"><span class="eyebrow-dot"></span>Working Demo Workspace</div>
  <h1 class="hero-title">Operational coral monitoring in the same cinematic system.</h1>
  <p class="hero-copy">
    Analyze presets or uploaded media with the real project pipeline, while keeping the same premium brand language as the main website.
    This workspace supports local media discovery, upload-driven analysis, and live output previews.
  </p>
</div>
""",
        unsafe_allow_html=True,
    )


def _find_local_media_files(root: Path) -> list[Path]:
    candidates: list[Path] = []
    ignored_parts = {"venv", ".git", "__pycache__"}
    for path in root.rglob("*"):
        if not path.is_file():
            continue
        if path.suffix.lower() not in SUPPORTED_MEDIA_EXTENSIONS:
            continue
        if any(part in ignored_parts for part in path.parts):
            continue
        candidates.append(path)
    return sorted(candidates, key=lambda item: (item.suffix.lower(), str(item).lower()))


def _store_uploaded_file(uploaded_file, config: AnalysisConfig) -> Path:
    upload_dir = config.output_dir / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)
    destination = upload_dir / uploaded_file.name
    destination.write_bytes(uploaded_file.getbuffer())
    return destination


def _render_metrics(result) -> None:
    left, middle, right = st.columns(3)
    left.metric("Classification", result.classification.label)
    middle.metric("Reef State", result.classification.reef_state)
    right.metric("Trend", result.trend.trend)

    left, middle, right = st.columns(3)
    left.metric("Health Score", f"{result.classification.health_score:.1f}/100")
    middle.metric("Bio/Noise Ratio", f"{result.features.bio_to_noise_ratio:.2f} dB")
    right.metric("Variability", f"{result.features.variability_index:.2f}")

    st.info(result.classification.summary)
    st.caption(result.trend.details)


def _render_figures(result) -> None:
    st.markdown('<div class="glass-shell">', unsafe_allow_html=True)
    st.markdown('<h3 class="section-title">Spectrogram Outputs</h3><p class="section-copy">Generated directly from the current analysis run.</p>', unsafe_allow_html=True)
    tabs = st.tabs(["Full Soundscape", "Biological Layer", "Anthropogenic Layer", "Feature Details"])
    with tabs[0]:
        st.image(result.saved_files["full_spectrogram"], caption="Full soundscape spectrogram", use_container_width=True)
    with tabs[1]:
        st.image(result.saved_files["biological_layer"], caption="Biological sound layer", use_container_width=True)
    with tabs[2]:
        st.image(result.saved_files["anthropogenic_layer"], caption="Anthropogenic noise layer", use_container_width=True)
    with tabs[3]:
        st.json(
            {
                "features": asdict(result.features),
                "classification": asdict(result.classification),
                "trend": asdict(result.trend),
            }
        )
    st.markdown("</div>", unsafe_allow_html=True)


def run_dashboard() -> None:
    st.set_page_config(page_title="Auralis Demo Workspace", layout="wide")
    _inject_theme()
    _render_header()

    config = AnalysisConfig()
    config.output_dir.mkdir(parents=True, exist_ok=True)
    media_files = _find_local_media_files(Path.cwd())

    if "analysis_result" not in st.session_state:
        st.session_state.analysis_result = None

    controls_col, info_col = st.columns([1.05, 0.95], gap="large")
    source_mode = None
    selected_path: Path | None = None
    uploaded = None

    with controls_col:
        st.markdown('<div class="glass-shell">', unsafe_allow_html=True)
        st.markdown(
            '<h3 class="section-title">Analyze Workspace</h3><p class="section-copy">Choose a preset, pick an existing local media file, or upload a new `.wav` / `.mkv` clip and run the real analyzer.</p>',
            unsafe_allow_html=True,
        )

        source_mode = st.radio(
            "Select source",
            ("Synthetic preset", "Local media library", "Upload media file"),
            horizontal=True,
        )

        if source_mode == "Synthetic preset":
            preset = st.selectbox("Choose hydrophone simulation preset", PRESET_NAMES)
            if st.button("Analyze Selection", type="primary", use_container_width=True):
                try:
                    with st.spinner("Running preset analysis..."):
                        st.session_state.analysis_result = analyze_preset(preset, config=config, save_outputs=True)
                except Exception as exc:  # noqa: BLE001
                    st.error(f"Analysis failed: {exc}")
        elif source_mode == "Local media library":
            if media_files:
                labels = [str(path.relative_to(Path.cwd())) for path in media_files]
                selected_label = st.selectbox("Choose a local media file", labels)
                selected_path = media_files[labels.index(selected_label)]
                if st.button("Analyze Selection", type="primary", use_container_width=True):
                    try:
                        with st.spinner(f"Analyzing {selected_path.name}..."):
                            st.session_state.analysis_result = analyze_audio_file(selected_path, config=config, save_outputs=True)
                    except Exception as exc:  # noqa: BLE001
                        st.error(
                            f"Analysis failed for {selected_path.name}: {exc}. "
                            "If this is an `.mkv`, make sure your environment can decode its audio track or convert it to `.wav`."
                        )
            else:
                st.info("No local `.wav`, `.mkv`, `.mp4`, `.m4a`, or `.mp3` files were found in the project.")
        else:
            uploaded = st.file_uploader("Upload media", type=["wav", "mkv", "mp4", "m4a", "mp3"])
            if uploaded is not None and st.button("Analyze Selection", type="primary", use_container_width=True):
                try:
                    with st.spinner(f"Uploading and analyzing {uploaded.name}..."):
                        local_path = _store_uploaded_file(uploaded, config)
                        st.session_state.analysis_result = analyze_audio_file(local_path, config=config, save_outputs=True)
                except Exception as exc:  # noqa: BLE001
                    st.error(
                        f"Analysis failed for {uploaded.name}: {exc}. "
                        "If this is an `.mkv`, make sure your environment can decode its audio track or convert it to `.wav`."
                    )

        st.markdown("</div>", unsafe_allow_html=True)

    with info_col:
        st.markdown('<div class="glass-shell">', unsafe_allow_html=True)
        st.markdown(
            '<h3 class="section-title">What this workspace does</h3><p class="section-copy">The outputs below are generated by the actual marine monitoring pipeline already present in the repo.</p>',
            unsafe_allow_html=True,
        )
        info_a, info_b = st.columns(2, gap="medium")
        with info_a:
            st.markdown(
                '<div class="glass-card"><h4 class="section-title" style="font-size:1rem;">Media support</h4><p class="section-copy">Browse existing local media files or upload `.wav` and `.mkv` files directly.</p></div>',
                unsafe_allow_html=True,
            )
        with info_b:
            st.markdown(
                '<div class="glass-card"><h4 class="section-title" style="font-size:1rem;">Live outputs</h4><p class="section-copy">Health metrics, trend signals, spectrograms, and exported report paths update after each run.</p></div>',
                unsafe_allow_html=True,
            )
        st.markdown("</div>", unsafe_allow_html=True)

    result = st.session_state.analysis_result

    if result is not None:
        st.markdown('<div class="glass-shell">', unsafe_allow_html=True)
        st.markdown(
            f'<h3 class="section-title">Analysis Summary</h3><p class="section-copy">Source: <strong style="color:#f4f8ff;">{result.source_name}</strong></p>',
            unsafe_allow_html=True,
        )
        _render_metrics(result)
        st.success("Analysis complete. Output graphs and JSON report were saved to the outputs directory.")
        st.code(
            "\n".join(f"{name}: {path}" for name, path in result.saved_files.items()),
            language="text",
        )
        st.markdown("</div>", unsafe_allow_html=True)
        _render_figures(result)
    else:
        st.markdown(
            '<div class="glass-shell"><h3 class="section-title">Ready to run</h3><p class="section-copy">Choose a preset, browse a local media file, or upload a `.wav` / `.mkv` file and click <strong style="color:#f4f8ff;">Analyze Selection</strong>.</p></div>',
            unsafe_allow_html=True,
        )
