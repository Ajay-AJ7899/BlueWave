import { StyleSheet, Text, View } from 'react-native';

import { theme } from '../theme';

type StatPillProps = {
  label: string;
  value: string;
  accent?: string;
};

export const StatPill = ({ label, value, accent = theme.colors.primary }: StatPillProps) => {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color: accent }]}>{value}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    minWidth: 96,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  label: {
    color: theme.colors.textMuted,
    fontSize: 12,
    marginBottom: 6,
    fontWeight: '600',
  },
  value: {
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
});
