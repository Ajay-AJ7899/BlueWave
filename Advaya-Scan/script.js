const nav = document.getElementById("siteNav");
const year = document.getElementById("year");
const revealTargets = [...document.querySelectorAll(".reveal")];
const navLinks = [...document.querySelectorAll('.site-nav__links a[href^="#"]')];
const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

const startButton = document.getElementById("startDetection");
const stopButton = document.getElementById("stopDetection");
const cameraCard = document.getElementById("cameraCard");
const cameraFeed = document.getElementById("cameraFeed");
const cameraPlaceholder = document.getElementById("cameraPlaceholder");
const cameraBadge = document.getElementById("cameraBadge");
const cameraStatusPill = document.getElementById("cameraStatusPill");
const cameraState = document.getElementById("cameraState");
const cameraCaption = document.getElementById("cameraCaption");
const cameraNote = document.getElementById("cameraNote");
const modeValue = document.getElementById("modeValue");
const backendValue = document.getElementById("backendValue");
const eventValue = document.getElementById("eventValue");
const monitoringStat = document.getElementById("monitoringStat");
const detectionStat = document.getElementById("detectionStat");
const deploymentStat = document.getElementById("deploymentStat");

const hasDetectorUI = Boolean(cameraCard || cameraFeed || startButton || stopButton);
const API_BASE = window.location.protocol === "file:" ? "http://127.0.0.1:9000" : "";
const STATUS_POLL_INTERVAL_MS = 900;
const STREAM_START_TIMEOUT_MS = 3000;
const SNAPSHOT_RETRY_DELAY_MS = 90;
const OFFLINE_MESSAGE = "Backend not reachable. Run `python webapp.py` from the project root.";

let requestInFlight = false;
let pollInFlight = false;
let statusTimerId = null;
let activeFeedSource = "";
let activeFeedMode = "idle";
let streamStartupTimerId = null;
let snapshotTimerId = null;
let snapshotInFlight = false;
let activeSessionState = "idle";
let latestFrameUrl = `${API_BASE}/api/frame`;
let hasFeedLoaded = false;

function setText(element, value) {
  if (element) {
    element.textContent = value;
  }
}

function setYear() {
  setText(year, String(new Date().getFullYear()));
}

function toggleScrolledNav() {
  if (!nav) {
    return;
  }

  nav.classList.toggle("is-scrolled", window.scrollY > 20);
}

function showRevealsImmediately() {
  revealTargets.forEach((target) => {
    target.classList.add("is-visible");
  });
}

function initRevealObserver() {
  if (!("IntersectionObserver" in window) || reducedMotionQuery.matches) {
    showRevealsImmediately();
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.18,
      rootMargin: "0px 0px -10% 0px",
    },
  );

  revealTargets.forEach((target) => observer.observe(target));
}

function setActiveLink(activeLink) {
  navLinks.forEach((link) => {
    if (link === activeLink) {
      link.setAttribute("aria-current", "true");
      return;
    }

    link.removeAttribute("aria-current");
  });
}

function initSectionSpy() {
  if (!("IntersectionObserver" in window) || navLinks.length === 0) {
    return;
  }

  const observedSections = navLinks
    .map((link) => {
      const targetId = link.getAttribute("href");
      const section = targetId ? document.querySelector(targetId) : null;
      if (!section) {
        return null;
      }

      return { link, section };
    })
    .filter(Boolean);

  if (observedSections.length === 0) {
    return;
  }

  const linkMap = new Map(observedSections.map(({ link, section }) => [section, link]));

  const observer = new IntersectionObserver(
    (entries) => {
      const visibleEntry = entries
        .filter((entry) => entry.isIntersecting)
        .sort((entryA, entryB) => entryB.intersectionRatio - entryA.intersectionRatio)[0];

      if (!visibleEntry) {
        return;
      }

      const activeLink = linkMap.get(visibleEntry.target);
      if (activeLink) {
        setActiveLink(activeLink);
      }
    },
    {
      threshold: [0.2, 0.45, 0.7],
      rootMargin: "-35% 0px -40% 0px",
    },
  );

  observedSections.forEach(({ section }) => observer.observe(section));
}

function handleReducedMotionChange(event) {
  if (event.matches) {
    showRevealsImmediately();
  }
}

function setButtonState({ startDisabled, stopDisabled }) {
  if (startButton) {
    startButton.disabled = startDisabled;
  }

  if (stopButton) {
    stopButton.disabled = stopDisabled;
  }
}

function normalizeState(state) {
  return state ? state.toLowerCase() : "idle";
}

function isActiveState(state) {
  return ["starting", "running", "stopping"].includes(normalizeState(state));
}

function setFeedVisibility(hasFrame) {
  if (!cameraFeed || !cameraPlaceholder) {
    return;
  }

  const visible = Boolean(hasFrame || hasFeedLoaded);
  cameraFeed.classList.toggle("is-visible", visible);
  cameraPlaceholder.classList.toggle("is-hidden", visible);
}

