import { useEffect } from 'react';

import { RootNavigator } from '../navigation/RootNavigator';
import { mockMarineService } from '../services/api/mockMarineService';
import { createDeviceLocationStream } from '../services/location/deviceLocationStream';
import { createMockLocationStream } from '../services/location/mockLocationStream';
import { sosIntegrationService } from '../services/sos/sosIntegrationService';
import { buildLiveAlerts } from '../services/socket/liveAlertsEngine';
import { sosRealtimeClient } from '../services/socket/sosRealtimeClient';
import { selectCurrentLocation, useAppStore } from '../store/useAppStore';

export const AppRoot = () => {
  const hydrated = useAppStore((state) => state.hydrated);
  const cycleLocation = useAppStore((state) => state.cycleLocation);
  const addAlert = useAppStore((state) => state.addAlert);
  const setCurrentLocation = useAppStore((state) => state.setCurrentLocation);
  const setMarineConditions = useAppStore((state) => state.setMarineConditions);
  const setConnectionStatus = useAppStore((state) => state.setConnectionStatus);

  useEffect(() => {
    if (!hydrated) {
      return undefined;
    }

    let stopLocation: () => void = () => {};
    const seenAlerts = new Set<string>();

    const syncMarineSnapshot = async () => {
      try {
        const currentLocation = selectCurrentLocation(useAppStore.getState());
        const snapshot = await mockMarineService.fetchMarineSnapshot(currentLocation);
        setMarineConditions(snapshot.marineConditions);
        setConnectionStatus(snapshot.marineConditions.source === 'open-meteo' ? 'online' : 'limited');

        buildLiveAlerts(snapshot.marineConditions).forEach((alert) => {
          if (seenAlerts.has(alert.id)) {
            return;
          }
          seenAlerts.add(alert.id);
          addAlert(alert);
        });
      } catch {
        setConnectionStatus('limited');
      }
    };

    const begin = async () => {
      try {
        stopLocation = await createDeviceLocationStream((location) => {
          setCurrentLocation(location);
          setConnectionStatus('online');
          void syncMarineSnapshot();
        });
      } catch {
        stopLocation = createMockLocationStream((index) => cycleLocation(index));
        setConnectionStatus('limited');
      }

      void syncMarineSnapshot();
    };

    void begin();
    sosRealtimeClient.connect();
    const poller = setInterval(() => {
      void syncMarineSnapshot();
      void sosIntegrationService.retryPending();
    }, 60_000);

    return () => {
      clearInterval(poller);
      stopLocation();
      sosRealtimeClient.disconnect();
    };
  }, [addAlert, cycleLocation, hydrated, setConnectionStatus, setCurrentLocation, setMarineConditions]);

  return <RootNavigator />;
};
