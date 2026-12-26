import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GlassCard } from '../components/GlassCard';
import { Screen } from '../components/Screen';
import { SectionHeader } from '../components/SectionHeader';
import { roles } from '../data/mockData';
import { OnboardingStackParamList } from '../navigation/types';
import { useAppStore } from '../store/useAppStore';
import { theme } from '../theme';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'RoleSelect'>;

const icons: Record<string, keyof typeof Ionicons.glyphMap> = {
  Fisherman: 'boat-outline',
  Volunteer: 'leaf-outline',
  'Coastal Officer': 'shield-checkmark-outline',
  'Research Vessel': 'flask-outline',
};

export const RoleSelectScreen = ({ navigation }: Props) => {
  const selectRole = useAppStore((state) => state.selectRole);

  return (
    <Screen scroll contentStyle={styles.content}>
      <SectionHeader
        eyebrow="OceanMind Mobile"
        title="Choose your field role"
        subtitle="Each role unlocks a focused workflow for execution, reporting, and marine coordination."
      />
      <View style={styles.list}>
        {roles.map((role) => (
          <Pressable
            key={role.title}
            onPress={() => {
              selectRole(role.title);
              navigation.navigate('OtpLogin');
            }}
          >
            <GlassCard style={[styles.card, { backgroundColor: role.tint }]}>
              <View style={styles.cardRow}>
                <View style={styles.iconWrap}>
                  <Ionicons name={icons[role.title]} size={26} color={theme.colors.primary} />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={styles.cardTitle}>{role.title}</Text>
                  <Text style={styles.cardText}>{role.subtitle}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={theme.colors.textMuted} />
              </View>
            </GlassCard>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingTop: theme.spacing.xxl,
  },
  list: {
    gap: theme.spacing.md,
  },
  card: {
    padding: 0,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCopy: {
    flex: 1,
    marginLeft: theme.spacing.md,
  },
  cardTitle: {
    color: theme.colors.text,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 6,
  },
  cardText: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
});