function setFeedSource(source) {
  if (!cameraFeed) {
    return;
  }

  if (source === activeFeedSource) {
    return;
  }

  if (!source) {
    cameraFeed.removeAttribute("src");
    activeFeedSource = "";
    return;
  }

  cameraFeed.src = source;
  activeFeedSource = source;
}

function clearFeedTimers() {
  if (streamStartupTimerId !== null) {
    window.clearTimeout(streamStartupTimerId);
    streamStartupTimerId = null;
  }

  if (snapshotTimerId !== null) {
    window.clearTimeout(snapshotTimerId);
    snapshotTimerId = null;
  }
}

function resetFeedTransport() {
  clearFeedTimers();
  activeFeedMode = "idle";
  snapshotInFlight = false;
  hasFeedLoaded = false;
  setFeedSource("");
}

function scheduleSnapshotTick(delay = SNAPSHOT_RETRY_DELAY_MS) {
  if (activeFeedMode !== "snapshot") {
    return;
  }

  if (snapshotTimerId !== null) {
    window.clearTimeout(snapshotTimerId);
  }

  snapshotTimerId = window.setTimeout(() => {
    requestSnapshotFrame();
  }, delay);
}

function requestSnapshotFrame() {
  if (!cameraFeed || activeFeedMode !== "snapshot" || snapshotInFlight) {
    return;
  }

  snapshotInFlight = true;
  const separator = latestFrameUrl.includes("?") ? "&" : "?";
  setFeedSource(`${latestFrameUrl}${separator}t=${Date.now()}`);
}

function enableSnapshotMode() {
  if (activeFeedMode === "snapshot") {
    scheduleSnapshotTick(0);
    return;
  }

  clearFeedTimers();
  activeFeedMode = "snapshot";
  snapshotInFlight = false;
  hasFeedLoaded = false;
  requestSnapshotFrame();
}

function enableStreamMode(streamUrl) {
  if (!cameraFeed) {
    return;
  }

  clearFeedTimers();
  activeFeedMode = "stream";
  snapshotInFlight = false;
  hasFeedLoaded = false;
  setFeedSource(streamUrl);

  streamStartupTimerId = window.setTimeout(() => {
    if (!hasFeedLoaded && activeFeedMode === "stream" && isActiveState(activeSessionState)) {
      enableSnapshotMode();
    }
  }, STREAM_START_TIMEOUT_MS);
}

function formatCount(value) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "--";
  }

  return value > 99 ? String(value) : String(value).padStart(2, "0");
}

function applyDisconnectedState(message = OFFLINE_MESSAGE) {
  if (!hasDetectorUI) {
    return;
  }

  if (cameraCard) {
    cameraCard.dataset.live = "inactive";
  }

  setText(cameraStatusPill, "Offline");
  setText(cameraState, "Backend Offline");
  setText(cameraCaption, message);
  setText(cameraNote, "Live monitoring system waiting for a backend session.");
  setText(cameraBadge, "Backend Link Required");
  setText(modeValue, "API unavailable");
  setText(backendValue, "Run webapp.py");
  setText(eventValue, "--");
  setText(monitoringStat, "Backend offline");
  setText(detectionStat, "No live session");
  setText(deploymentStat, "Camera 0");

  resetFeedTransport();
  setFeedVisibility(false);
  setButtonState({ startDisabled: requestInFlight, stopDisabled: true });
}

function buildCaption(status) {
  const state = normalizeState(status.state);

  if (state === "error") {
    return status.error || "The detector backend hit an error while preparing the live session.";
  }

  if (state === "starting") {
    return "Loading models and opening the camera feed for live inference.";
  }

  if (state === "stopping") {
    return "Finishing the active loop and releasing the camera cleanly.";
  }

  if (state === "running") {
    const labels = Array.isArray(status.latest_labels) ? status.latest_labels : [];
    if (labels.length > 0) {
      return `Latest frame: ${labels.join(", ")} detected across ${status.current_detections} live event(s).`;
    }

    return "Live feed active. Scanning for oil and plastic waste events in real time.";
  }

  if (status.has_frame) {
    return "Last annotated frame preserved. Start Detection to resume the live backend session.";
  }

  return "Start the detector to connect the webcam and begin live inference.";
}

