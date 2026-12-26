import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '../components/GlassCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { MainTabParamList } from '../navigation/types';
import { mockReportService } from '../services/api/mockReportService';
import { useAppStore } from '../store/useAppStore';
import { theme } from '../theme';

type Props = BottomTabScreenProps<MainTabParamList, 'Sync'>;

export const SyncCenterScreen = ({}: Props) => {
  const reports = useAppStore((state) => state.reports);
  const selectedRoute = useAppStore((state) => state.selectedRoute);
  const loraPaired = useAppStore((state) => state.loraPaired);
  const connectionStatus = useAppStore((state) => state.connectionStatus);
  const markSyncing = useAppStore((state) => state.markSyncing);
  const replaceReports = useAppStore((state) => state.replaceReports);
  const syncInFlight = useAppStore((state) => state.syncInFlight);
  const lastSyncAt = useAppStore((state) => state.lastSyncAt);
  const setLastSyncAt = useAppStore((state) => state.setLastSyncAt);

  const unsyncedReports = reports.filter((report) => !report.synced);

  const syncNow = async () => {
    markSyncing(true);
    const synced = await mockReportService.syncReports(unsyncedReports);
    const merged = reports.map((report) => synced.find((item) => item.id === report.id) ?? report);
    replaceReports(merged);
    setLastSyncAt(new Date().toISOString());
    markSyncing(false);
  };

  return (
    <Screen scroll contentStyle={styles.content}>
      <SectionHeader
        eyebrow="Offline + LoRa"
        title="Sync center"
        subtitle="Routes stay cached, unsynced reports stay durable, and mesh relay status is visible even before live hardware integration."
      />
      <GlassCard>
        <Text style={styles.cardTitle}>Connection status</Text>
        <Text style={styles.cardValue}>{connectionStatus.toUpperCase()}</Text>
        <Text style={styles.cardCopy}>Manual sync keeps queues clean when the app regains bandwidth.</Text>
        <PrimaryButton label="Manual sync" onPress={syncNow} loading={syncInFlight} style={styles.buttonTop} />
      </GlassCard>

      <GlassCard>
        <Text style={styles.cardTitle}>BLE LoRa pairing</Text>
        <Text style={styles.cardValue}>{loraPaired ? 'Connected' : 'Pending'}</Text>
        <Text style={styles.cardCopy}>Mesh relay placeholder is wired for future beacon forwarding and offline message hops.</Text>
      </GlassCard>

      <GlassCard>
        <Text style={styles.cardTitle}>Cached route</Text>
        <Text style={styles.cardValue}>{selectedRoute?.destinationTitle ?? 'No cached route yet'}</Text>
        <Text style={styles.cardCopy}>
          {selectedRoute
            ? `${selectedRoute.distanceNm} nm · ETA ${selectedRoute.etaMinutes}m`
            : 'Generate a route in the optimizer to keep it available offshore.'}
        </Text>
      </GlassCard>

      <GlassCard>
        <Text style={styles.cardTitle}>Unsynced reports</Text>
        <Text style={styles.cardValue}>{unsyncedReports.length}</Text>
        <Text style={styles.cardCopy}>
          {lastSyncAt ? `Last successful sync ${new Date(lastSyncAt).toLocaleTimeString()}` : 'No successful sync yet in this session.'}
        </Text>
      </GlassCard>
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xl,
    gap: theme.spacing.lg,
  },
  cardTitle: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  cardValue: {
    color: theme.colors.text,
    fontSize: 26,
    fontWeight: '800',
    marginBottom: 10,
  },
  cardCopy: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  buttonTop: {
    marginTop: 14,
  },
});
