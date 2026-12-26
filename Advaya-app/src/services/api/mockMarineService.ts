import { boatPath, cleanupMarkers, makeRoutePlan, marineZones, trafficMarkers } from '../../data/mockData';
import { Coordinate, MarineConditions } from '../../types';
import { centroid, distanceKm } from '../../utils/geo';

const wait = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms));

const currentValue = <T extends number | null | undefined>(value: T) => (typeof value === 'number' ? value : null);

const createFallbackConditions = (): MarineConditions => ({
  capturedAt: new Date().toISOString(),
  source: 'fallback',
  waveHeightM: 0.9,
  waveDirectionDeg: 124,
  wavePeriodS: 5.8,
  currentSpeedKmh: 1.3,
  currentDirectionDeg: 104,
  seaSurfaceTemperatureC: 28.2,
  windSpeedKmh: 18,
  windDirectionDeg: 132,
});

const fetchOpenMeteoConditions = async (location: Coordinate): Promise<MarineConditions> => {
  const marineUrl =
    `https://marine-api.open-meteo.com/v1/marine?latitude=${location.latitude}&longitude=${location.longitude}` +
    '&current=wave_height,wave_direction,wave_period,ocean_current_velocity,ocean_current_direction,sea_surface_temperature' +
    '&timezone=auto';

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}` +
    '&current=wind_speed_10m,wind_direction_10m&wind_speed_unit=kmh&timezone=auto';

  const [marineResponse, weatherResponse] = await Promise.all([fetch(marineUrl), fetch(weatherUrl)]);
  if (!marineResponse.ok || !weatherResponse.ok) {
    throw new Error('Unable to load live marine conditions');
  }

  const marine = await marineResponse.json();
  const weather = await weatherResponse.json();

  return {
    capturedAt: marine.current?.time ?? new Date().toISOString(),
    source: 'open-meteo',
    waveHeightM: currentValue(marine.current?.wave_height),
    waveDirectionDeg: currentValue(marine.current?.wave_direction),
    wavePeriodS: currentValue(marine.current?.wave_period),
    currentSpeedKmh: currentValue(marine.current?.ocean_current_velocity),
    currentDirectionDeg: currentValue(marine.current?.ocean_current_direction),
    seaSurfaceTemperatureC: currentValue(marine.current?.sea_surface_temperature),
    windSpeedKmh: currentValue(weather.current?.wind_speed_10m),
    windDirectionDeg: currentValue(weather.current?.wind_direction_10m),
  };
};

export const mockMarineService = {
  async fetchMarineSnapshot(location: Coordinate = boatPath[0]) {
    await wait(280);
    let marineConditions = createFallbackConditions();

    try {
      marineConditions = await fetchOpenMeteoConditions(location);
    } catch {
      // Keep fallback conditions when the API is unavailable.
    }

    return {
      zones: marineZones,
      cleanupMarkers,
      trafficMarkers,
      currentLocation: location,
      marineConditions,
    };
  },
  async generateRoute(destinationZoneId: string, currentLocation: Coordinate, marineConditions?: MarineConditions | null) {
    await wait(420);
    const baseRoute = makeRoutePlan(destinationZoneId, currentLocation);
    const destination = marineZones.find((zone) => zone.id === destinationZoneId) ?? marineZones[0];
    const destinationCenter = centroid(destination.points);
    const liveDistanceKm = distanceKm(currentLocation, destinationCenter);
    const distanceNm = Number((liveDistanceKm * 0.539957).toFixed(1));
    const currentPenalty = marineConditions?.currentSpeedKmh ? Math.min(18, marineConditions.currentSpeedKmh * 2.8) : 4;
    const wavePenalty = marineConditions?.waveHeightM ? Math.min(14, marineConditions.waveHeightM * 4.5) : 3;
    const etaMinutes = Math.max(12, Math.round(distanceNm * 2.9 + currentPenalty + wavePenalty));
    const fuelSavingPercent = Math.max(8, Math.min(24, 22 - Math.round((currentPenalty + wavePenalty) / 2)));
    const reasoning = [
      'Avoids restricted and reported pollution polygons from the current mission map.',
      marineConditions?.waveHeightM
        ? `Accounts for live wave height near ${marineConditions.waveHeightM.toFixed(1)} m from Open-Meteo marine data.`
        : 'Uses the latest available sea-state profile for safer passage.',
      marineConditions?.currentSpeedKmh
        ? `Adjusts ETA using ocean current speed around ${marineConditions.currentSpeedKmh.toFixed(1)} km/h.`
        : 'Adjusts ETA using recent current drift estimates.',
    ];

    return {
      ...baseRoute,
      etaMinutes,
      distanceNm,
      fuelSavingPercent,
      reasoning,
      cachedAt: new Date().toISOString(),
    };
  },
};
