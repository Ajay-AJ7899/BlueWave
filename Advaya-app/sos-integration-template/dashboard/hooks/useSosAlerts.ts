import { useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';

import { sosApi } from '../api/sosApi';
import { SosAlert } from '../types/sos';

const SOCKET_URL = 'https://YOUR_MERN_BACKEND_URL';

export const useSosAlerts = () => {
  const [alerts, setAlerts] = useState<SosAlert[]>([]);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    void sosApi.list().then(setAlerts);

    const socket = io(SOCKET_URL, {
      transports: ['websocket'],
      withCredentials: true,
    });

    socket.emit('sos:subscribe');
    socket.on('sos:created', (alert: SosAlert) => {
      setAlerts((current) => [alert, ...current.filter((item) => item._id !== alert._id)]);
      setHighlightedId(alert._id);
    });
    socket.on('sos:updated', (alert: SosAlert) => {
      setAlerts((current) => current.map((item) => (item._id === alert._id ? alert : item)));
    });

    return () => socket.disconnect();
  }, []);

  const activeAlerts = useMemo(() => alerts.filter((alert) => alert.status !== 'resolved'), [alerts]);

  return {
    alerts,
    activeAlerts,
    highlightedId,
    setHighlightedId,
    acknowledge: sosApi.acknowledge,
    resolve: sosApi.resolve,
  };
};
