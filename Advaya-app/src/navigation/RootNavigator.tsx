import { Ionicons } from '@expo/vector-icons';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BlurView } from 'expo-blur';
import { Platform, StyleSheet, View } from 'react-native';

import { AlertsScreen } from '../screens/AlertsScreen';
import { LoraPairingScreen } from '../screens/LoraPairingScreen';
import { MapScreen } from '../screens/MapScreen';
import { OtpLoginScreen } from '../screens/OtpLoginScreen';
import { PermissionsScreen } from '../screens/PermissionsScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { RewardsScreen } from '../screens/RewardsScreen';
import { RoleSelectScreen } from '../screens/RoleSelectScreen';
import { RoutePlannerScreen } from '../screens/RoutePlannerScreen';
import { SOSScreen } from '../screens/SOSScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { SyncCenterScreen } from '../screens/SyncCenterScreen';
import { VesselRegistrationScreen } from '../screens/VesselRegistrationScreen';
import { useAppStore } from '../store/useAppStore';
import { theme } from '../theme';
import { MainTabParamList, OnboardingStackParamList, RootStackParamList } from './types';

const RootStack = createNativeStackNavigator<RootStackParamList>();
const OnboardingStack = createNativeStackNavigator<OnboardingStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const appTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: theme.colors.background,
  },
};

const OnboardingNavigator = () => {
  return (
    <OnboardingStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <OnboardingStack.Screen name="Splash" component={SplashScreen} />
      <OnboardingStack.Screen name="RoleSelect" component={RoleSelectScreen} />
      <OnboardingStack.Screen name="OtpLogin" component={OtpLoginScreen} />
      <OnboardingStack.Screen name="VesselRegistration" component={VesselRegistrationScreen} />
      <OnboardingStack.Screen name="LoraPairing" component={LoraPairingScreen} />
      <OnboardingStack.Screen name="Permissions" component={PermissionsScreen} />
    </OnboardingStack.Navigator>
  );
};

const MainTabs = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
        tabBarBackground: () =>
          Platform.OS === 'ios' ? (
            <BlurView tint="light" intensity={60} style={StyleSheet.absoluteFill} />
          ) : (
            <View style={styles.androidTabBarBackground} />
          ),
        tabBarIcon: ({ focused }) => {
          const iconMap: Record<keyof MainTabParamList, keyof typeof Ionicons.glyphMap> = {
            Map: 'navigate',
            Reports: 'camera',
            Alerts: 'notifications',
            Rewards: 'trophy',
            Sync: 'sync',
          };

          return (
            <Ionicons
              name={iconMap[route.name]}
              size={24}
              color={focused ? theme.colors.primary : theme.colors.textMuted}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Map" component={MapScreen} />
      <Tab.Screen name="Reports" component={ReportsScreen} />
      <Tab.Screen name="Alerts" component={AlertsScreen} />
      <Tab.Screen name="Rewards" component={RewardsScreen} />
      <Tab.Screen name="Sync" component={SyncCenterScreen} />
    </Tab.Navigator>
  );
};

export const RootNavigator = () => {
  const authenticated = useAppStore((state) => state.authenticated);
  const onboardingComplete = useAppStore((state) => state.onboardingComplete);

  return (
    <NavigationContainer theme={appTheme}>
      <RootStack.Navigator screenOptions={{ headerShown: false }}>
        {!authenticated || !onboardingComplete ? (
          <RootStack.Screen name="Onboarding" component={OnboardingNavigator} />
        ) : null}
        <RootStack.Screen name="MainTabs" component={MainTabs} />
        <RootStack.Screen
          name="RoutePlanner"
          component={RoutePlannerScreen}
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <RootStack.Screen
          name="SOS"
          component={SOSScreen}
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </RootStack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: Platform.OS === 'android' ? 0 : 16,
    right: Platform.OS === 'android' ? 0 : 16,
    bottom: 0,
    height: Platform.OS === 'android' ? 90 : 76,
    borderRadius: Platform.OS === 'android' ? 0 : 30,
    borderTopLeftRadius: Platform.OS === 'android' ? 28 : 30,
    borderTopRightRadius: Platform.OS === 'android' ? 28 : 30,
    borderTopWidth: 0,
    backgroundColor: Platform.OS === 'android' ? '#C4EAF8' : 'rgba(255,255,255,0.72)',
    elevation: 0,
    paddingBottom: Platform.OS === 'android' ? 20 : 8,
    paddingTop: 8,
    ...theme.shadows.soft,
  },
  androidTabBarBackground: {
    flex: 1,
    backgroundColor: '#C4EAF8',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
});
