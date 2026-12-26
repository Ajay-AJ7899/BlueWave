import { ActivityIndicator, Pressable, StyleSheet, Text, ViewStyle } from 'react-native';

import { theme } from '../theme';

type PrimaryButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
};

export const PrimaryButton = ({
  label,
  onPress,
  variant = 'primary',
  disabled,
  loading,
  style,
}: PrimaryButtonProps) => {
  const palette = palettes[variant];

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: palette.backgroundColor,
          opacity: pressed || disabled ? 0.86 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.textColor} />
      ) : (
        <Text style={[styles.label, { color: palette.textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
};

const palettes = {
  primary: {
    backgroundColor: theme.colors.primary,
    textColor: '#FFFFFF',
  },
  secondary: {
    backgroundColor: theme.colors.primarySoft,
    textColor: theme.colors.primary,
  },
  ghost: {
    backgroundColor: '#FFFFFF',
    textColor: theme.colors.text,
  },
  danger: {
    backgroundColor: theme.colors.critical,
    textColor: '#FFFFFF',
  },
};

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.card,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
  },
});
