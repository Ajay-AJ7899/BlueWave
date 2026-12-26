import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { GlassCard } from '../components/GlassCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { MainTabParamList } from '../navigation/types';
import { mockReportService } from '../services/api/mockReportService';
import { useAppStore, selectCurrentLocation } from '../store/useAppStore';
import { MediaAttachment, PollutionReport, RewardEarnedEvent } from '../types';
import { theme } from '../theme';
import { formatTimeAgo } from '../utils/format';

type Props = BottomTabScreenProps<MainTabParamList, 'Reports'>;

export const ReportsScreen = ({}: Props) => {
  const currentLocation = useAppStore(selectCurrentLocation);
  const reports = useAppStore((state) => state.reports);
  const addReport = useAppStore((state) => state.addReport);
  const replaceReports = useAppStore((state) => state.replaceReports);
  const markSyncing = useAppStore((state) => state.markSyncing);
  const syncInFlight = useAppStore((state) => state.syncInFlight);
  const setLastSyncAt = useAppStore((state) => state.setLastSyncAt);
  const [description, setDescription] = useState('Surface sheen observed with scattered floating debris.');
  const [severity, setSeverity] = useState<PollutionReport['severity']>('Medium');
  const [media, setMedia] = useState<MediaAttachment[]>([]);
  const [voiceNote, setVoiceNote] = useState<string | undefined>();
  const [rewardFeedback, setRewardFeedback] = useState<RewardEarnedEvent | null>(null);
  const rewardOpacity = useRef(new Animated.Value(0)).current;
  const rewardScale = useRef(new Animated.Value(0.9)).current;

  const unsyncedCount = useMemo(() => reports.filter((report) => !report.synced).length, [reports]);

  useEffect(() => {
    if (!rewardFeedback) {
      return undefined;
    }

    rewardOpacity.setValue(0);
    rewardScale.setValue(0.92);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(rewardOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(rewardScale, {
          toValue: 1,
          friction: 7,
          tension: 120,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(2100),
      Animated.timing(rewardOpacity, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setRewardFeedback(null);
      }
    });

    return () => {
      rewardOpacity.stopAnimation();
      rewardScale.stopAnimation();
    };
  }, [rewardFeedback, rewardOpacity, rewardScale]);

  const captureMedia = async (type: 'photo' | 'video') => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        throw new Error('Camera permission denied');
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: type === 'photo' ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.Videos,
        quality: 0.6,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        setMedia((items) => [
          {
            id: `media-${Date.now()}`,
            type,
            uri: asset.uri,
            label: type === 'photo' ? 'Captured field photo' : 'Captured field video',
          },
          ...items,
        ]);
        return;
      }
    } catch {
      setMedia((items) => [
        {
          id: `media-${Date.now()}`,
          type,
          uri: 'simulator://mock-capture',
          label: type === 'photo' ? 'Simulator evidence photo' : 'Simulator evidence video',
        },
        ...items,
      ]);
    }
  };

  const attachVoiceNote = () => {
    setVoiceNote(voiceNote ? undefined : '12s voice note attached');
  };

  const saveOffline = async () => {
    let location = currentLocation;
    try {
      const permission = await Location.getForegroundPermissionsAsync();
      if (permission.granted) {
        const actual = await Location.getCurrentPositionAsync({});
        location = {
          latitude: actual.coords.latitude,
          longitude: actual.coords.longitude,
        };
      }
    } catch {
      // Keep the simulated vessel location when the simulator has no GPS.
    }

    const result = addReport({
      severity,
      description,
      location,
      media,
      voiceNoteLabel: voiceNote,
    });
    setRewardFeedback(result.rewardEvent);
    setDescription('Additional floating debris tracked along drift line.');
    setMedia([]);
    setVoiceNote(undefined);
    Alert.alert('Saved offline', 'The report is cached locally and queued for sync.');
  };

  const syncNow = async () => {
    markSyncing(true);
    const synced = await mockReportService.syncReports(reports);
    replaceReports(synced);
    setLastSyncAt(new Date().toISOString());
    markSyncing(false);
  };

  return (
    <Screen scroll contentStyle={styles.content}>
      {rewardFeedback ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.rewardOverlay,
            {
              opacity: rewardOpacity,
              transform: [{ scale: rewardScale }],
            },
          ]}
        >
          <GlassCard style={styles.rewardPopup} intensity={52}>
            <Text style={styles.rewardBurst}>+{rewardFeedback.points}</Text>
            <Text style={styles.rewardTitle}>+{rewardFeedback.points} Eco Points Earned</Text>
            <Text style={styles.rewardBody}>Great job protecting marine biodiversity</Text>
          </GlassCard>
        </Animated.View>
      ) : null}

      <SectionHeader
        eyebrow="Pollution Reporting"
        title="Capture and queue field evidence"
        subtitle="Photo, video, GPS, voice note, and severity tagging are all ready with offline-first behavior."
      />

      <GlassCard>
        <Text style={styles.cardTitle}>Evidence capture</Text>
        <View style={styles.captureRow}>
          <PrimaryButton label="Photo" onPress={() => captureMedia('photo')} style={styles.smallButton} />
          <PrimaryButton label="Video" onPress={() => captureMedia('video')} variant="secondary" style={styles.smallButton} />
        </View>
        <View style={styles.captureRow}>
          <PrimaryButton
            label={voiceNote ? 'Remove voice note' : 'Attach voice note'}
            onPress={attachVoiceNote}
            variant="ghost"
            style={styles.fullButton}
          />
        </View>
        <View style={styles.mediaList}>
          {media.map((item) => (
            <View key={item.id} style={styles.mediaChip}>
              <Text style={styles.mediaChipText}>{item.label}</Text>
            </View>
          ))}
          {voiceNote ? (
            <View style={styles.mediaChip}>
              <Text style={styles.mediaChipText}>{voiceNote}</Text>
            </View>
          ) : null}
        </View>
      </GlassCard>

      <GlassCard>
        <Text style={styles.cardTitle}>Severity</Text>
        <View style={styles.segmentRow}>
          {(['Low', 'Medium', 'High', 'Critical'] as const).map((item) => (
            <Pressable
              key={item}
              onPress={() => setSeverity(item)}
              style={[styles.segment, severity === item && styles.segmentActive]}
            >
              <Text style={[styles.segmentText, severity === item && styles.segmentTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </View>
        <TextInput
          value={description}
          onChangeText={setDescription}
          multiline
          textAlignVertical="top"
          style={styles.textArea}
        />
      </GlassCard>

      <View style={styles.actions}>
        <PrimaryButton label="Save offline queue" onPress={saveOffline} />
        <PrimaryButton label={`Sync queue (${unsyncedCount})`} variant="secondary" onPress={syncNow} loading={syncInFlight} />
      </View>

      <SectionHeader title="Queued reports" subtitle="Reports stay available locally until a successful sync cycle." />
      <View style={styles.reportList}>
        {reports.map((report) => (
          <GlassCard key={report.id}>
            <Text style={styles.reportTitle}>{report.description}</Text>
            <Text style={styles.reportMeta}>
              {report.severity} severity · {report.synced ? 'Synced' : 'Pending sync'} · {formatTimeAgo(report.createdAt)}
            </Text>
            <Text style={styles.reportMeta}>
              GPS {report.location.latitude.toFixed(3)}, {report.location.longitude.toFixed(3)}
            </Text>
          </GlassCard>
        ))}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xl,
    gap: theme.spacing.lg,
  },
  rewardOverlay: {
    position: 'absolute',
    top: 18,
    left: 16,
    right: 16,
    zIndex: 10,
  },
  rewardPopup: {
    alignItems: 'center',
    paddingVertical: 18,
    backgroundColor: 'rgba(255,255,255,0.94)',
  },
  rewardBurst: {
    color: theme.colors.warning,
    fontSize: 28,
    fontWeight: '900',
    marginBottom: 4,
  },
  rewardTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  rewardBody: {
    marginTop: 6,
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  cardTitle: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  captureRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  smallButton: {
    flex: 1,
  },
  fullButton: {
    flex: 1,
  },
  mediaList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  mediaChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primarySoft,
  },
  mediaChipText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  segmentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  segment: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.surfaceSecondary,
  },
  segmentActive: {
    backgroundColor: theme.colors.primary,
  },
  segmentText: {
    color: theme.colors.textSecondary,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  textArea: {
    minHeight: 120,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 16,
    color: theme.colors.text,
    fontSize: 15,
    lineHeight: 22,
  },
  actions: {
    gap: 10,
  },
  reportList: {
    gap: theme.spacing.md,
    paddingBottom: 140,
  },
  reportTitle: {
    color: theme.colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  reportMeta: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
});