function applyStatus(status) {
  if (!status || !hasDetectorUI) {
    return;
  }

  const state = normalizeState(status.state);
  const active = isActiveState(state);
  const hasFrame = Boolean(status.has_frame);
  const totalDetections = typeof status.total_detections === "number" ? status.total_detections : 0;
  const fps = typeof status.fps === "number" ? status.fps : 0;
  const deviceLabel = status.device_label || "Backend ready";
  const cameraIndex = typeof status.camera === "number" ? status.camera : 0;
  activeSessionState = state;
  latestFrameUrl = `${API_BASE}${status.frame_url || "/api/frame"}`;

  if (cameraCard) {
    cameraCard.dataset.live = active ? "active" : "inactive";
  }

  setText(
    cameraStatusPill,
    state === "running"
      ? "Monitoring"
      : state === "starting"
        ? "Starting"
        : state === "stopping"
          ? "Stopping"
          : state === "error"
            ? "Error"
            : "Standby",
  );
  setText(
    cameraState,
    state === "running"
      ? "Camera Active"
      : state === "starting"
        ? "Initializing Session"
        : state === "stopping"
          ? "Stopping Session"
          : state === "error"
            ? "Session Unavailable"
            : "Camera Inactive",
  );
  setText(cameraCaption, buildCaption(status));
  setText(cameraNote, status.log_path ? `Session log online: ${status.log_path}` : "Live monitoring system ready.");
  setText(
    cameraBadge,
    state === "running"
      ? "Backend Session Live"
      : state === "starting"
        ? "Preparing Models"
        : state === "error"
          ? "Backend Error"
          : "Vision Port Ready",
  );
  setText(modeValue, state.toUpperCase());
  setText(backendValue, deviceLabel);
  setText(eventValue, formatCount(totalDetections));
  setText(
    monitoringStat,
    state === "running" ? `${fps.toFixed(1)} FPS live` : state === "starting" ? "Session arming" : "Backend ready",
  );
  setText(detectionStat, `${totalDetections} detections logged`);
  setText(deploymentStat, `${String(deviceLabel).toUpperCase()} · C${cameraIndex}`);

  if (active) {
    const streamUrl = `${API_BASE}${status.stream_url || "/api/stream"}`;
    if (activeFeedMode === "idle") {
      enableStreamMode(streamUrl);
    } else if (activeFeedMode === "stream" && activeFeedSource !== streamUrl) {
      enableStreamMode(streamUrl);
    } else if (activeFeedMode === "snapshot") {
      scheduleSnapshotTick(0);
    }
  } else if (hasFrame && status.frame_url) {
    if (activeFeedMode !== "snapshot") {
      enableSnapshotMode();
    } else {
      scheduleSnapshotTick(0);
    }
  } else {
    resetFeedTransport();
  }

  setFeedVisibility(hasFrame);
  setButtonState({
    startDisabled: requestInFlight || active,
    stopDisabled: requestInFlight || !active,
  });
}

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    const fallbackMessage = `Request failed with ${response.status}`;
    let payload = null;

    try {
      payload = await response.json();
    } catch (error) {
      payload = null;
    }

    throw new Error((payload && payload.error) || fallbackMessage);
  }

  return response.json();
}

async function pollStatus() {
  if (!hasDetectorUI || pollInFlight) {
    return;
  }

  pollInFlight = true;

  try {
    const status = await requestJson("/api/status");
    applyStatus(status);
  } catch (error) {
    applyDisconnectedState(error.message || OFFLINE_MESSAGE);
  } finally {
    pollInFlight = false;
  }
}

async function handleSessionAction(path) {
  if (!hasDetectorUI || requestInFlight) {
    return;
  }

  requestInFlight = true;
  setButtonState({ startDisabled: true, stopDisabled: true });

  try {
    const status = await requestJson(path, {
      method: "POST",
    });
    applyStatus(status);
  } catch (error) {
    applyDisconnectedState(error.message || OFFLINE_MESSAGE);
  } finally {
    requestInFlight = false;
    await pollStatus();
  }
}

function initDetectorPage() {
  if (!hasDetectorUI) {
    return;
  }

  applyDisconnectedState();
  void pollStatus();
  statusTimerId = window.setInterval(() => {
    void pollStatus();
  }, STATUS_POLL_INTERVAL_MS);
}

window.addEventListener("scroll", toggleScrolledNav, { passive: true });
window.addEventListener("load", () => {
  setYear();
  toggleScrolledNav();
  initRevealObserver();
  initSectionSpy();
  initDetectorPage();
});

if (startButton) {
  startButton.addEventListener("click", () => {
    void handleSessionAction("/api/start");
  });
}

if (stopButton) {
  stopButton.addEventListener("click", () => {
    void handleSessionAction("/api/stop");
  });
}

if (cameraFeed) {
  cameraFeed.addEventListener("load", () => {
    hasFeedLoaded = true;
    snapshotInFlight = false;
    setFeedVisibility(true);

    if (activeFeedMode === "snapshot" && isActiveState(activeSessionState)) {
      scheduleSnapshotTick();
    }
  });

  cameraFeed.addEventListener("error", () => {
    snapshotInFlight = false;

    if (activeFeedMode === "stream" && isActiveState(activeSessionState)) {
      enableSnapshotMode();
      return;
    }

    if (activeFeedMode === "snapshot" && isActiveState(activeSessionState)) {
      scheduleSnapshotTick(180);
    }
  });
}

window.addEventListener("beforeunload", () => {
  if (statusTimerId !== null) {
    window.clearInterval(statusTimerId);
  }

  clearFeedTimers();
});

if (typeof reducedMotionQuery.addEventListener === "function") {
  reducedMotionQuery.addEventListener("change", handleReducedMotionChange);
} else if (typeof reducedMotionQuery.addListener === "function") {
  reducedMotionQuery.addListener(handleReducedMotionChange);
}
