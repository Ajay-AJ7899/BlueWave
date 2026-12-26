import { integrations } from '../../config/integrations';
import { SosPayload } from '../../types';

class SosRealtimeClient {
  private socket: WebSocket | null = null;
  private connected = false;

  connect() {
    if (
      !integrations.sos.enabled ||
      !integrations.sos.realtimeEnabled ||
      this.socket ||
      !integrations.sos.socketUrl
    ) {
      return;
    }

    try {
      this.socket = new WebSocket(integrations.sos.socketUrl);
      this.socket.onopen = () => {
        this.connected = true;
      };
      this.socket.onclose = () => {
        this.connected = false;
        this.socket = null;
      };
      this.socket.onerror = () => {
        this.connected = false;
      };
    } catch {
      this.connected = false;
      this.socket = null;
    }
  }

  emitSos(payload: SosPayload) {
    if (!this.connected || !this.socket) {
      return false;
    }

    this.socket.send(
      JSON.stringify({
        type: 'sos:send',
        payload,
      })
    );

    return true;
  }

  disconnect() {
    this.socket?.close();
    this.socket = null;
    this.connected = false;
  }
}

export const sosRealtimeClient = new SosRealtimeClient();
