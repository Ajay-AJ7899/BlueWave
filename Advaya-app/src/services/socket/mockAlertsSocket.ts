import { seededAlerts } from '../../data/mockData';
import { AlertItem } from '../../types';

const generatedAlerts = [
  {
    title: 'Admin reroute issued',
    body: 'Switch to the cleaner northbound corridor. Tanker traffic intensified in the central lane.',
    severity: 'high',
    category: 'reroute',
    actionLabel: 'Open planner',
  },
  {
    title: 'Return-to-shore advisory',
    body: 'Harbor control requests smaller crafts to return before 18:10 due to rough outer swell.',
    severity: 'critical',
    category: 'emergency',
    actionLabel: 'Open SOS',
  },
  {
    title: 'Weather window improved',
    body: 'Safe Zone Alpha has better visibility and reduced wind chop for the next 42 minutes.',
    severity: 'info',
    category: 'weather',
    actionLabel: 'View map',
  },
] as const;

type Listener = (alert: AlertItem) => void;

class MockAlertsSocket {
  private timer: ReturnType<typeof setInterval> | null = null;
  private cursor = 0;

  connect(listener: Listener) {
    if (this.timer) {
      return () => this.disconnect();
    }

    this.timer = setInterval(() => {
      const template = generatedAlerts[this.cursor % generatedAlerts.length];
      this.cursor += 1;
      listener({
        id: `live-${Date.now()}`,
        title: template.title,
        body: template.body,
        severity: template.severity,
        category: template.category,
        actionLabel: template.actionLabel,
        timestamp: new Date().toISOString(),
      });
    }, 14000);

    return () => this.disconnect();
  }

  disconnect() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  seed() {
    return seededAlerts;
  }
}

export const mockAlertsSocket = new MockAlertsSocket();
