import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { MainTabParamList } from '../navigation/types';
import { useAppStore } from '../store/useAppStore';
import { theme } from '../theme';
import { formatTimeAgo } from '../utils/format';

type Props = BottomTabScreenProps<MainTabParamList, 'Rewards'>;

export const RewardsScreen = ({}: Props) => {
  const rewards = useAppStore((state) => state.rewards);
  const [displayPoints, setDisplayPoints] = useState(rewards.ecoPoints);
  const [displayTrust, setDisplayTrust] = useState(rewards.trustScore);
  const pointsAnim = useRef(new Animated.Value(rewards.ecoPoints)).current;
  const trustAnim = useRef(new Animated.Value(rewards.trustScore)).current;
  const leaderboardRank = Math.max(1, rewards.leaderboard.findIndex((entry) => entry.id === 'lb-local') + 1 || 1);

  useEffect(() => {
    const pointListener = pointsAnim.addListener(({ value }) => setDisplayPoints(Math.round(value)));
    const trustListener = trustAnim.addListener(({ value }) => setDisplayTrust(Math.round(value)));

    Animated.parallel([
      Animated.timing(pointsAnim, {
        toValue: rewards.ecoPoints,
        duration: 500,
        useNativeDriver: false,
      }),
      Animated.timing(trustAnim, {
        toValue: rewards.trustScore,
        duration: 500,
        useNativeDriver: false,
      }),
    ]).start();

    return () => {
      pointsAnim.removeListener(pointListener);
      trustAnim.removeListener(trustListener);
    };
  }, [pointsAnim, rewards.ecoPoints, rewards.trustScore, trustAnim]);

  return (
    <Screen scroll contentStyle={styles.content}>
      <SectionHeader
        eyebrow="Rewards"
        title="Trust score and eco momentum"
        subtitle="Field participation turns into badges, leaderboard ranking, and a visible trust profile for the captain and crew."
      />
      <GlassCard>
        <Text style={styles.heroEyebrow}>Captain rewards</Text>
        <Text style={styles.heroPoints}>{displayPoints}</Text>
        <Text style={styles.heroSubcopy}>Eco points banked across verified marine actions</Text>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Streak days</Text>
            <Text style={styles.summaryValue}>{rewards.streakDays}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Trust score</Text>
            <Text style={styles.summaryValue}>{displayTrust}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Rank</Text>
            <Text style={styles.summaryValue}>#{leaderboardRank}</Text>
          </View>
        </View>

        <Text style={styles.badge}>{rewards.badge}</Text>
        <View style={styles.badgesRow}>
          {rewards.badgesUnlocked.map((badge) => (
            <View key={badge} style={styles.badgeChip}>
              <Text style={styles.badgeChipText}>{badge}</Text>
            </View>
          ))}
        </View>
      </GlassCard>

      {rewards.lastRewardEarned ? (
        <>
          <SectionHeader title="Last reward earned" />
          <GlassCard style={styles.lastRewardCard}>
            <Text style={styles.lastRewardTitle}>{rewards.lastRewardEarned.title}</Text>
            <Text style={styles.meta}>{rewards.lastRewardEarned.message}</Text>
            <Text style={styles.contributionMeta}>{formatTimeAgo(rewards.lastRewardEarned.timestamp)}</Text>
          </GlassCard>
        </>
      ) : null}

      <SectionHeader title="Leaderboard" />
      <View style={styles.stack}>
        {rewards.leaderboard.map((entry, index) => (
          <GlassCard key={entry.id}>
            <View style={styles.row}>
              <Text style={styles.rank}>#{index + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{entry.name}</Text>
                <Text style={styles.meta}>
                  {entry.role} · {entry.streak} day streak
                </Text>
              </View>
              <Text style={styles.points}>{entry.points}</Text>
            </View>
          </GlassCard>
        ))}
      </View>

      <SectionHeader title="Recent contributions" />
      <View style={styles.stack}>
        {rewards.recentContributions.map((item) => (
          <GlassCard key={item.id}>
            <Text style={styles.name}>{item.title}</Text>
            <Text style={styles.meta}>{item.subtitle}</Text>
            <Text style={styles.contributionMeta}>
              +{item.points} points · {formatTimeAgo(item.timestamp)}
            </Text>
          </GlassCard>
        ))}
      </View>

      <SectionHeader title="Reward log" subtitle="Each successful report adds a tracked reward event." />
      <View style={styles.stack}>
        {rewards.rewardLog.map((item) => (
          <GlassCard key={item.id}>
            <Text style={styles.name}>+{item.pointsEarned} points · {item.reason}</Text>
            <Text style={styles.meta}>
              {item.severity} severity · {item.location.latitude.toFixed(3)}, {item.location.longitude.toFixed(3)}
            </Text>
            <Text style={styles.contributionMeta}>
              Report {item.reportId} · {formatTimeAgo(item.timestamp)}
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
  heroEyebrow: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  heroPoints: {
    color: theme.colors.primary,
    fontSize: 42,
    fontWeight: '900',
    marginTop: 10,
  },
  heroSubcopy: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: theme.spacing.lg,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 12,
    backgroundColor: theme.colors.surfaceSecondary,
  },
  summaryLabel: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  summaryValue: {
    color: theme.colors.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 8,
  },
  badge: {
    marginTop: theme.spacing.lg,
    color: theme.colors.primary,
    fontSize: 24,
    fontWeight: '800',
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  badgeChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.pill,
    backgroundColor: theme.colors.primarySoft,
  },
  badgeChipText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  lastRewardCard: {
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  lastRewardTitle: {
    color: theme.colors.text,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 8,
  },
  stack: {
    gap: theme.spacing.md,
    paddingBottom: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rank: {
    width: 44,
    color: theme.colors.primary,
    fontSize: 20,
    fontWeight: '800',
  },
  name: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 6,
  },
  meta: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  points: {
    color: theme.colors.success,
    fontSize: 18,
    fontWeight: '800',
  },
  contributionMeta: {
    marginTop: 10,
    color: theme.colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
