export type Role = 'Fisherman' | 'Volunteer' | 'Coastal Officer' | 'Research Vessel';

export type Coordinate = {
  latitude: number;
  longitude: number;
};

export type MarineConditions = {
  capturedAt: string;
  source: 'open-meteo' | 'fallback';
  waveHeightM: number | null;
  waveDirectionDeg: number | null;
  wavePeriodS: number | null;
  currentSpeedKmh: number | null;
  currentDirectionDeg: number | null;
  seaSurfaceTemperatureC: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
};

export type ZoneType =
  | 'safe'
  | 'restricted'
  | 'pollution'
  | 'reserve'
  | 'cleanup'
  | 'traffic';

export type MarineZone = {
  id: string;
  title: string;
  type: ZoneType;
  description: string;
  points: Coordinate[];
  score?: number;
  fishDensity?: number;
  restrictionReason?: string;
};

export type MapLayerKey =
  | 'safeZones'
  | 'restrictedZones'
  | 'pollutionHotspots'
  | 'trafficLayer'
  | 'reserveAreas'
  | 'cleanupMarkers';

export type MarineLayers = Record<MapLayerKey, boolean>;

export type RoutePlan = {
  id: string;
  destinationZoneId: string;
  destinationTitle: string;
  etaMinutes: number;
  distanceNm: number;
  fuelSavingPercent: number;
  reasoning: string[];
  points: Coordinate[];
  cachedAt: string;
};

export type AlertSeverity = 'critical' | 'high' | 'moderate' | 'info';

export type AlertItem = {
  id: string;
  title: string;
  body: string;
  severity: AlertSeverity;
  timestamp: string;
  category: 'weather' | 'traffic' | 'reroute' | 'emergency' | 'system';
  actionLabel?: string;
};

export type MediaAttachment = {
  id: string;
  type: 'photo' | 'video' | 'audio';
  uri: string;
  label: string;
};

export type PollutionReport = {
  id: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  description: string;
  location: Coordinate;
  media: MediaAttachment[];
  voiceNoteLabel?: string;
  createdAt: string;
  synced: boolean;
};

export type LeaderboardEntry = {
  id: string;
  name: string;
  role: Role;
  points: number;
  streak: number;
};

export type Contribution = {
  id: string;
  title: string;
  subtitle: string;
  points: number;
  timestamp: string;
};

export type RewardLogItem = {
  id: string;
  reportId: string;
  timestamp: string;
  pointsEarned: number;
  reason: string;
  location: Coordinate;
  severity: PollutionReport['severity'];
};

export type RewardEarnedEvent = {
  id: string;
  title: string;
  message: string;
  points: number;
  timestamp: string;
};

export type RewardSummary = {
  ecoPoints: number;
  streakDays: number;
  trustScore: number;
  badge: string;
  badgesUnlocked: string[];
  leaderboard: LeaderboardEntry[];
  recentContributions: Contribution[];
  rewardLog: RewardLogItem[];
  lastRewardEarned: RewardEarnedEvent | null;
};

export type VesselProfile = {
  vesselName: string;
  registrationId: string;
  vesselType: string;
  homePort: string;
};

export type ConnectionStatus = 'online' | 'limited' | 'offline';

export type SosStatus = 'active' | 'acknowledged' | 'resolved';

export type SosPayload = {
  latitude: number;
  longitude: number;
  timestamp: string;
  userId: string;
  userName: string;
  role: Role;
  vesselId?: string;
  vesselName?: string;
  message?: string;
  batteryLevel?: number | null;
  networkStatus?: ConnectionStatus;
  source: 'mobile-app';
};

export type SosApiResponse = {
  success: boolean;
  message: string;
  alertId: string;
};

export type SosRecord = SosPayload & {
  id: string;
  status: SosStatus;
  priority: 'CRITICAL';
  createdAt: string;
  updatedAt: string;
  acknowledgedBy?: string;
  resolvedBy?: string;
  queued?: boolean;
  syncError?: string | null;
};
