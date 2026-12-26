import * as Location from 'expo-location';

import { sosService } from '../api/sosService';
import { sosRealtimeClient } from '../socket/sosRealtimeClient';
import { selectCurrentLocation, useAppStore } from '../../store/useAppStore';
import { ConnectionStatus, SosPayload, SosRecord } from '../../types';

const buildUserId = () => {
  const state = useAppStore.getState();
  if (state.phone) {
    return `user-${state.phone.replace(/\D/g, '')}`;
  }
  if (state.vesselProfile.registrationId) {
    return `vessel-${state.vesselProfile.registrationId}`;
  }
  return 'user-anonymous';
};

const buildUserName = () => {
  const state = useAppStore.getState();
  return state.vesselProfile.vesselName || state.role || 'OceanMind Operator';
};

const getFreshCoordinates = async () => {
  const permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted) {
    const requested = await Location.requestForegroundPermissionsAsync();
    if (!requested.granted) {
      throw new Error('Location permission is required to send SOS');
    }
  }

  const actual = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Highest,
  });

  return {
    latitude: actual.coords.latitude,
    longitude: actual.coords.longitude,
  };
};

const buildPayload = async (message?: string): Promise<SosPayload> => {
  const state = useAppStore.getState();
  const location = await getFreshCoordinates().catch(() => selectCurrentLocation(useAppStore.getState()));

  return {
    latitude: location.latitude,
    longitude: location.longitude,
    timestamp: new Date().toISOString(),
    userId: buildUserId(),
    userName: buildUserName(),
    role: state.role ?? 'Fisherman',
    vesselId: state.vesselProfile.registrationId || undefined,
    vesselName: state.vesselProfile.vesselName || undefined,
    message: message?.trim() || undefined,
    batteryLevel: null,
    networkStatus: state.connectionStatus,
    source: 'mobile-app',
  };
};

const buildLocalRecord = (payload: SosPayload, queued: boolean, syncError: string | null = null): SosRecord => ({
  ...payload,
  id: `sos-local-${Date.now()}`,
  status: 'active',
  priority: 'CRITICAL',
  createdAt: payload.timestamp,
  updatedAt: payload.timestamp,
  queued,
  syncError,
});

const buildSuccessMessage = (record: SosRecord) => ({
  title: 'SOS sent successfully',
  message: 'Your live location has been shared with control center',
  record,
});

const buildQueuedMessage = (record: SosRecord) => ({
  title: 'SOS queued for urgent relay',
  message: 'We will automatically retry as soon as the network returns',
  record,
});

export const sosIntegrationService = {
  async trigger(message?: string) {
    const state = useAppStore.getState();
    const payload = await buildPayload(message);
    const record = buildLocalRecord(payload, false);

    state.enqueueSos(record);
    state.markSosSending(true);

    try {
      if (payload.networkStatus !== 'online') {
        throw new Error('Weak connection');
      }

      const response = await sosService.send(payload, null);
      sosRealtimeClient.emitSos(payload);
      state.markSosDelivered(record.id, response.alertId);
      state.addAlert({
        id: `alert-sos-${response.alertId}`,
        title: 'Emergency SOS transmitted',
        body: `Control center received live SOS coordinates ${payload.latitude.toFixed(4)}, ${payload.longitude.toFixed(4)}.`,
        severity: 'critical',
        timestamp: new Date().toISOString(),
        category: 'emergency',
        actionLabel: 'Beacon active',
      });
      state.markSosSending(false);
      return buildSuccessMessage({
        ...record,
        id: response.alertId,
      });
    } catch (error) {
      const messageText = error instanceof Error ? error.message : 'Unable to send SOS';
      state.markSosFailed(record.id, messageText);
      state.addAlert({
        id: `alert-sos-queued-${record.id}`,
        title: 'Emergency SOS queued',
        body: `Signal cached with GPS ${payload.latitude.toFixed(4)}, ${payload.longitude.toFixed(4)} and waiting for relay.`,
        severity: 'critical',
        timestamp: new Date().toISOString(),
        category: 'emergency',
        actionLabel: 'Retry pending',
      });
      state.markSosSending(false);
      return buildQueuedMessage({
        ...record,
        queued: true,
        syncError: messageText,
      });
    }
  },
  async retryPending() {
    const state = useAppStore.getState();
    if (!state.sosQueue.length || state.sosInFlight) {
      return;
    }

    if (state.connectionStatus === 'offline' || !sosService.isConfigured()) {
      return;
    }

    const next = state.sosQueue[0];
    state.markSosSending(true);

    try {
      const payload: SosPayload = {
        latitude: next.latitude,
        longitude: next.longitude,
        timestamp: next.timestamp,
        userId: next.userId,
        userName: next.userName,
        role: next.role,
        vesselId: next.vesselId,
        vesselName: next.vesselName,
        message: next.message,
        batteryLevel: next.batteryLevel,
        networkStatus: (state.connectionStatus as ConnectionStatus) ?? 'online',
        source: 'mobile-app',
      };
      const response = await sosService.send(payload, null);
      sosRealtimeClient.emitSos(payload);
      state.markSosDelivered(next.id, response.alertId);
    } catch (error) {
      const messageText = error instanceof Error ? error.message : 'Retry failed';
      state.markSosFailed(next.id, messageText);
    } finally {
      state.markSosSending(false);
    }
  },
};
