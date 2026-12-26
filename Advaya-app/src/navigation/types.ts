export type OnboardingStackParamList = {
  Splash: undefined;
  RoleSelect: undefined;
  OtpLogin: undefined;
  VesselRegistration: undefined;
  LoraPairing: undefined;
  Permissions: undefined;
};

export type MainTabParamList = {
  Map: undefined;
  Reports: undefined;
  Alerts: undefined;
  Rewards: undefined;
  Sync: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  MainTabs: undefined;
  RoutePlanner: { zoneId?: string } | undefined;
  SOS: undefined;
};
