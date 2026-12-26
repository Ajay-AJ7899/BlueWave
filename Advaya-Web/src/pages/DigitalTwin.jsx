import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Camera,
  ChevronDown,
  Cpu,
  Fish,
  Flame,
  Navigation,
  ShieldAlert,
  Waves,
} from 'lucide-react';
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Polygon,
  Polyline,
  TileLayer,
  Tooltip,
} from 'react-leaflet';
import SplineBackdrop from '../components/SplineBackdrop';
import TopLevelTabs from '../components/TopLevelTabs';
import AnalyticsPanel from '../components/digitalTwin/AnalyticsPanel';
import FocusController from '../components/digitalTwin/FocusController';
import TopBar from '../components/digitalTwin/TopBar';
import TrendChart from '../components/digitalTwin/TrendChart';
import {
  fetchNearbyVessels,
  fetchOceanConditions,
  requestShipRedirect,
} from '../services/api';
import { heatZones, riskFilters, vesselSeeds, vesselTypes } from './digitalTwinData';
import {
  buildVectorIcon,
  buildShipIcon,
  formatAverage,
  formatCoordinate,
  getDistance,
  getRiskColor,
  resolveLocationInput,
} from './digitalTwinUtils';

const radiusOptions = [5, 10, 50, 100, 250, 500];
const severityOptions = ['low', 'medium', 'high'];
const OVERFISHING_THRESHOLD = 3;
const DENSITY_CLUSTER_RADIUS_KM = 40;
const HIGH_TRAFFIC_DENSITY_THRESHOLD = 0.00075;
const defaultCenter = {
  lat: vesselSeeds[0].position[0],
  lon: vesselSeeds[0].position[1],
  label: vesselSeeds[0].name,
};

const severityConfig = {
  low: { radius: 9000, color: '#fb7185', opacity: 0.18 },
  medium: { radius: 14000, color: '#f43f5e', opacity: 0.24 },
  high: { radius: 22000, color: '#e11d48', opacity: 0.32 },
};

function toCardinalDirection(direction = 0) {
  const normalized = ((direction % 360) + 360) % 360;

  if (normalized >= 45 && normalized < 135) {
    return 'east';
  }
  if (normalized >= 135 && normalized < 225) {
    return 'south';
  }
  if (normalized >= 225 && normalized < 315) {
    return 'west';
  }
  return 'north';
}

function buildProjectedRoute(vessel) {
  const recentPath = Array.isArray(vessel.trail) && vessel.trail.length >= 2 ? vessel.trail.slice(-4) : [vessel.position];
  return recentPath.map((point) => [point[0], point[1]]);
}

function clampPercentage(value) {
  return Math.max(0, Math.min(100, Number(value.toFixed(1))));
}

function getAngularDifference(left = 0, right = 0) {
  const diff = Math.abs((((left - right) % 360) + 540) % 360 - 180);
  return diff;
}

function getPathDistanceKm(path = []) {
  if (!Array.isArray(path) || path.length < 2) {
    return 0;
  }

  return path.slice(1).reduce((sum, point, index) => {
    const previousPoint = path[index];
    return sum + getDistance(previousPoint[0], previousPoint[1], point[0], point[1]);
  }, 0);
}

function rollSeries(series = [], nextValue) {
  const nextSeries = [...series.slice(-6), Number(nextValue.toFixed(1))];
  return nextSeries;
}

function blendValue(current, target, factor = 0.16) {
  return current + (target - current) * factor;
}

function buildOperatingZone(center) {
  return {
    latMin: center.lat - 0.62,
    latMax: center.lat + 0.62,
    lonMin: center.lon - 0.9,
    lonMax: center.lon + 0.9,
  };
}

function createSyntheticVessel(center, template, index) {
  const offsetPatterns = [
    { lat: 0.08, lon: -0.14, heading: 46, type: 'Cargo' },
    { lat: -0.06, lon: 0.11, heading: 118, type: 'Tanker' },
    { lat: 0.12, lon: 0.2, heading: 202, type: 'Fishing' },
    { lat: -0.16, lon: -0.18, heading: 310, type: 'Cargo' },
  ];
  const offset = offsetPatterns[index % offsetPatterns.length];
  const position = [
    Number((center.lat + offset.lat).toFixed(4)),
    Number((center.lon + offset.lon).toFixed(4)),
  ];

  return {
    id: `sim-${index + 1}`,
    name: template?.name || `Twin Vessel ${index + 1}`,
    mmsi: template?.mmsi || `9000000${index + 1}`,
    type: template?.type || offset.type,
    speed: template?.speed || 12 + index * 1.7,
    heading: template?.heading || offset.heading,
    riskScore: template?.riskScore || 28 + index * 13,
    updatedAt: 'Live now',
    position,
    trail: [
      [position[0] - 0.1, position[1] - 0.18],
      [position[0] - 0.06, position[1] - 0.1],
      [position[0] - 0.03, position[1] - 0.04],
      position,
    ],
    operatingZone: buildOperatingZone(center),
    speedTrend: template?.speedTrend || [12, 12.4, 12.9, 13.4, 13.8, 14.1, 14.3],
    riskTrend: template?.riskTrend || [24, 26, 28, 31, 34, 36, 38],
    densityTrend: template?.densityTrend || [48, 51, 54, 56, 58, 61, 63],
    source: 'simulation',
  };
}

function normalizeVesselRecord(vessel, center, index) {
  const position = vessel.position || [vessel.lat, vessel.lon];
  const safePosition = Array.isArray(position) && position.length === 2 ? position : [center.lat, center.lon];
  const riskScore = Number(
    vessel.riskScore ??
      Math.min(92, Math.max(18, (vessel.speed || 10) * 1.8 + (index % 3) * 9 + 12)),
  );

  return {
    id: vessel.id || `vessel-${index + 1}`,
    name: vessel.name || `AIS Vessel ${index + 1}`,
    mmsi: String(vessel.mmsi || `5000000${index + 1}`),
    type: vessel.type || vessel.vessel_type || 'Cargo',
    speed: Number((vessel.speed || 10.8).toFixed(1)),
    heading: Number((vessel.heading || 90).toFixed(0)),
    riskScore,
    updatedAt: vessel.updatedAt || 'Live now',
    position: [Number(safePosition[0]), Number(safePosition[1])],
    trail:
      vessel.trail && vessel.trail.length >= 3
        ? vessel.trail
        : [
            [safePosition[0] - 0.08, safePosition[1] - 0.15],
            [safePosition[0] - 0.03, safePosition[1] - 0.06],
            [safePosition[0], safePosition[1]],
          ],
    operatingZone: vessel.operatingZone || buildOperatingZone(center),
    speedTrend: vessel.speedTrend || [9.6, 10.2, 11.1, 11.8, 12.2, 12.6, Number((vessel.speed || 10.8).toFixed(1))],
    riskTrend: vessel.riskTrend || [22, 26, 29, 33, 36, 39, riskScore],
    densityTrend: vessel.densityTrend || [42, 46, 48, 51, 54, 57, 59],
    source: vessel.source || 'live',
  };
}

function ensureBelievableTraffic(vessels, center) {
  const normalized = vessels.map((vessel, index) => normalizeVesselRecord(vessel, center, index));

  if (normalized.length >= 4) {
    return normalized;
  }

  const supplemental = vesselSeeds
    .slice(0, 4)
    .map((template, index) => createSyntheticVessel(center, template, index))
    .filter((candidate) => !normalized.some((existing) => existing.id === candidate.id));

  return [...normalized, ...supplemental].slice(0, 6);
}

