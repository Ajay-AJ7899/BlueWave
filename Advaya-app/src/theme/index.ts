import { colors } from './colors';
import { shadows } from './shadows';
import { spacing } from './spacing';

export const theme = {
  colors,
  shadows,
  spacing,
  radius: {
    card: 28,
    pill: 999,
    md: 18,
    sm: 14,
  },
};

export type AppTheme = typeof theme;
