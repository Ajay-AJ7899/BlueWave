import { Platform } from 'react-native';

import { colors } from './colors';

export const shadows = {
  soft: Platform.select({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 14 },
      shadowOpacity: 0.14,
      shadowRadius: 28,
    },
    android: {
      elevation: 8,
    },
    default: {},
  }),
  card: Platform.select({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.12,
      shadowRadius: 18,
    },
    android: {
      elevation: 5,
    },
    default: {},
  }),
};