function advanceVessel(vessel, spill, currentVector) {
  const headingRad = ((vessel.heading - 90) * Math.PI) / 180;
  const kmStep = Math.max(0.05, vessel.speed * 0.006);
  const latStep = (Math.cos(headingRad) * kmStep) / 111;
  const lonStep =
    (Math.sin(headingRad) * kmStep) /
    (111 * Math.max(0.35, Math.cos((vessel.position[0] * Math.PI) / 180)));

  let nextLat = vessel.position[0] + latStep;
  let nextLon = vessel.position[1] + lonStep;
  let nextHeading = vessel.heading + (Math.random() * 8 - 4);

  if (nextLat < vessel.operatingZone.latMin || nextLat > vessel.operatingZone.latMax) {
    nextHeading = (180 - nextHeading + 360) % 360;
    nextLat = Math.min(vessel.operatingZone.latMax, Math.max(vessel.operatingZone.latMin, nextLat));
  }

  if (nextLon < vessel.operatingZone.lonMin || nextLon > vessel.operatingZone.lonMax) {
    nextHeading = (360 - nextHeading + 360) % 360;
    nextLon = Math.min(vessel.operatingZone.lonMax, Math.max(vessel.operatingZone.lonMin, nextLon));
  }

  const pollutionDistance = getDistance(nextLat, nextLon, spill.lat, spill.lon);
  const currentInfluence = currentVector ? getAngularDifference(currentVector.direction, nextHeading) : 48;
  const nextRisk = clampPercentage(
    blendValue(
      vessel.riskScore,
      22 + Math.max(0, 64 - pollutionDistance * 3.8) + (180 - currentInfluence) * 0.12,
      0.22,
    ),
  );
  const nextSpeed = Number(
    blendValue(vessel.speed, Math.max(7.5, Math.min(24, vessel.speed + (Math.random() * 1.2 - 0.6))), 0.42).toFixed(1),
  );

  return {
    ...vessel,
    speed: nextSpeed,
    heading: Number(((nextHeading % 360) + 360).toFixed(0)) % 360,
    riskScore: nextRisk,
    updatedAt: 'Live now',
    position: [Number(nextLat.toFixed(4)), Number(nextLon.toFixed(4))],
    trail: [...vessel.trail.slice(-9), [Number(nextLat.toFixed(4)), Number(nextLon.toFixed(4))]],
    speedTrend: rollSeries(vessel.speedTrend, nextSpeed),
    riskTrend: rollSeries(vessel.riskTrend, nextRisk),
    densityTrend: rollSeries(vessel.densityTrend, vessel.densityTrend.at(-1) + (Math.random() * 6 - 3)),
  };
}

function driftSpillState(spill, currentVector, windSpeed = 0) {
  const driftDirection = ((currentVector?.direction ?? 118) - 90) * (Math.PI / 180);
  const driftDistanceKm = 0.09 + (currentVector?.speed ?? 0.8) * 0.03 + windSpeed * 0.005;
  const latShift = (Math.cos(driftDirection) * driftDistanceKm) / 111;
  const lonShift =
    (Math.sin(driftDirection) * driftDistanceKm) /
    (111 * Math.max(0.35, Math.cos((spill.lat * Math.PI) / 180)));

  return {
    ...spill,
    lat: Number((spill.lat + latShift).toFixed(4)),
    lon: Number((spill.lon + lonShift).toFixed(4)),
    radius: Number(Math.min(28000, spill.radius + 120).toFixed(0)),
    severity: clampPercentage(spill.severity + 1.8),
  };
}

function getDangerReason(vessel, spill, overfishingDetected, highTrafficZone, currentVector) {
  const spillDistance = getDistance(vessel.position[0], vessel.position[1], spill.lat, spill.lon);
  if (spillDistance <= spill.radius / 1000 + 12) {
    return 'spill zone';
  }
  if (highTrafficZone && getDistance(vessel.position[0], vessel.position[1], highTrafficZone.center[0], highTrafficZone.center[1]) <= 26) {
    return 'high traffic';
  }
  if (overfishingDetected && vessel.type === 'Fishing') {
    return 'overfishing cluster';
  }
  if (currentVector && getAngularDifference(currentVector.direction, vessel.heading) < 42) {
    return 'current danger zone';
  }
  return null;
}

function buildLiveReroute(vessel, reason) {
  const originalPathPoints = buildProjectedRoute(vessel);
  const currentPoint = originalPathPoints.at(-1) || vessel.position;
  const detourPoint = [
    Number((currentPoint[0] + 0.12).toFixed(4)),
    Number((currentPoint[1] + 0.16).toFixed(4)),
  ];
  const exitPoint = [
    Number((detourPoint[0] + 0.08).toFixed(4)),
    Number((detourPoint[1] + 0.18).toFixed(4)),
  ];

  return {
    vesselId: vessel.id,
    originalPathPoints,
    recommendedPathPoints: [...originalPathPoints.slice(0, -1), detourPoint, exitPoint],
    message: `AI reroute applied to avoid ${reason}.`,
    label: 'AI reroute applied',
  };
}

function createAlertEvent(id, level, title, detail) {
  return {
    id,
    level,
    title,
    detail,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  };
}

