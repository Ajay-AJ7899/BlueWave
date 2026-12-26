import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

import { OnboardingStackParamList } from '../navigation/types';
import { useAppStore } from '../store/useAppStore';
import { theme } from '../theme';

type Props = NativeStackScreenProps<OnboardingStackParamList, 'Splash'>;

export const SplashScreen = ({ navigation }: Props) => {
  const scale = useRef(new Animated.Value(0.9)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const authenticated = useAppStore((state) => state.authenticated);
  const onboardingComplete = useAppStore((state) => state.onboardingComplete);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        friction: 7,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      if (authenticated && onboardingComplete) {
        navigation.getParent()?.reset({
          index: 0,
          routes: [{ name: 'MainTabs' as never }],
        });
      } else {
        navigation.replace('RoleSelect');
      }
    }, 1800);

    return () => clearTimeout(timer);
  }, [authenticated, onboardingComplete, navigation, opacity, scale]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoShell, { opacity, transform: [{ scale }] }]}>
        <Ionicons name="water" size={54} color={theme.colors.primary} />
      </Animated.View>
      <Animated.View style={{ opacity }}>
        <Text style={styles.title}>OceanMind</Text>
        <Text style={styles.subtitle}>Field execution for ocean crews, volunteers, and coastal command.</Text>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.xl,
    backgroundColor: theme.colors.background,
  },
  logoShell: {
    width: 124,
    height: 124,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.surface,
    marginBottom: 24,
    ...theme.shadows.soft,
  },
  title: {
    fontSize: 38,
    fontWeight: '800',
    color: theme.colors.text,
    textAlign: 'center',
    letterSpacing: -1,
  },
  subtitle: {
    marginTop: 12,
    color: theme.colors.textSecondary,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
});
