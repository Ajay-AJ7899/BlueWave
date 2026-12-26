import { create } from 'zustand';
import {
  approveAlert as approveAlertRequest,
  fetchAlerts as fetchAlertsRequest,
  rejectAlert as rejectAlertRequest,
} from '../services/api';

const shipsSeed = [
  { id: 'ship-01', name: 'Aegis Horizon', lat: 1.35, lng: 103.82, speed: 18.4, type: 'Cargo', heading: 42 },
  { id: 'ship-02', name: 'Blue Current', lat: 6.45, lng: 79.84, speed: 14.8, type: 'Research', heading: 126 },
  { id: 'ship-03', name: 'Pacific Atlas', lat: 13.08, lng: 80.3, speed: 21.1, type: 'Tanker', heading: 74 },
  { id: 'ship-04', name: 'Nereid Sentinel', lat: 19.06, lng: 72.88, speed: 16.9, type: 'Surveillance', heading: 210 },
  { id: 'ship-05', name: 'Aurora Tide', lat: 25.2, lng: 55.27, speed: 13.5, type: 'Supply', heading: 160 },
  { id: 'ship-06', name: 'Helios Drift', lat: -1.28, lng: 36.82, speed: 12.7, type: 'Patrol', heading: 96 },
  { id: 'ship-07', name: 'Vector Pearl', lat: 30.04, lng: 32.57, speed: 17.3, type: 'Container', heading: 282 },
  { id: 'ship-08', name: 'Coral Echo', lat: 35.68, lng: 139.76, speed: 20.5, type: 'Survey', heading: 18 },
  { id: 'ship-09', name: 'Delta Wake', lat: 22.54, lng: 114.06, speed: 19.2, type: 'Cargo', heading: 312 },
  { id: 'ship-10', name: 'Kelp Vanguard', lat: -33.92, lng: 18.42, speed: 15.1, type: 'Cleanup', heading: 138 },
];

const pollutionSeed = [
  { id: 'pollution-01', lat: 17.2, lng: 72.9, intensity: 0.84 },
  { id: 'pollution-02', lat: 18.5, lng: 74.1, intensity: 0.72 },
  { id: 'pollution-03', lat: 13.5, lng: 79.8, intensity: 0.58 },
  { id: 'pollution-04', lat: 3.9, lng: 101.1, intensity: 0.64 },
  { id: 'pollution-05', lat: 20.2, lng: 88.7, intensity: 0.9 },
  { id: 'pollution-06', lat: -2.4, lng: 104.3, intensity: 0.68 },
  { id: 'pollution-07', lat: 33.6, lng: 130.2, intensity: 0.53 },
];

const mapAlertsSeed = [
  {
    id: 'map-alert-01',
    location: 'Arabian Sea Corridor',
    lat: 18.96,
    lng: 72.71,
    severity: 'High',
    timestamp: '02:14 UTC',
    message: 'Oil spill risk',
  },
  {
    id: 'map-alert-02',
    location: 'Bay of Bengal Sector',
    lat: 15.42,
    lng: 88.06,
    severity: 'Medium',
    timestamp: '03:02 UTC',
    message: 'Plastic detected',
  },
  {
    id: 'map-alert-03',
    location: 'Malacca Passage',
    lat: 2.8,
    lng: 101.42,
    severity: 'High',
    timestamp: '03:29 UTC',
    message: 'Illegal dumping signal',
  },
];

const shiftCoordinate = (value, delta) =>
  Number((value + (Math.random() * 2 - 1) * delta).toFixed(4));

const shiftSpeed = (value) => Number(Math.max(6, value + (Math.random() * 1.6 - 0.8)).toFixed(1));

const getPreferredAlert = (alerts, previousId = null) =>
  alerts.find((alert) => alert.id === previousId) ||
  alerts.find((alert) => alert.status === 'pending') ||
  alerts[0] ||
  null;

