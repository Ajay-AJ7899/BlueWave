import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '../components/GlassCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { marineZones } from '../data/mockData';
import { RootStackParamList } from '../navigation/types';
import { mockMarineService } from '../services/api/mockMarineService';
import { useAppStore, selectCurrentLocation } from '../store/useAppStore';
import { theme } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'RoutePlanner'>;

export const RoutePlannerScreen = ({ navigation, route }: Props) => {
  const currentLocation = useAppStore(selectCurrentLocation);
  const marineConditions = useAppStore((state) => state.marineConditions);
  const setRoute = useAppStore((state) => state.setRoute);
  const [selectedZoneId, setSelectedZoneId] = useState(route.params?.zoneId ?? marineZones[0].id);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(useAppStore.getState().selectedRoute);

  const selectedZone = useMemo(
    () => marineZones.find((zone) => zone.id === selectedZoneId) ?? marineZones[0],
    [selectedZoneId]
  );

  const generate = async () => {
    setLoading(true);
    const nextRoute = await mockMarineService.generateRoute(selectedZoneId, currentLocation, marineConditions);
    setPreview(nextRoute);
    setLoading(false);
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color={theme.colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Smart Route Optimizer</Text>
      </View>

      <GlassCard>
        <Text style={styles.title}>Select destination zone</Text>
        <View style={styles.zoneList}>
          {marineZones
            .filter((zone) => zone.type === 'safe')
            .map((zone) => (
              <Pressable
                key={zone.id}
                onPress={() => setSelectedZoneId(zone.id)}
                style={[styles.zoneButton, zone.id === selectedZoneId && styles.zoneButtonActive]}
              >
                <Text style={[styles.zoneButtonText, zone.id === selectedZoneId && styles.zoneButtonTextActive]}>
                  {zone.title}
                </Text>
              </Pressable>
            ))}
        </View>
        <PrimaryButton label="Generate safest route" onPress={generate} loading={loading} style={styles.generateButton} />
      </GlassCard>

      <GlassCard>
        <Text style={styles.title}>Route reasoning</Text>
        <Text style={styles.description}>{selectedZone.description}</Text>
        {marineConditions ? (
          <Text style={styles.liveMeta}>
            Live marine feed: wave {marineConditions.waveHeightM?.toFixed(1) ?? '--'} m, current{' '}
            {marineConditions.currentSpeedKmh?.toFixed(1) ?? '--'} km/h, wind {marineConditions.windSpeedKmh?.toFixed(0) ?? '--'} km/h
          </Text>
        ) : null}
        {(preview?.reasoning ?? []).map((item) => (
          <View key={item} style={styles.reasonRow}>
            <Ionicons name="checkmark-circle" size={18} color={theme.colors.success} />
            <Text style={styles.reasonText}>{item}</Text>
          </View>
        ))}
        {preview ? (
          <View style={styles.metrics}>
            <Text style={styles.metric}>ETA {preview.etaMinutes} min</Text>
            <Text style={styles.metric}>Fuel -{preview.fuelSavingPercent}%</Text>
            <Text style={styles.metric}>{preview.distanceNm} nm</Text>
          </View>
        ) : null}
      </GlassCard>

      <PrimaryButton
        label="Use this route on map"
        onPress={() => {
          if (preview) {
            setRoute(preview);
          }
          navigation.goBack();
        }}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    paddingTop: 68,
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: 42,
    gap: theme.spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.card,
  },
  headerTitle: {
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  title: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  zoneList: {
    gap: 10,
  },
  zoneButton: {
    borderRadius: theme.radius.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    backgroundColor: theme.colors.surfaceSecondary,
  },
  zoneButtonActive: {
    backgroundColor: theme.colors.primary,
  },
  zoneButtonText: {
    color: theme.colors.text,
    fontWeight: '700',
  },
  zoneButtonTextActive: {
    color: '#FFFFFF',
  },
  generateButton: {
    marginTop: 16,
  },
  description: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 12,
  },
  liveMeta: {
    color: theme.colors.primary,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    marginBottom: 12,
  },
  reasonRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
    alignItems: 'center',
  },
  reasonText: {
    flex: 1,
    color: theme.colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  metric: {
    color: theme.colors.primary,
    fontWeight: '800',
    fontSize: 14,
  },
});
