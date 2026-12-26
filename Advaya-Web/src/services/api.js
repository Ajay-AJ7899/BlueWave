const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000';

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      'Backend service is unavailable. Restart the project with npm run dev and try again.',
    );
  }

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(payload?.detail || 'Request failed. Please try again.');
  }

  return payload;
}

export async function simulateScenario(data) {
  return request('/simulate', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function fetchAlerts() {
  return request('/alerts');
}

export async function approveAlert(alertId) {
  return request(`/alerts/approve/${alertId}`, {
    method: 'POST',
  });
}

export async function rejectAlert(alertId) {
  return request(`/alerts/reject/${alertId}`, {
    method: 'POST',
  });
}

function normalizeVesselRecord(record) {
  return {
    id: record.id,
    name: record.name,
    mmsi: record.mmsi,
    type: record.type,
    speed: record.speed,
    heading: record.heading,
    riskScore: record.risk_score,
    updatedAt: record.updated_at,
    position: record.position,
    trail: record.trail,
    speedTrend: record.speed_trend,
    riskTrend: record.risk_trend,
    densityTrend: record.density_trend,
    source: record.source,
  };
}

export async function fetchNearbyVessels({ lat, lon, radiusKm, vesselType, riskFilter }) {
  const query = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    radius_km: String(radiusKm),
    vessel_type: vesselType,
    risk_filter: riskFilter,
  });

  const payload = await request(`/vessels?${query.toString()}`);

  return {
    ...payload,
    vessels: Array.isArray(payload.vessels)
      ? payload.vessels.map(normalizeVesselRecord)
      : [],
  };
}

export async function fetchOceanConditions({ lat, lon, radiusKm }) {
  const query = new URLSearchParams({
    lat: String(lat),
    lon: String(lon),
    radius_km: String(radiusKm),
  });

  return request(`/ocean-conditions?${query.toString()}`);
}

export async function requestShipRedirect(data) {
  return request('/redirect-ship', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
