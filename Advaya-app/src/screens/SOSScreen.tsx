import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { GlassCard } from '../components/GlassCard';
import { PrimaryButton } from '../components/PrimaryButton';
import { RootStackParamList } from '../navigation/types';
import { sosIntegrationService } from '../services/sos/sosIntegrationService';
import { useAppStore, selectCurrentLocation } from '../store/useAppStore';
import { theme } from '../theme';

type Props = NativeStackScreenProps<RootStackParamList, 'SOS'>;

export const SOSScreen = ({ navigation }: Props) => {
  const currentLocation = useAppStore(selectCurrentLocation);
  const connectionStatus = useAppStore((state) => state.connectionStatus);
  const sosHistory = useAppStore((state) => state.sosHistory);
  const sosInFlight = useAppStore((state) => state.sosInFlight);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState<{ title: string; message: string; queued?: boolean } | null>(null);

  const latestSos = useMemo(() => sosHistory[0] ?? null, [sosHistory]);

  useEffect(() => {
    if (!feedback) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setFeedback(null);
    }, 2600);

    return () => clearTimeout(timer);
  }, [feedback]);

  const triggerSOS = async () => {
    try {
      const result = await sosIntegrationService.trigger(message);
      setSent(true);
      setFeedback({
        title: result.title,
        message: result.message,
        queued: result.record.queued,
      });
    } catch (error) {
      Alert.alert('SOS failed', error instanceof Error ? error.message : 'Unable to send SOS right now.');
    }
  };

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.back}>
            <Ionicons name="close" size={22} color={theme.colors.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Emergency SOS</Text>
        </View>

        <GlassCard style={styles.hero}>
          <Text style={styles.heroEyebrow}>Emergency beacon</Text>
          <Pressable onPress={() => void triggerSOS()} style={styles.sosButton}>
            <Text style={styles.sosText}>{sosInFlight ? 'SENDING' : sent ? 'BEACON LIVE' : 'SEND SOS'}</Text>
          </Pressable>
          <Text style={styles.heroCopy}>
            Sends current GPS, nearest vessel assistance request, and coast guard notice. If offline, it is cached for relay.
          </Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder="Optional emergency note"
            placeholderTextColor={theme.colors.textMuted}
            style={styles.messageInput}
          />
        </GlassCard>

        {feedback ? (
          <GlassCard style={styles.feedbackCard}>
            <Text style={styles.feedbackTitle}>{feedback.title}</Text>
            <Text style={styles.feedbackBody}>{feedback.message}</Text>
          </GlassCard>
        ) : null}

        <GlassCard>
          <Text style={styles.cardTitle}>Current coordinates</Text>
          <Text style={styles.cardValue}>
            {currentLocation.latitude.toFixed(4)}, {currentLocation.longitude.toFixed(4)}
          </Text>
          <Text style={styles.heroCopy}>Connection status: {connectionStatus.toUpperCase()}</Text>
        </GlassCard>

        {latestSos ? (
          <GlassCard>
            <Text style={styles.cardTitle}>Latest emergency status</Text>
            <Text style={styles.cardValue}>{latestSos.status.toUpperCase()}</Text>
            <Text style={styles.heroCopy}>
              {latestSos.latitude.toFixed(4)}, {latestSos.longitude.toFixed(4)} · {latestSos.queued ? 'Awaiting relay' : 'Shared with backend'}
            </Text>
          </GlassCard>
        ) : null}

        <GlassCard>
          <Text style={styles.cardTitle}>Nearest assistance</Text>
          <Text style={styles.listItem}>MV Seabridge · 2.8 nm east</Text>
          <Text style={styles.listItem}>Volunteer relay buoy · 1.2 nm south</Text>
          <Text style={styles.listItem}>Coast guard patrol Alpha · 4.5 nm west</Text>
        </GlassCard>

        <PrimaryButton
          label={sosInFlight ? 'Sending beacon...' : sent ? 'Close emergency panel' : 'Return to map'}
          onPress={() => navigation.goBack()}
          loading={sosInFlight}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  content: {
    flex: 1,
    paddingTop: 68,
    paddingHorizontal: theme.spacing.lg,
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
  hero: {
    alignItems: 'center',
  },
  heroEyebrow: {
    color: theme.colors.critical,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 16,
  },
  sosButton: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: theme.colors.critical,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    ...theme.shadows.soft,
  },
  sosText: {
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 1,
  },
  heroCopy: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  messageInput: {
    width: '100%',
    minHeight: 54,
    marginTop: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: 16,
    color: theme.colors.text,
    fontSize: 15,
  },
  feedbackCard: {
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  feedbackTitle: {
    color: theme.colors.primary,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  feedbackBody: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
  },
  cardTitle: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  cardValue: {
    color: theme.colors.text,
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 10,
  },
  listItem: {
    color: theme.colors.text,
    fontSize: 15,
    marginBottom: 8,
    fontWeight: '600',
  },
});
