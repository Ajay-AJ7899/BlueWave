import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { MainTabParamList } from '../navigation/types';
import { useAppStore } from '../store/useAppStore';
import { theme } from '../theme';
import { formatTimeAgo } from '../utils/format';

type Props = BottomTabScreenProps<MainTabParamList, 'Alerts'>;

const severityColors = {
  critical: theme.colors.critical,
  high: theme.colors.warning,
  moderate: theme.colors.primary,
  info: theme.colors.success,
};

export const AlertsScreen = ({}: Props) => {
  const alerts = useAppStore((state) => state.alerts);

  return (
    <Screen scroll contentStyle={styles.content}>
      <SectionHeader
        eyebrow="Alert Center"
        title="Realtime command and safety alerts"
        subtitle="Admin notices, marine weather updates, reroute cards, and emergency warnings refresh from the live prototype feed."
      />
      <View style={styles.list}>
        {alerts.map((alert) => (
          <GlassCard key={alert.id}>
            <View style={styles.headline}>
              <View style={[styles.dot, { backgroundColor: severityColors[alert.severity] }]} />
              <Text style={styles.title}>{alert.title}</Text>
            </View>
            <Text style={styles.meta}>
              {alert.category.toUpperCase()} · {formatTimeAgo(alert.timestamp)}
            </Text>
            <Text style={styles.body}>{alert.body}</Text>
            {alert.actionLabel ? <Text style={styles.action}>{alert.actionLabel}</Text> : null}
          </GlassCard>
        ))}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xl,
  },
  list: {
    gap: theme.spacing.md,
    paddingBottom: 140,
  },
  headline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  title: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  meta: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 10,
  },
  body: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  action: {
    marginTop: 12,
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '800',
  },
});
