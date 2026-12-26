import L from 'leaflet';

export const riskRangeStyles = {
  green: 'bg-emerald-500',
  yellow: 'bg-amber-400',
  red: 'bg-rose-500',
};

export const shiftCoordinate = (value, delta) =>
  Number((value + (Math.random() * 2 - 1) * delta).toFixed(4));

export const clampCoordinate = (value, min, max) =>
  Number(Math.min(max, Math.max(min, value)).toFixed(4));

export const shiftSeriesValue = (value, maxStep, min = 0, max = 100) =>
  Number(Math.min(max, Math.max(min, value + (Math.random() * 2 - 1) * maxStep)).toFixed(1));

export const getRiskLevel = (riskScore) => {
  if (riskScore >= 70) {
    return 'red';
  }
  if (riskScore >= 40) {
    return 'yellow';
  }
  return 'green';
};

export const getRiskColor = (riskScore) => {
  const riskLevel = getRiskLevel(riskScore);
  if (riskLevel === 'red') {
    return '#fb7185';
  }
  if (riskLevel === 'yellow') {
    return '#facc15';
  }
  return '#34d399';
};

export const formatCoordinate = (value) => value.toFixed(2);

export const formatAverage = (value) => value.toFixed(1);

export function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;

  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

export const calculateDistanceKm = ([lat1, lon1], [lat2, lon2]) =>
  getDistance(lat1, lon1, lat2, lon2);

export const parseCoordinateInput = (value) => {
  const match = value.match(
    /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/,
  );

  if (!match) {
    return null;
  }

  const lat = Number(match[1]);
  const lon = Number(match[2]);

  if (Number.isNaN(lat) || Number.isNaN(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return null;
  }

  return {
    lat,
    lon,
    label: `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
  };
};

const mockPlaceIndex = {
  'bangalore port': { lat: 12.97, lon: 77.59, label: 'Bangalore Port' },
  'mumbai port': { lat: 18.95, lon: 72.84, label: 'Mumbai Port' },
  'singapore port': { lat: 1.26, lon: 103.84, label: 'Singapore Port' },
  'dubai port': { lat: 25.27, lon: 55.3, label: 'Dubai Port' },
  'suez port': { lat: 31.21, lon: 32.33, label: 'Suez Port' },
};

export async function resolveLocationInput(value) {
  const trimmedValue = value.trim();

  if (!trimmedValue) {
    throw new Error('Enter coordinates or a place name.');
  }

  const parsedCoordinates = parseCoordinateInput(trimmedValue);
  if (parsedCoordinates) {
    return parsedCoordinates;
  }

  const mockLocation = mockPlaceIndex[trimmedValue.toLowerCase()];
  if (mockLocation) {
    return mockLocation;
  }

  const endpoint = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
    trimmedValue,
  )}&format=json&limit=1`;

  const response = await fetch(endpoint, {
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Location lookup is unavailable. Showing last known area.');
  }

  const results = await response.json();

  if (!Array.isArray(results) || results.length === 0) {
    throw new Error('No location match found. Try coordinates like 12.97,77.59.');
  }

  return {
    lat: Number(results[0].lat),
    lon: Number(results[0].lon),
    label: results[0].display_name || trimmedValue,
  };
}

export const buildShipIcon = (heading, riskScore, selected) =>
  L.divIcon({
    className: 'ship-div-icon',
    iconSize: [selected ? 38 : 34, selected ? 38 : 34],
    iconAnchor: [selected ? 19 : 17, selected ? 19 : 17],
    html: `
      <div
        class="ship-marker"
        style="--rotation:${heading}deg; transform: rotate(${heading}deg);"
      >
        <div style="
          position:absolute;
          inset:2px;
          border-radius:16px;
          background:linear-gradient(180deg, ${getRiskColor(riskScore)}66, rgba(15,23,42,0.08));
          box-shadow:0 0 0 1px ${getRiskColor(riskScore)}88, 0 0 22px ${getRiskColor(riskScore)}55, 0 12px 24px rgba(15,23,42,0.42);
          ${selected ? `outline: 2px solid ${getRiskColor(riskScore)};` : ''}
        "></div>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" style="position:relative;z-index:1;width:19px;height:19px;color:white;filter:drop-shadow(0 0 6px rgba(255,255,255,0.28));">
          <path d="M5.1 15.2 12 4l6.9 11.2-6.9 4.8-6.9-4.8Z" fill="currentColor" fill-opacity="0.96" />
          <path d="M12 7.2v8.6" stroke="#08111f" stroke-width="1.4" stroke-linecap="round" />
          <path d="M7.2 12.9h9.6" stroke="#08111f" stroke-width="1.4" stroke-linecap="round" />
        </svg>
      </div>
    `,
  });

export const buildVectorIcon = (direction, kind = 'wind') =>
  L.divIcon({
    className: 'ocean-vector-icon',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `
      <div class="ocean-vector ocean-vector--${kind}" style="transform: rotate(${direction}deg);">
        <span class="ocean-vector__shaft"></span>
        <span class="ocean-vector__head"></span>
      </div>
    `,
  });