export const useDashboardStore = create((set, get) => ({
  ships: shipsSeed,
  pollution: pollutionSeed,
  mapAlerts: mapAlertsSeed,
  alerts: [],
  selectedAlert: null,
  alertsLoading: false,
  alertActionLoadingId: null,
  toastMessage: '',
  scenarios: [],
  bestAction: null,
  loading: false,
  riskScore: null,
  explanation: '',
  errorMessage: '',
  simulationStatus: 'idle',
  alertTriggered: false,
  lastAlertId: null,
  layers: {
    ships: true,
    pollution: true,
    alerts: true,
  },
  setLoading: (loading) =>
    set((state) => ({
      loading,
      simulationStatus: loading
        ? 'loading'
        : state.scenarios.length > 0 || state.errorMessage
          ? state.errorMessage
            ? 'error'
            : 'ready'
          : 'idle',
    })),
  setResults: (data) =>
    set((state) => ({
      scenarios: (data.scenarios ?? []).map((scenario, index) => ({
        ...scenario,
        id: `${scenario.title}-${scenario.ranking ?? index + 1}`,
      })),
      bestAction: data.best_action ?? null,
      riskScore: data.risk_score ?? null,
      explanation: data.explanation ?? '',
      errorMessage: '',
      loading: false,
      simulationStatus: 'ready',
      alertTriggered: Boolean(data.alert_triggered),
      lastAlertId: data.alert_id ?? state.lastAlertId,
    })),
  setErrorMessage: (message) =>
    set({
      errorMessage: message,
      loading: false,
      simulationStatus: 'error',
    }),
  clearSimulation: () =>
    set({
      scenarios: [],
      bestAction: null,
      riskScore: null,
      explanation: '',
      errorMessage: '',
      loading: false,
      simulationStatus: 'idle',
      alertTriggered: false,
      lastAlertId: null,
    }),
  setSelectedAlert: (alert) => set({ selectedAlert: alert }),
  setToastMessage: (message) => set({ toastMessage: message }),
  fetchAlerts: async () => {
    set({ alertsLoading: true });

    try {
      const alerts = await fetchAlertsRequest();
      const selectedAlert = getPreferredAlert(alerts, get().selectedAlert?.id || get().lastAlertId);
      set({
        alerts,
        selectedAlert,
        alertsLoading: false,
      });
    } catch (error) {
      set({
        alertsLoading: false,
        toastMessage: error.message || 'Unable to load alerts.',
      });
    }
  },
  approveAlert: async (alertId) => {
    set({ alertActionLoadingId: alertId });

    try {
      const response = await approveAlertRequest(alertId);
      const alerts = get().alerts.map((alert) => (alert.id === alertId ? response.alert : alert));
      set({
        alerts,
        selectedAlert: getPreferredAlert(alerts, alertId),
        alertActionLoadingId: null,
        toastMessage: response.notification
          ? 'Notification sent successfully'
          : 'Alert approved successfully',
      });
    } catch (error) {
      set({
        alertActionLoadingId: null,
        toastMessage: error.message || 'Approval failed. Please try again.',
      });
    }
  },
  rejectAlert: async (alertId) => {
    set({ alertActionLoadingId: alertId });

    try {
      const response = await rejectAlertRequest(alertId);
      const alerts = get().alerts.map((alert) => (alert.id === alertId ? response.alert : alert));
      set({
        alerts,
        selectedAlert: getPreferredAlert(alerts, alertId),
        alertActionLoadingId: null,
        toastMessage: 'Alert rejected successfully',
      });
    } catch (error) {
      set({
        alertActionLoadingId: null,
        toastMessage: error.message || 'Rejection failed. Please try again.',
      });
    }
  },
  toggleLayer: (layer) =>
    set((state) => ({
      layers: {
        ...state.layers,
        [layer]: !state.layers[layer],
      },
    })),
  nudgeShips: () =>
    set((state) => ({
      ships: state.ships.map((ship) => ({
        ...ship,
        lat: shiftCoordinate(ship.lat, 0.18),
        lng: shiftCoordinate(ship.lng, 0.22),
        speed: shiftSpeed(ship.speed),
        heading: (ship.heading + Math.round(Math.random() * 18 - 9) + 360) % 360,
      })),
    })),
}));
