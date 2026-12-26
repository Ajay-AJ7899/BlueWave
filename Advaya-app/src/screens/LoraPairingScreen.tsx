import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '../components/GlassCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { OnboardingStackParamList } from '../navigation/types';
import { useAppStore } from '../store/useAppStore';
import { theme } from '../theme';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'LoraPairing'>;

export const LoraPairingScreen = ({ navigation }: Props) => {
  const setLoraPaired = useAppStore((state) => state.setLoraPaired);
  const [paired, setPaired] = useState(false);

  const handlePair = () => {
    setPaired(true);
    setLoraPaired(true);
  };

  return (
    <Screen scroll contentStyle={styles.content}>
      <SectionHeader
        eyebrow="LoRa Sync Center"
        title="Pair your relay device"
        subtitle="The BLE pairing flow is mocked for now, but the UX is ready for live hardware specs and future handshake logic."
      />
      <GlassCard>
        <View style={styles.cardRow}>
          <View style={styles.scanIcon}>
            <Ionicons name="radio-outline" size={28} color={theme.colors.primary} />
          </View>
          <View style={styles.copy}>
            <Text style={styles.cardTitle}>{paired ? 'Ocean relay connected' : 'Searching nearby relay modules'}</Text>
            <Text style={styles.cardText}>
              {paired
                ? 'BLE pairing stored. Mesh relay is ready for offline message forwarding.'
                : 'Scanning for OceanMind LoRa Bridge, buoy relays, and support beacons.'}
            </Text>
          </View>
        </View>
      </GlassCard>
      <PrimaryButton label={paired ? 'Continue' : 'Pair demo device'} onPress={paired ? () => navigation.navigate('Permissions') : handlePair} />
      {!paired ? (
        <PrimaryButton label="Skip and pair later" variant="secondary" onPress={() => navigation.navigate('Permissions')} />
      ) : null}
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xxl,
    gap: theme.spacing.lg,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  scanIcon: {
    width: 62,
    height: 62,
    borderRadius: 22,
    backgroundColor: theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    marginLeft: theme.spacing.md,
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
});