function DigitalTwin({ onBackHome, onOpenDashboard, onOpenDigitalTwin }) {
  const [vessels, setVessels] = useState(vesselSeeds);
  const [locationInput, setLocationInput] = useState(
    `${defaultCenter.lat.toFixed(2)},${defaultCenter.lon.toFixed(2)}`,
  );
  const [radiusKm, setRadiusKm] = useState(50);
  const [typeFilter, setTypeFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [liveMode, setLiveMode] = useState(true);
  const [selectedVesselId, setSelectedVesselId] = useState(vesselSeeds[0].id);
  const [graphOpen, setGraphOpen] = useState(true);
  const [toastMessage, setToastMessage] = useState('');
  const [liveAlerts, setLiveAlerts] = useState([]);
  const [geoError, setGeoError] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isFetchingVessels, setIsFetchingVessels] = useState(false);
  const [isSubmittingZone, setIsSubmittingZone] = useState(false);
  const [oceanConditions, setOceanConditions] = useState(null);
  const [customPollutionZones, setCustomPollutionZones] = useState([]);
  const [rerouteOverlays, setRerouteOverlays] = useState([]);
  const [liveRerouteOverlays, setLiveRerouteOverlays] = useState([]);
  const [feedIndex, setFeedIndex] = useState(0);
  const [clockTick, setClockTick] = useState(Date.now());
  const [lastSyncAt, setLastSyncAt] = useState(Date.now());
  const [spillState, setSpillState] = useState({
    lat: defaultCenter.lat + 0.11,
    lon: defaultCenter.lon + 0.18,
    radius: 18000,
    severity: 64,
  });
  const [pollutionForm, setPollutionForm] = useState({
    lat: defaultCenter.lat.toFixed(2),
    lon: defaultCenter.lon.toFixed(2),
    severity: 'high',
  });
  const [appliedFilter, setAppliedFilter] = useState({
    center: defaultCenter,
    radius: 50,
  });
  const [mapCenter, setMapCenter] = useState([defaultCenter.lat, defaultCenter.lon]);
  const [mapZoom, setMapZoom] = useState(8);

  const filteredVessels = useMemo(
    () =>
      vessels.filter((vessel) => {
        const typeMatch = typeFilter === 'all' || vessel.type === typeFilter;
        const riskMatch =
          riskFilter === 'all' ||
          (riskFilter === 'green' && vessel.riskScore < 40) ||
          (riskFilter === 'yellow' && vessel.riskScore >= 40 && vessel.riskScore < 70) ||
          (riskFilter === 'red' && vessel.riskScore >= 70);
        const radiusMatch =
          getDistance(
            appliedFilter.center.lat,
            appliedFilter.center.lon,
            vessel.position[0],
            vessel.position[1],
          ) < appliedFilter.radius;

        return typeMatch && riskMatch && radiusMatch;
      }),
    [appliedFilter, riskFilter, typeFilter, vessels],
  );

  const visibleHeatZones = useMemo(
    () =>
      heatZones.filter(
        (zone) =>
          getDistance(
            appliedFilter.center.lat,
            appliedFilter.center.lon,
            zone.center[0],
            zone.center[1],
          ) <
          appliedFilter.radius + zone.radius / 1000,
      ),
    [appliedFilter],
  );

  const visibleCustomZones = useMemo(
    () =>
      customPollutionZones.filter(
        (zone) =>
          getDistance(
            appliedFilter.center.lat,
            appliedFilter.center.lon,
            zone.center[0],
            zone.center[1],
          ) <
          appliedFilter.radius + zone.radius / 1000,
      ),
    [appliedFilter, customPollutionZones],
  );

  const visibleSelectedVessel = useMemo(
    () => filteredVessels.find((vessel) => vessel.id === selectedVesselId) || null,
    [filteredVessels, selectedVesselId],
  );

  const fishingVesselsInRadius = useMemo(
    () => filteredVessels.filter((vessel) => vessel.type === 'Fishing'),
    [filteredVessels],
  );

  const overfishingDetected = fishingVesselsInRadius.length > OVERFISHING_THRESHOLD;

  const densityHeatmap = useMemo(
    () =>
      filteredVessels.map((vessel) => {
        const nearbyCount = filteredVessels.filter(
          (candidate) =>
            getDistance(
              vessel.position[0],
              vessel.position[1],
              candidate.position[0],
              candidate.position[1],
            ) <= DENSITY_CLUSTER_RADIUS_KM,
        ).length;
        const localArea = Math.PI * DENSITY_CLUSTER_RADIUS_KM * DENSITY_CLUSTER_RADIUS_KM;
        const density = nearbyCount / localArea;

        let color = '#facc15';
        if (density >= HIGH_TRAFFIC_DENSITY_THRESHOLD * 1.8) {
          color = '#ef4444';
        } else if (density >= HIGH_TRAFFIC_DENSITY_THRESHOLD) {
          color = '#f97316';
        }

        return {
          id: `${vessel.id}-density`,
          center: vessel.position,
          radius: 11000 + nearbyCount * 2800,
          opacity: Math.min(0.36, 0.1 + density * 260),
          color,
          density,
          nearbyCount,
        };
      }),
    [filteredVessels],
  );

  const highTrafficZone = useMemo(() => {
    const sortedZones = [...densityHeatmap].sort((left, right) => right.density - left.density);
    const topZone = sortedZones[0];

    if (!topZone || topZone.density < HIGH_TRAFFIC_DENSITY_THRESHOLD) {
      return null;
    }

    return topZone;
  }, [densityHeatmap]);

  const highRiskAlert = useMemo(() => {
    const reasons = [];

    if (visibleSelectedVessel) {
      const pollutionNearby = [...visibleHeatZones, ...visibleCustomZones].some((zone) => {
        const zoneReachKm = zone.radius / 1000 + 18;
        return (
          getDistance(
            visibleSelectedVessel.position[0],
            visibleSelectedVessel.position[1],
            zone.center[0],
            zone.center[1],
          ) <= zoneReachKm
        );
      });

      if (pollutionNearby) {
        reasons.push('pollution nearby');
      }
    }

    if (overfishingDetected) {
      reasons.push('overfishing detected');
    }

    if (highTrafficZone) {
      reasons.push('high traffic');
    }

    return {
      active: reasons.length > 0,
      reasons,
    };
  }, [
    highTrafficZone,
    overfishingDetected,
    visibleCustomZones,
    visibleHeatZones,
    visibleSelectedVessel,
  ]);

  const autoDangerShips = useMemo(() => {
    const currentVector = oceanConditions?.current_vectors?.[0];

    return filteredVessels
      .map((vessel) => ({
        vessel,
        reason: getDangerReason(vessel, spillState, overfishingDetected, highTrafficZone, currentVector),
      }))
      .filter((entry) => entry.reason)
      .slice(0, 2);
  }, [filteredVessels, highTrafficZone, oceanConditions, overfishingDetected, spillState]);

  const rerouteOverlayByVessel = useMemo(
    () => Object.fromEntries(rerouteOverlays.map((overlay) => [overlay.vesselId, overlay])),
    [rerouteOverlays],
  );

  const activeRerouteOverlays = useMemo(() => {
    const merged = [...liveRerouteOverlays, ...rerouteOverlays];
    return merged.filter(
      (overlay, index) =>
        merged.findIndex((candidate) => candidate.vesselId === overlay.vesselId) === index,
    );
  }, [liveRerouteOverlays, rerouteOverlays]);

  const activeRerouteOverlayByVessel = useMemo(
    () => Object.fromEntries(activeRerouteOverlays.map((overlay) => [overlay.vesselId, overlay])),
    [activeRerouteOverlays],
  );

  const trafficFeedKpis = useMemo(
    () => ({
      vesselCount: filteredVessels.length,
      liveAlerts: liveAlerts.length,
      pollutionSeverity: Math.round(spillState.severity),
      driftRadiusKm: Number((spillState.radius / 1000).toFixed(1)),
    }),
    [filteredVessels.length, liveAlerts.length, spillState.radius, spillState.severity],
  );

  const cameraFeeds = useMemo(
    () => [
      {
        id: 'cam-cadiz',
        label: 'Port of Cadiz',
        region: 'Harbor camera alpha',
        position: [appliedFilter.center.lat + 0.05, appliedFilter.center.lon - 0.08],
      },
      {
        id: 'cam-strait',
        label: 'Strait Watch',
        region: 'Coastal traffic lens',
        position: [appliedFilter.center.lat - 0.07, appliedFilter.center.lon + 0.13],
      },
      {
        id: 'cam-terminal',
        label: 'Terminal East',
        region: 'Berth-side camera',
        position: [appliedFilter.center.lat + 0.14, appliedFilter.center.lon + 0.06],
      },
    ],
    [appliedFilter.center.lat, appliedFilter.center.lon],
  );

  const activeCameraFeed = cameraFeeds[feedIndex % cameraFeeds.length];

  const cameraFusion = useMemo(() => {
    if (!activeCameraFeed || filteredVessels.length === 0) {
      return null;
    }

    const nearest = [...filteredVessels]
      .map((vessel) => ({
        vessel,
        distance: getDistance(
          activeCameraFeed.position[0],
          activeCameraFeed.position[1],
          vessel.position[0],
          vessel.position[1],
        ),
      }))
      .sort((left, right) => left.distance - right.distance)[0];

    if (!nearest) {
      return null;
    }

    const confidence = clampPercentage(96 - nearest.distance * 7 - Math.abs(nearest.vessel.speed - 14) * 0.8);
    return {
      feed: activeCameraFeed,
      vessel: nearest.vessel,
      confidence,
      detectedType: nearest.vessel.type,
    };
  }, [activeCameraFeed, filteredVessels]);

  const selectedVesselMetrics = useMemo(() => {
    if (!visibleSelectedVessel) {
      return null;
    }

    const pollutionZones = [...visibleHeatZones, ...visibleCustomZones];
    const nearestPollutionDistance = pollutionZones.length
      ? Math.min(
          ...pollutionZones.map((zone) =>
            Math.max(
              0,
              getDistance(
                visibleSelectedVessel.position[0],
                visibleSelectedVessel.position[1],
                zone.center[0],
                zone.center[1],
              ) - zone.radius / 1000,
            ),
          ),
        )
      : appliedFilter.radius;

    const pollutionPressure =
      pollutionZones.length === 0
        ? 18
        : clampPercentage(100 - (nearestPollutionDistance / Math.max(appliedFilter.radius, 1)) * 100);
    const pollutionRisk = clampPercentage(visibleSelectedVessel.riskScore * 0.6 + pollutionPressure * 0.4);

    const emissionTypeBias = {
      Cargo: 42,
      Tanker: 58,
      Fishing: 34,
    };
    const emissionRisk = clampPercentage(
      (emissionTypeBias[visibleSelectedVessel.type] || 38) +
        visibleSelectedVessel.speed * 2.25 +
        visibleSelectedVessel.riskScore * 0.12,
    );

    const windVector = oceanConditions?.wind_vectors?.[0];
    const currentVector = oceanConditions?.current_vectors?.[0];
    const windAngleDiff = getAngularDifference(
      windVector?.direction ?? 0,
      visibleSelectedVessel.heading ?? 0,
    );
    const currentAngleDiff = getAngularDifference(
      currentVector?.direction ?? 0,
      visibleSelectedVessel.heading ?? 0,
    );
    const windImpact = clampPercentage(
      (oceanConditions?.wind_speed ?? 0) * 4.8 + (windAngleDiff / 180) * 34,
    );
    const currentImpact = clampPercentage(
      (currentVector?.speed ?? 0) * 18 + (currentAngleDiff / 180) * 42,
    );

    const rerouteOverlay = activeRerouteOverlayByVessel[visibleSelectedVessel.id];
    const originalPath = rerouteOverlay?.originalPathPoints || buildProjectedRoute(visibleSelectedVessel);
    const recommendedPath = rerouteOverlay?.recommendedPathPoints || originalPath;
    const originalDistance = getPathDistanceKm(originalPath);
    const recommendedDistance = getPathDistanceKm(recommendedPath);
    const deviationPct =
      originalDistance > 0
        ? clampPercentage((Math.abs(recommendedDistance - originalDistance) / originalDistance) * 100)
        : 0;
    const trendSpread =
      Math.max(...visibleSelectedVessel.speedTrend) - Math.min(...visibleSelectedVessel.speedTrend);
    const routeEfficiency = clampPercentage(
      94 -
        deviationPct * 1.2 -
        trendSpread * 2.4 -
        (rerouteOverlay ? 8 : 0) -
        currentImpact * 0.08 -
        windImpact * 0.05,
    );

    return {
      shipInfo: {
        speed: `${visibleSelectedVessel.speed} kn`,
        heading: `${visibleSelectedVessel.heading} deg`,
        type: visibleSelectedVessel.type,
        updatedAt: visibleSelectedVessel.updatedAt,
      },
      risk: {
        pollutionRisk,
        emissionRisk,
      },
      environment: {
        windImpact,
        currentImpact,
        windSource: oceanConditions?.wind_source || 'mock',
        currentSource: oceanConditions?.current_source || 'mock',
      },
      performance: {
        routeEfficiency,
        deviationPct,
      },
    };
  }, [
    appliedFilter.radius,
    oceanConditions,
    activeRerouteOverlayByVessel,
    visibleCustomZones,
    visibleHeatZones,
    visibleSelectedVessel,
  ]);

  const selectedTrendMetrics = useMemo(() => {
    if (!visibleSelectedVessel) {
      return null;
    }

    const routeEfficiencySeries = visibleSelectedVessel.riskTrend.map((riskValue, index) => {
      const speedValue = visibleSelectedVessel.speedTrend[index] ?? visibleSelectedVessel.speed;
      const densityValue = visibleSelectedVessel.densityTrend[index] ?? 0;
      const liveRoutePenalty = selectedVesselMetrics
        ? selectedVesselMetrics.performance.deviationPct * 0.22
        : 0;

      return clampPercentage(
        96 -
          riskValue * 0.38 -
          densityValue * 0.12 -
          speedValue * 0.45 -
          liveRoutePenalty,
      );
    });

    return {
      riskSeries: visibleSelectedVessel.riskTrend,
      routeEfficiencySeries,
      densitySeries: visibleSelectedVessel.densityTrend,
    };
  }, [selectedVesselMetrics, visibleSelectedVessel]);

  const spillBlobPoints = useMemo(() => {
    const radiusLat = (spillState.radius / 1000) / 111;
    const radiusLon =
      (spillState.radius / 1000) /
      (111 * Math.max(0.35, Math.cos((spillState.lat * Math.PI) / 180)));

    return Array.from({ length: 10 }, (_, index) => {
      const angle = (Math.PI * 2 * index) / 10;
      const wobble = 0.82 + ((index % 3) * 0.12);
      return [
        Number((spillState.lat + Math.sin(angle) * radiusLat * wobble).toFixed(4)),
        Number((spillState.lon + Math.cos(angle) * radiusLon * wobble).toFixed(4)),
      ];
    });
  }, [spillState.lat, spillState.lon, spillState.radius]);

  const syncAgeSeconds = Math.max(0, Math.round((clockTick - lastSyncAt) / 1000));

  useEffect(() => {
    if (filteredVessels.length > 0 && !filteredVessels.some((vessel) => vessel.id === selectedVesselId)) {
      setSelectedVesselId(filteredVessels[0].id);
    }
  }, [filteredVessels, selectedVesselId]);

  useEffect(() => {
    let isCancelled = false;

    const loadVessels = async () => {
      setIsFetchingVessels(true);
      try {
        const payload = await fetchNearbyVessels({
          lat: appliedFilter.center.lat,
          lon: appliedFilter.center.lon,
          radiusKm: appliedFilter.radius,
          vesselType: typeFilter,
          riskFilter,
        });

        if (!isCancelled) {
          setVessels(ensureBelievableTraffic(payload.vessels || [], appliedFilter.center));
          setLastSyncAt(Date.now());
        }
      } catch (error) {
        if (!isCancelled) {
          setVessels((current) => ensureBelievableTraffic(current.length ? current : vesselSeeds, appliedFilter.center));
          setToastMessage(error.message || 'Using last known vessel data.');
        }
      } finally {
        if (!isCancelled) {
          setIsFetchingVessels(false);
        }
      }
    };

    loadVessels();

    if (!liveMode) {
      return () => {
        isCancelled = true;
      };
    }

    const intervalId = window.setInterval(loadVessels, 5000);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
    };
  }, [appliedFilter, liveMode, riskFilter, typeFilter]);

  useEffect(() => {
    const intervalId = window.setInterval(() => setClockTick(Date.now()), 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!liveMode) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setVessels((current) =>
        ensureBelievableTraffic(current, appliedFilter.center).map((vessel) =>
          advanceVessel(vessel, spillState, oceanConditions?.current_vectors?.[0]),
        ),
      );
      setSpillState((current) =>
        driftSpillState(current, oceanConditions?.current_vectors?.[0], oceanConditions?.wind_speed ?? 0),
      );
      setLastSyncAt(Date.now());
    }, 1300);

    return () => window.clearInterval(intervalId);
  }, [appliedFilter.center, liveMode, oceanConditions, spillState]);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setFeedIndex((current) => current + 1);
    }, 6500);

    return () => window.clearInterval(intervalId);
  }, []);

  useEffect(() => {
    if (!toastMessage) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => setToastMessage(''), 2600);
    return () => window.clearTimeout(timeoutId);
  }, [toastMessage]);

  useEffect(() => {
    if (!highRiskAlert.active) {
      return undefined;
    }

    const message = `🚨 High Risk Detected${
      highRiskAlert.reasons.length ? `: ${highRiskAlert.reasons.join(', ')}` : ''
    }`;
    setToastMessage((current) => (current === message ? current : message));

    return undefined;
  }, [highRiskAlert]);

  useEffect(() => {
    setLiveRerouteOverlays(autoDangerShips.map(({ vessel, reason }) => buildLiveReroute(vessel, reason)));
  }, [autoDangerShips]);

  useEffect(() => {
    const nextAlerts = [];

    if (autoDangerShips.length > 0) {
      nextAlerts.push(
        createAlertEvent(
          `reroute-${autoDangerShips[0].vessel.id}`,
          'critical',
          'AI reroute applied',
          `${autoDangerShips[0].vessel.name} diverted around ${autoDangerShips[0].reason}.`,
        ),
      );
    }

    if (spillState.severity > 68) {
      nextAlerts.push(
        createAlertEvent(
          `spill-${Math.round(spillState.lat * 100)}`,
          'warning',
          'Spill expanding',
          `Oil spill drift now covers ${Math.round(spillState.radius / 1000)} km radius.`,
        ),
      );
    }

    if (overfishingDetected) {
      nextAlerts.push(
        createAlertEvent(
          `overfish-${fishingVesselsInRadius.length}`,
          'critical',
          'Possible overfishing detected',
          `${fishingVesselsInRadius.length} fishing vessels concentrated inside the monitored zone.`,
        ),
      );
    }

    if (highTrafficZone) {
      nextAlerts.push(
        createAlertEvent(
          `traffic-${Math.round(highTrafficZone.density * 10000)}`,
          'watch',
          'Traffic congestion',
          `Density spike at ${highTrafficZone.density.toFixed(4)} ships/km².`,
        ),
      );
    }

    if (visibleSelectedVessel && getDistance(visibleSelectedVessel.position[0], visibleSelectedVessel.position[1], spillState.lat, spillState.lon) < spillState.radius / 1000 + 18) {
      nextAlerts.push(
        createAlertEvent(
          `tanker-${visibleSelectedVessel.id}`,
          'critical',
          `${visibleSelectedVessel.type} near spill`,
          `${visibleSelectedVessel.name} entered spill proximity and is under active watch.`,
        ),
      );
    }

    setLiveAlerts((current) => {
      const merged = [...nextAlerts, ...current]
        .filter(
          (alert, index, source) =>
            source.findIndex((candidate) => candidate.id === alert.id) === index,
        )
        .slice(0, 6);
      return merged;
    });
  }, [
    autoDangerShips,
    fishingVesselsInRadius.length,
    highTrafficZone,
    overfishingDetected,
    spillState.lat,
    spillState.lon,
    spillState.radius,
    spillState.severity,
    visibleSelectedVessel,
  ]);

  useEffect(() => {
    let isCancelled = false;

    const loadOceanConditions = async () => {
      try {
        const payload = await fetchOceanConditions({
          lat: appliedFilter.center.lat,
          lon: appliedFilter.center.lon,
          radiusKm: appliedFilter.radius,
        });

        if (!isCancelled) {
          setOceanConditions(payload);
        }
      } catch (error) {
        if (!isCancelled) {
          setToastMessage(error.message || 'Ocean overlay unavailable. Showing previous state.');
        }
      }
    };

    loadOceanConditions();

    if (!liveMode) {
      return () => {
        isCancelled = true;
      };
    }

    const intervalId = window.setInterval(loadOceanConditions, 10000);

    return () => {
      isCancelled = true;
      window.clearInterval(intervalId);
    };
  }, [appliedFilter, liveMode]);

  const totalShips = filteredVessels.length;
  const highRiskShips = filteredVessels.filter((vessel) => vessel.riskScore >= 70).length;
  const activeAlerts = filteredVessels.filter((vessel) => vessel.riskScore >= 75).length;
  const averageSpeed =
    filteredVessels.length > 0
      ? formatAverage(
          filteredVessels.reduce((sum, vessel) => sum + vessel.speed, 0) / filteredVessels.length,
        )
      : '0.0';

  const infoLabel =
    totalShips > 0
      ? `Showing data within ${appliedFilter.radius} km of ${appliedFilter.center.label}`
      : `Showing data within ${appliedFilter.radius} km`;

  const handleLocationSearch = async () => {
    setGeoError('');
    setIsSearching(true);

    try {
      const resolvedCenter = await resolveLocationInput(locationInput);
      setAppliedFilter({
        center: resolvedCenter,
        radius: radiusKm,
      });
      setMapCenter([resolvedCenter.lat, resolvedCenter.lon]);
      setMapZoom(8);
      setToastMessage(`Showing vessels near ${resolvedCenter.label}.`);
    } catch (error) {
      setGeoError(error.message || 'Location lookup failed. Showing last known area.');
      setToastMessage('Using last known search area.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleRadiusChange = (nextRadius) => {
    setRadiusKm(nextRadius);
    setAppliedFilter((current) => ({
      ...current,
      radius: nextRadius,
    }));
  };

  const handlePollutionZoneSubmit = async (event) => {
    event.preventDefault();

    const lat = Number(pollutionForm.lat);
    const lon = Number(pollutionForm.lon);
    if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      setToastMessage('Enter valid pollution coordinates before creating a zone.');
      return;
    }

    const severity = pollutionForm.severity;
    const config = severityConfig[severity];
    const zone = {
      id: `user-zone-${Date.now()}`,
      center: [lat, lon],
      radius: config.radius,
      color: config.color,
      opacity: config.opacity,
      severity,
    };

    setIsSubmittingZone(true);
    setCustomPollutionZones((current) => [zone, ...current.slice(0, 5)]);

    if (filteredVessels.length === 0) {
      setToastMessage('Pollution zone added. No visible vessels available for route recalculation.');
      setIsSubmittingZone(false);
      return;
    }

    try {
      const currentDirection = toCardinalDirection(
        oceanConditions?.current_vectors?.[0]?.direction ?? visibleSelectedVessel?.heading ?? 0,
      );
      const responses = await Promise.all(
        filteredVessels.map(async (vessel) => {
          const response = await requestShipRedirect({
            ship_coordinates: vessel.position,
            planned_route: buildProjectedRoute(vessel),
            pollution_zone: {
              center: [lat, lon],
              radius_km: Math.max(3, Math.round(config.radius / 1000)),
            },
            current_direction: currentDirection,
            wind_speed: oceanConditions?.wind_speed ?? 0,
            wind_direction: oceanConditions?.wind_direction ?? 0,
          });

          return { vessel, response };
        }),
      );

      const activeOverlays = responses
        .filter(({ response }) => response.risk_detected)
        .map(({ vessel, response }) => ({
          vesselId: vessel.id,
          originalPathPoints: response.original_path_points || buildProjectedRoute(vessel),
          recommendedPathPoints: response.recommended_path_points || response.path_points || [],
          message: response.message,
          label: response.recommendation_label || 'AI Recommended Route',
        }));

      setRerouteOverlays(activeOverlays);

      if (activeOverlays.length > 0) {
        setToastMessage(`${activeOverlays.length} vessel routes updated with AI recommendations.`);
      } else {
        setToastMessage('Routes remain safe after the new pollution report.');
      }
    } catch (error) {
      setToastMessage(error.message || 'Route recalculation failed.');
    } finally {
      setIsSubmittingZone(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden text-slate-900">
      <SplineBackdrop />

      <div className="relative z-20 min-h-screen px-4 py-4 sm:px-6 lg:px-8">
        <header className="sticky top-0 z-40 mb-6 pt-0">
          <nav className="mx-auto flex max-w-7xl flex-col gap-4 rounded-[2rem] border border-white/55 bg-white/44 px-5 py-4 shadow-[0_18px_60px_rgba(128,153,197,0.12)] backdrop-blur-2xl lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-full border border-white/70 bg-white/65 shadow-[inset_0_1px_0_rgba(255,255,255,0.88),0_8px_24px_rgba(88,132,209,0.14)]">
                <Waves size={18} className="text-sky-600" />
              </div>
              <div>
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.42em] text-slate-500">
                  BioTwin X
                </p>
                <h1 className="text-lg font-semibold tracking-[-0.03em] text-slate-950">
                  Digital Twin
                </h1>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <TopLevelTabs
                items={[
                  { label: 'Dashboard', active: false, onClick: onOpenDashboard },
                  { label: 'Digital Twin', active: true, onClick: onOpenDigitalTwin },
                ]}
              />
              <div className="metric-pill">
                <Cpu size={13} className="mr-2 inline-block" />
                Vessel intelligence live
              </div>
              <button type="button" onClick={onBackHome} className="secondary-button px-5 py-2.5">
                <ArrowLeft size={15} />
                Back to overview
              </button>
            </div>
          </nav>
        </header>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="mx-auto max-w-7xl"
        >
          <TopBar
            locationInput={locationInput}
            onLocationInputChange={setLocationInput}
            onLocationInputKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                handleLocationSearch();
              }
            }}
            radiusKm={radiusKm}
            radiusOptions={radiusOptions}
            onRadiusChange={handleRadiusChange}
            onSearch={handleLocationSearch}
            typeFilter={typeFilter}
            vesselTypes={vesselTypes}
            onTypeFilterChange={setTypeFilter}
            riskFilter={riskFilter}
            riskFilters={riskFilters}
            onRiskFilterChange={setRiskFilter}
            liveMode={liveMode}
            onLiveModeChange={() => setLiveMode((current) => !current)}
            infoLabel={infoLabel}
            errorMessage={geoError}
            isSearching={isSearching}
          />
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.06, ease: 'easeOut' }}
          className="mx-auto mt-6 max-w-7xl"
        >
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_420px]">
            <div
              className="glass-card ambient-ring overflow-hidden rounded-[2rem]"
              style={{ minHeight: '820px' }}
            >
                <div className="flex items-center justify-between border-b border-white/60 bg-white/58 px-5 py-4 text-slate-950">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-600">
                      Vessel Intelligence Map
                    </p>
                    <h2 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-slate-950">
                      Maritime digital twin
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {isFetchingVessels ? (
                      <span className="rounded-full border border-sky-300/60 bg-white/80 px-3 py-1 font-semibold text-slate-950">
                        Refreshing
                      </span>
                    ) : null}
                    <span className="rounded-full border border-emerald-600 bg-emerald-500 px-3 py-1 font-semibold text-slate-950 shadow-[0_10px_20px_rgba(16,185,129,0.28)]">
                      Green: stable
                    </span>
                    <span className="rounded-full border border-amber-500 bg-amber-400 px-3 py-1 font-semibold text-slate-950 shadow-[0_10px_20px_rgba(251,191,36,0.28)]">
                      Yellow: watch
                    </span>
                    <span className="rounded-full border border-rose-600 bg-rose-500 px-3 py-1 font-semibold text-slate-950 shadow-[0_10px_20px_rgba(244,63,94,0.28)]">
                      Red: critical
                    </span>
                  </div>
                </div>

                <div
                  className="relative overflow-hidden bg-slate-950"
                  style={{ height: '760px', minHeight: '760px' }}
                >
                <MapContainer
                  center={mapCenter}
                  zoom={mapZoom}
                  minZoom={3}
                  zoomControl={false}
                  className="h-full w-full"
                  style={{ height: '760px', minHeight: '760px', width: '100%' }}
                >
                  <TileLayer
                    url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                    subdomains="abcd"
                    maxZoom={19}
                  />
                  <FocusController center={mapCenter} zoom={mapZoom} />
                  {densityHeatmap.map((zone) => (
                    <Circle
                      key={zone.id}
                      center={zone.center}
                      radius={zone.radius}
                      pathOptions={{
                        color: zone.color,
                        weight: 0,
                        fillColor: zone.color,
                        fillOpacity: zone.opacity,
                      }}
                    />
                  ))}
                  {highTrafficZone ? (
                    <Marker
                      position={highTrafficZone.center}
                      icon={buildVectorIcon(90, 'wind')}
                    >
                      <Tooltip
                        direction="top"
                        offset={[0, -12]}
                        className="map-tooltip"
                        permanent
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-rose-600">High Traffic Zone</p>
                          <p className="text-xs text-slate-600">
                            Density {highTrafficZone.density.toFixed(4)} ships/km²
                          </p>
                        </div>
                      </Tooltip>
                    </Marker>
                  ) : null}
                  {visibleHeatZones.map((zone) => (
                    <Circle
                      key={zone.id}
                      center={zone.center}
                      radius={zone.radius}
                      pathOptions={{
                        color: zone.color,
                        weight: 1,
                        fillColor: zone.color,
                        fillOpacity: zone.opacity,
                      }}
                    />
                  ))}
                  {overfishingDetected ? (
                    <Circle
                      center={[appliedFilter.center.lat, appliedFilter.center.lon]}
                      radius={appliedFilter.radius * 1000}
                      pathOptions={{
                        color: '#ef4444',
                        weight: 2.5,
                        fillColor: '#ef4444',
                        fillOpacity: 0.08,
                        dashArray: '10 8',
                      }}
                    />
                  ) : null}
                  {visibleCustomZones.map((zone) => (
                    <Circle
                      key={zone.id}
                      center={zone.center}
                      radius={zone.radius}
                      pathOptions={{
                        color: zone.color,
                        weight: 2,
                        fillColor: zone.color,
                        fillOpacity: zone.opacity,
                      }}
                    />
                  ))}
                  <Polygon
                    positions={spillBlobPoints}
                    pathOptions={{
                      color: '#fb7185',
                      weight: 2,
                      fillColor: '#dc2626',
                      fillOpacity: 0.24,
                    }}
                  />
                  <Circle
                    center={[spillState.lat, spillState.lon]}
                    radius={spillState.radius}
                    pathOptions={{
                      color: '#f97316',
                      weight: 2,
                      dashArray: '10 8',
                      fillColor: '#fb7185',
                      fillOpacity: 0.08,
                    }}
                  />
                  {[0, 1, 2].map((index) => (
                    <CircleMarker
                      key={`spill-core-${index}`}
                      center={[
                        Number((spillState.lat + index * 0.01).toFixed(4)),
                        Number((spillState.lon - index * 0.012).toFixed(4)),
                      ]}
                      radius={18 - index * 4}
                      pathOptions={{
                        stroke: false,
                        fillColor: '#fb7185',
                        fillOpacity: 0.28 - index * 0.07,
                      }}
                    />
                  ))}
                  <Marker
                    position={[spillState.lat, spillState.lon]}
                    icon={buildVectorIcon(90, 'current')}
                  >
                    <Tooltip direction="top" offset={[0, -12]} className="map-tooltip" permanent>
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-rose-600">Oil spill drift</p>
                        <p className="text-xs text-slate-600">
                          Severity {Math.round(spillState.severity)} • Radius {Math.round(spillState.radius / 1000)} km
                        </p>
                      </div>
                    </Tooltip>
                  </Marker>
                  {(oceanConditions?.current_vectors || []).map((flow) => (
                    <Polyline
                      key={flow.id}
                      positions={flow.positions}
                      pathOptions={{
                        color: '#22c55e',
                        weight: 3,
                        opacity: 0.75,
                        className: 'current-flow-path',
                      }}
                    />
                  ))}
                  {(oceanConditions?.current_vectors || []).map((flow) => (
                    <Marker
                      key={`${flow.id}-marker`}
                      position={flow.positions[flow.positions.length - 1]}
                      icon={buildVectorIcon(flow.direction, 'current')}
                    />
                  ))}
                  {(oceanConditions?.wind_vectors || []).map((vector) => (
                    <Marker
                      key={vector.id}
                      position={vector.position}
                      icon={buildVectorIcon(vector.direction, 'wind')}
                    >
                      <Tooltip direction="top" offset={[0, -12]} className="map-tooltip">
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-slate-950">Wind vector</p>
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <span>{vector.speed} m/s</span>
                            <span className="h-1 w-1 rounded-full bg-sky-400" />
                            <span>{Math.round(vector.direction)}&deg;</span>
                          </div>
                        </div>
                      </Tooltip>
                    </Marker>
                  ))}
                  <Circle
                    center={[appliedFilter.center.lat, appliedFilter.center.lon]}
                    radius={appliedFilter.radius * 1000}
                    pathOptions={{ color: '#60a5fa', weight: 1.5, dashArray: '6 6', fillOpacity: 0 }}
                  />
                  {filteredVessels.map((vessel) => (
                    <Polyline
                      key={`${vessel.id}-trail`}
                      positions={vessel.trail}
                      pathOptions={{
                        color: activeRerouteOverlayByVessel[vessel.id]
                          ? '#ef4444'
                          : vessel.id === selectedVesselId
                            ? '#93c5fd'
                            : `${getRiskColor(vessel.riskScore)}aa`,
                        weight: activeRerouteOverlayByVessel[vessel.id]
                          ? 3
                          : vessel.id === selectedVesselId
                            ? 3
                            : 2,
                        opacity: activeRerouteOverlayByVessel[vessel.id]
                          ? 0.8
                          : vessel.id === selectedVesselId
                            ? 0.85
                            : 0.45,
                      }}
                    />
                  ))}
                  {activeRerouteOverlays.map((overlay) => (
                    <Polyline
                      key={`${overlay.vesselId}-original`}
                      positions={overlay.originalPathPoints}
                      pathOptions={{
                        color: '#ef4444',
                        weight: 4,
                        opacity: 0.9,
                      }}
                    />
                  ))}
                  {activeRerouteOverlays.map((overlay) => (
                    <Polyline
                      key={`${overlay.vesselId}-recommended`}
                      positions={overlay.recommendedPathPoints}
                      pathOptions={{
                        color: '#22c55e',
                        weight: 4,
                        opacity: 0.95,
                        dashArray: '10 8',
                      }}
                    />
                  ))}
                  {activeRerouteOverlays.map((overlay) => (
                    <Marker
                      key={`${overlay.vesselId}-label`}
                      position={
                        overlay.recommendedPathPoints[
                          Math.min(1, Math.max(0, overlay.recommendedPathPoints.length - 1))
                        ]
                      }
                      icon={buildVectorIcon(90, 'current')}
                    >
                      <Tooltip
                        direction="top"
                        offset={[0, -12]}
                        className="map-tooltip"
                        permanent
                      >
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-emerald-700">{overlay.label}</p>
                          <p className="text-xs text-slate-600">{overlay.message}</p>
                        </div>
                      </Tooltip>
                    </Marker>
                  ))}
                  {filteredVessels.map((vessel) => (
                    <CircleMarker
                      key={`${vessel.id}-risk`}
                      center={vessel.position}
                      radius={26}
                      pathOptions={{
                        stroke: false,
                        fillColor: getRiskColor(vessel.riskScore),
                        fillOpacity: vessel.id === selectedVesselId ? 0.16 : 0.08,
                      }}
                    />
                  ))}
                  {filteredVessels.map((vessel) => (
                    <Marker
                      key={vessel.id}
                      position={vessel.position}
                      icon={buildShipIcon(
                        vessel.heading,
                        vessel.riskScore,
                        vessel.id === selectedVesselId,
                      )}
                      eventHandlers={{
                        click: () => {
                          setSelectedVesselId(vessel.id);
                          setMapCenter(vessel.position);
                          setMapZoom(7);
                        },
                      }}
                    >
                      <Tooltip direction="top" offset={[0, -16]} className="map-tooltip">
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-slate-950">{vessel.name}</p>
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <span>{vessel.speed} kn</span>
                            <span className="h-1 w-1 rounded-full bg-sky-400" />
                            <span>{vessel.type}</span>
                          </div>
                        </div>
                      </Tooltip>
                    </Marker>
                  ))}
                </MapContainer>

                  {overfishingDetected ? (
                    <div className="pointer-events-none absolute left-5 bottom-5 z-[460] rounded-[1.5rem] border border-rose-400/30 bg-rose-950/72 px-4 py-3 text-sm text-rose-50 shadow-[0_16px_40px_rgba(225,29,72,0.2)] backdrop-blur-xl">
                      <p className="text-[11px] uppercase tracking-[0.24em] text-rose-200/80">
                      Fisheries Alert
                    </p>
                    <p className="mt-2 text-base font-semibold">Overfishing Detected</p>
                    <p className="mt-2 text-sm text-rose-100/90">
                      {fishingVesselsInRadius.length} fishing vessels detected inside the active radius.
                    </p>
                  </div>
                ) : null}

                {oceanConditions ? (
                  <div className="pointer-events-none absolute right-5 bottom-5 z-[450] rounded-[1.5rem] border border-white/10 bg-slate-950/72 px-4 py-3 text-xs text-slate-200 backdrop-blur-xl">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="rounded-full border border-sky-300/30 bg-sky-500/10 px-3 py-1 text-sky-100">
                        Wind {oceanConditions.wind_speed} m/s
                      </span>
                      <span className="rounded-full border border-emerald-300/30 bg-emerald-500/10 px-3 py-1 text-emerald-100">
                        Current flow active
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-[11px] uppercase tracking-[0.22em] text-slate-400">
                      <span>Wind: {oceanConditions.wind_source}</span>
                      <span>Current: {oceanConditions.current_source}</span>
                    </div>
                    </div>
                  ) : null}

                {filteredVessels.length === 0 ? (
                    <div className="pointer-events-none absolute inset-x-5 bottom-5 z-[450] rounded-[1.5rem] border border-white/10 bg-slate-950/72 px-5 py-4 text-sm text-slate-200 backdrop-blur-xl">
                    <p className="text-base font-semibold text-white">No vessels found in this area</p>
                    <p className="mt-2 text-slate-300">
                      Try a larger radius or a different location to inspect nearby traffic.
                    </p>
                    </div>
                  ) : null}
                </div>

                <div className="grid gap-4 border-t border-white/10 bg-white/26 p-5 xl:grid-cols-[0.95fr_1.05fr_1.1fr]">
                  <div className="rounded-[1.6rem] border border-white/60 bg-white/58 p-5 shadow-[0_16px_34px_rgba(127,155,197,0.08)]">
                    <p className="panel-title">Search Focus</p>
                    <p className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-slate-950">
                      {appliedFilter.center.label}
                    </p>
                    <p className="mt-3 text-base text-slate-600">
                      {formatCoordinate(appliedFilter.center.lat)}, {formatCoordinate(appliedFilter.center.lon)}
                    </p>
                    <p className="mt-4 text-xs font-semibold uppercase tracking-[0.24em] text-sky-700">
                      Showing data within {appliedFilter.radius} km
                    </p>
                  </div>

                  <div className="rounded-[1.6rem] border border-white/60 bg-white/58 p-5 shadow-[0_16px_34px_rgba(127,155,197,0.08)]">
                    <div className="flex items-start gap-3">
                      <div className="rounded-full border border-rose-300/50 bg-rose-500/10 p-2 text-rose-500">
                        <AlertTriangle size={16} />
                      </div>
                      <div>
                        <p className="panel-title">Emergency Signal</p>
                        <p className="mt-3 text-2xl font-semibold tracking-[-0.04em] text-slate-950">
                          🚨 High Risk Detected
                        </p>
                        <p className="mt-3 text-sm leading-7 text-slate-600">
                          {highRiskAlert.active
                            ? highRiskAlert.reasons
                                .map((reason) => reason[0].toUpperCase() + reason.slice(1))
                                .join(' • ')
                            : 'No critical risk signals are currently active in this monitored zone.'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <form
                    onSubmit={handlePollutionZoneSubmit}
                    className="rounded-[1.6rem] border border-white/60 bg-white/58 p-5 shadow-[0_16px_34px_rgba(127,155,197,0.08)]"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 rounded-full border border-rose-300/50 bg-rose-500/10 p-2 text-rose-500">
                        <AlertTriangle size={15} />
                      </div>
                      <div>
                        <p className="panel-title">Pollution Report</p>
                        <p className="mt-3 text-xl font-semibold tracking-[-0.03em] text-slate-950">
                          Add floating zone
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 grid gap-3">
                      <label className="grid gap-2">
                        <span className="text-[11px] uppercase tracking-[0.22em] text-slate-600">Lat</span>
                        <input
                          type="number"
                          step="0.0001"
                          value={pollutionForm.lat}
                          onChange={(event) =>
                            setPollutionForm((current) => ({ ...current, lat: event.target.value }))
                          }
                          className="rounded-[1rem] border border-white/70 bg-white/75 px-3 py-2.5 text-sm font-medium text-slate-950 outline-none transition focus:border-rose-300"
                        />
                      </label>
                      <label className="grid gap-2">
                        <span className="text-[11px] uppercase tracking-[0.22em] text-slate-600">Lon</span>
                        <input
                          type="number"
                          step="0.0001"
                          value={pollutionForm.lon}
                          onChange={(event) =>
                            setPollutionForm((current) => ({ ...current, lon: event.target.value }))
                          }
                          className="rounded-[1rem] border border-white/70 bg-white/75 px-3 py-2.5 text-sm font-medium text-slate-950 outline-none transition focus:border-rose-300"
                        />
                      </label>
                      <label className="grid gap-2">
                        <span className="text-[11px] uppercase tracking-[0.22em] text-slate-600">Severity</span>
                        <select
                          value={pollutionForm.severity}
                          onChange={(event) =>
                            setPollutionForm((current) => ({ ...current, severity: event.target.value }))
                          }
                          className="rounded-[1rem] border border-white/70 bg-white/75 px-3 py-2.5 text-sm font-medium text-slate-950 outline-none transition focus:border-rose-300"
                        >
                          {severityOptions.map((option) => (
                            <option key={option} value={option} className="bg-white text-slate-950">
                              {option[0].toUpperCase() + option.slice(1)}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingZone}
                      className="mt-4 inline-flex w-full items-center justify-center rounded-full border border-rose-300/60 bg-rose-500/12 px-4 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-500/18 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmittingZone ? 'Recalculating...' : 'Create pollution zone'}
                    </button>
                  </form>
                </div>

                <div className="grid gap-4 border-t border-white/10 bg-white/20 px-5 pb-5 pt-4 xl:grid-cols-3">
                  <div className="rounded-[1.6rem] border border-white/60 bg-white/58 p-5 shadow-[0_16px_34px_rgba(127,155,197,0.08)]">
                    <p className="panel-title">Quick Actions</p>
                    <div className="mt-4 grid gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          visibleSelectedVessel
                            ? setToastMessage(`${visibleSelectedVessel.name} is now pinned to the twin.`)
                            : null
                        }
                        className="secondary-button justify-center"
                      >
                        <Navigation size={16} />
                        Track Vessel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGraphOpen(true);
                          if (visibleSelectedVessel) {
                            setToastMessage(`History expanded for ${visibleSelectedVessel.name}.`);
                          }
                        }}
                        className="secondary-button justify-center"
                      >
                        <Activity size={16} />
                        View History
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          visibleSelectedVessel
                            ? setToastMessage(`Mock alert sent for ${visibleSelectedVessel.name}.`)
                            : null
                        }
                        className="primary-button"
                      >
                        <ShieldAlert size={16} />
                        Send Alert
                      </button>
                    </div>
                  </div>

                  <div className="rounded-[1.6rem] border border-white/60 bg-white/58 p-5 shadow-[0_16px_34px_rgba(127,155,197,0.08)]">
                    <p className="panel-title">Mini Stats</p>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div className="rounded-[1.2rem] border border-white/60 bg-white/70 p-4">
                        <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">Total Ships</p>
                        <p className="mt-2 text-xl font-semibold text-slate-950">{totalShips}</p>
                      </div>
                      <div className="rounded-[1.2rem] border border-white/60 bg-white/70 p-4">
                        <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">High Risk</p>
                        <p className="mt-2 text-xl font-semibold text-rose-500">{highRiskShips}</p>
                      </div>
                      <div className="rounded-[1.2rem] border border-white/60 bg-white/70 p-4">
                        <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">Avg Speed</p>
                        <p className="mt-2 text-xl font-semibold text-slate-950">{averageSpeed} kn</p>
                      </div>
                      <div className="rounded-[1.2rem] border border-white/60 bg-white/70 p-4">
                        <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">Active Alerts</p>
                        <p className="mt-2 text-xl font-semibold text-amber-500">{activeAlerts}</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[1.6rem] border border-white/60 bg-white/58 p-5 shadow-[0_16px_34px_rgba(127,155,197,0.08)]">
                    <div className="mb-4 flex items-center gap-2">
                      <Waves size={16} className="text-sky-600" />
                      <div>
                        <p className="panel-title">Selected Position</p>
                        <p className="mt-2 text-lg font-semibold text-slate-950">Live waypoint context</p>
                      </div>
                    </div>
                    <p className="text-sm leading-7 text-slate-600">
                      This vessel is currently being observed with synchronized track trails, risk overlays,
                      and last-known telemetry for decision support.
                    </p>
                  </div>
                </div>
              </div>

            <div style={{ minHeight: '820px' }}>
              <AnalyticsPanel
                vessel={visibleSelectedVessel}
                metrics={selectedVesselMetrics}
              />
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
          className="mx-auto mt-6 max-w-7xl"
        >
          <div className="glass-card ambient-ring overflow-hidden rounded-[2rem]">
            <button
              type="button"
              onClick={() => setGraphOpen((current) => !current)}
              className="flex w-full items-center justify-between px-6 py-5 text-left"
            >
              <div>
                <p className="panel-title">Bottom Intelligence Panel</p>
                <h3 className="mt-2 text-2xl font-semibold tracking-[-0.04em] text-slate-950">
                  Vessel analytics and timeline
                </h3>
              </div>
              <span className="secondary-button px-4 py-2">
                {graphOpen ? 'Collapse' : 'Expand'}
                <ChevronDown size={16} className={`transition ${graphOpen ? 'rotate-180' : ''}`} />
              </span>
            </button>

            <AnimatePresence initial={false}>
              {graphOpen ? (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  {visibleSelectedVessel ? (
                    <div className="grid gap-5 border-t border-white/10 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                      <div className="grid gap-5 xl:grid-cols-3">
                        <TrendChart
                          title="Risk Over Time"
                          data={selectedTrendMetrics?.riskSeries || visibleSelectedVessel.riskTrend}
                          color="#fb7185"
                          yLabel="Operational risk"
                          formatter={(value) => `${value}%`}
                        />
                        <TrendChart
                          title="Route Efficiency"
                          data={
                            selectedTrendMetrics?.routeEfficiencySeries ||
                            visibleSelectedVessel.speedTrend
                          }
                          color="#38bdf8"
                          yLabel="Projected route quality"
                          formatter={(value) => `${value}%`}
                        />
                        <TrendChart
                          title="Traffic Density"
                          data={selectedTrendMetrics?.densitySeries || visibleSelectedVessel.densityTrend}
                          color="#f59e0b"
                          yLabel="Nearby vessel activity"
                          formatter={(value) => `${value}`}
                        />
                      </div>

                      <div className="rounded-[1.8rem] border border-white/60 bg-white/52 p-5 shadow-[0_16px_34px_rgba(127,155,197,0.08)]">
                        <div className="mb-4 flex items-center gap-2">
                          <Activity size={16} className="text-sky-600" />
                          <div>
                            <p className="panel-title">Timeline</p>
                            <p className="mt-2 text-lg font-semibold text-slate-950">
                              Last 10 positions
                            </p>
                          </div>
                        </div>
                        <div
                          className="space-y-3 overflow-y-auto pr-1"
                          style={{ height: '512px', minHeight: '512px', maxHeight: '512px' }}
                        >
                          {[...visibleSelectedVessel.trail].reverse().map((position, index) => (
                            <div
                              key={`${position[0]}-${position[1]}-${index}`}
                              className="flex items-center justify-between rounded-[1.2rem] border border-white/60 bg-white/60 px-4 py-3"
                            >
                              <div>
                                <p className="text-sm font-semibold text-slate-950">
                                  Position {visibleSelectedVessel.trail.length - index}
                                </p>
                                <p className="mt-1 text-xs text-slate-500">
                                  {formatCoordinate(position[0])}, {formatCoordinate(position[1])}
                                </p>
                              </div>
                              <span className="text-xs font-medium uppercase tracking-[0.22em] text-slate-400">
                                {index === 0 ? 'Current' : `${index} step ago`}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="border-t border-white/10 px-6 py-10 text-center">
                      <p className="text-lg font-semibold text-slate-950">No vessel selected</p>
                      <p className="mt-3 text-sm leading-7 text-slate-500">
                        The charts and timeline will populate once a vessel appears inside the active search radius.
                      </p>
                    </div>
                  )}
                </motion.div>
              ) : null}
            </AnimatePresence>
          </div>
        </motion.section>

        <AnimatePresence>
          {toastMessage ? (
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 14 }}
              className="fixed bottom-6 right-6 z-[800] rounded-[1.4rem] border border-white/70 bg-white/78 px-5 py-4 text-sm font-medium text-sky-700 shadow-[0_20px_40px_rgba(127,155,197,0.18)] backdrop-blur-2xl"
            >
              {toastMessage}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default DigitalTwin;
