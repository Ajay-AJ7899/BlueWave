import { AlertItem, MarineConditions } from '../../types';

const severityForConditions = (conditions: MarineConditions): AlertItem['severity'] => {
  if ((conditions.waveHeightM ?? 0) >= 2.2 || (conditions.windSpeedKmh ?? 0) >= 34) {
    return 'critical';
  }
  if ((conditions.waveHeightM ?? 0) >= 1.6 || (conditions.windSpeedKmh ?? 0) >= 26) {
    return 'high';
  }
  if ((conditions.currentSpeedKmh ?? 0) >= 2.4) {
    return 'moderate';
  }
  return 'info';
};

export const buildLiveAlerts = (conditions: MarineConditions): AlertItem[] => {
  const alerts: AlertItem[] = [];
  const timestamp = conditions.capturedAt;
  const severity = severityForConditions(conditions);

  if (conditions.waveHeightM !== null) {
    alerts.push({
      id: `weather-wave-${timestamp}`,
      title: severity === 'critical' ? 'High sea-state warning' : 'Wave watch update',
      body:
        severity === 'critical'
          ? `Wave height is around ${conditions.waveHeightM.toFixed(1)} m. Smaller craft should prepare to return to shore.`
          : `Current wave height is about ${conditions.waveHeightM.toFixed(1)} m with live marine feed updates.`,
      severity,
      timestamp,
      category: 'weather',
      actionLabel: 'Review route',
    });
  }

  if (conditions.currentSpeedKmh !== null && conditions.currentSpeedKmh >= 2.2) {
    alerts.push({
      id: `current-drift-${timestamp}`,
      title: 'Current drift increased',
      body: `Ocean current is moving near ${conditions.currentSpeedKmh.toFixed(1)} km/h. Route timing and fuel burn were adjusted.`,
      severity: 'moderate',
      timestamp,
      category: 'reroute',
      actionLabel: 'Open planner',
    });
  }

  if (conditions.windSpeedKmh !== null && conditions.windSpeedKmh >= 24) {
    alerts.push({
      id: `wind-window-${timestamp}`,
      title: 'Wind advisory for outer corridor',
      body: `Wind speed is approximately ${conditions.windSpeedKmh.toFixed(0)} km/h. Use caution in the exposed channel.`,
      severity: conditions.windSpeedKmh >= 34 ? 'critical' : 'high',
      timestamp,
      category: 'weather',
      actionLabel: 'View map',
    });
  }

  return alerts;
};
