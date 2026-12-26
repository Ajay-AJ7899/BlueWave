import * as Location from 'expo-location';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

import { GlassCard } from '../components/GlassCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { OnboardingStackParamList } from '../navigation/types';
import { useAppStore } from '../store/useAppStore';
import { theme } from '../theme';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Permissions'>;

export const PermissionsScreen = ({ navigation }: Props) => {
  const setLocationGranted = useAppStore((state) => state.setLocationGranted);
  const setOfflineModeEnabled = useAppStore((state) => state.setOfflineModeEnabled);
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const [offlineEnabled, setOfflineEnabled] = useState(true);
  const [locationState, setLocationState] = useState<'pending' | 'granted' | 'denied'>('pending');

  const requestLocation = async () => {
    const result = await Location.requestForegroundPermissionsAsync();
    const granted = result.status === 'granted';
    setLocationGranted(granted);
    setLocationState(granted ? 'granted' : 'denied');
  };

  const finish = () => {
    setOfflineModeEnabled(offlineEnabled);
    completeOnboarding();
    navigation.getParent()?.reset({
      index: 0,
      routes: [{ name: 'MainTabs' as never }],
    });
  };

  return (
    <Screen scroll contentStyle={styles.content}>
      <SectionHeader
        eyebrow="Permissions"
        title="Ready the vessel for the field"
        subtitle="Location keeps routing and SOS precise. Offline mode keeps reports and routes cached until coverage comes back."
      />
      <GlassCard>
        <View style={styles.permissionRow}>
          <View>
            <Text style={styles.cardTitle}>Location access</Text>
            <Text style={styles.cardText}>
              {locationState === 'granted'
                ? 'Precise coordinates enabled for routes, reports, and SOS.'
                : 'Required for live vessel position, report tagging, and emergency beacons.'}
            </Text>
          </View>
        </View>
        <PrimaryButton
          label={locationState === 'granted' ? 'Location enabled' : 'Allow location'}
          onPress={requestLocation}
          variant={locationState === 'granted' ? 'secondary' : 'primary'}
          style={styles.inlineButton}
        />
      </GlassCard>
      <GlassCard>
        <View style={styles.toggleRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Offline operations mode</Text>
            <Text style={styles.cardText}>
              Cache routes, keep unsynced evidence locally, and preserve SOS drafts when the network drops.
            </Text>
          </View>
          <Switch value={offlineEnabled} onValueChange={setOfflineEnabled} />
        </View>
      </GlassCard>
      <PrimaryButton label="Enter OceanMind" onPress={finish} />
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  permissionRow: {
    marginBottom: theme.spacing.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  cardTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  cardText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  inlineButton: {
    marginTop: theme.spacing.sm,
  },
});
