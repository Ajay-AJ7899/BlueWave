import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { boatPath, defaultLayers, rewardSummary, seededAlerts } from '../data/mockData';
import {
  AlertItem,
  ConnectionStatus,
  Coordinate,
  Contribution,
  MarineConditions,
  MarineLayers,
  MediaAttachment,
  PollutionReport,
  RewardEarnedEvent,
  Role,
  RewardLogItem,
  SosRecord,
  RoutePlan,
  VesselProfile,
} from '../types';

type AppState = {
  hydrated: boolean;
  role: Role | null;
  phone: string;
  email: string;
  authenticated: boolean;
  onboardingComplete: boolean;
  otpHint: string;
  vesselProfile: VesselProfile;
  loraPaired: boolean;
  locationGranted: boolean;
  offlineModeEnabled: boolean;
  connectionStatus: ConnectionStatus;
  mapLayers: MarineLayers;
  currentLocationIndex: number;
  currentLocationOverride: Coordinate | null;
  marineConditions: MarineConditions | null;
  selectedRoute: RoutePlan | null;
  routeProgress: number;
  alerts: AlertItem[];
  reports: PollutionReport[];
  rewards: typeof rewardSummary;
  sosHistory: SosRecord[];
  sosQueue: SosRecord[];
  sosInFlight: boolean;
  lastSosId: string | null;
  syncInFlight: boolean;
  lastSyncAt: string | null;
  setHydrated: () => void;
  selectRole: (role: Role) => void;
  setPhone: (phone: string) => void;
  setEmail: (email: string) => void;
  setOtpHint: (hint: string) => void;
  setAuthenticated: (value: boolean) => void;
  saveVesselProfile: (profile: VesselProfile) => void;
  setLoraPaired: (value: boolean) => void;
  setLocationGranted: (value: boolean) => void;
  setOfflineModeEnabled: (value: boolean) => void;
  completeOnboarding: () => void;
  toggleLayer: (layer: keyof MarineLayers) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  cycleLocation: (index: number) => void;
  setCurrentLocation: (location: Coordinate | null) => void;
  setMarineConditions: (conditions: MarineConditions | null) => void;
  setRoute: (route: RoutePlan | null) => void;
  setRouteProgress: (progress: number) => void;
  addAlert: (alert: AlertItem) => void;
  addReport: (
    report: Omit<PollutionReport, 'id' | 'createdAt' | 'synced'>
  ) => { report: PollutionReport; rewardEvent: RewardEarnedEvent };
  enqueueSos: (record: SosRecord) => void;
  markSosSending: (value: boolean) => void;
  markSosDelivered: (localId: string, remoteAlertId?: string) => void;
  markSosFailed: (localId: string, error: string) => void;
  acknowledgeSosLocally: (id: string) => void;
  resolveSosLocally: (id: string) => void;
  replaceReports: (reports: PollutionReport[]) => void;
  markSyncing: (value: boolean) => void;
  setLastSyncAt: (timestamp: string) => void;
  attachMediaToLatestDraft: (media: MediaAttachment) => void;
};

const defaultProfile: VesselProfile = {
  vesselName: '',
  registrationId: '',
  vesselType: 'Trawler',
  homePort: '',
};

const calculateReportReward = (report: Omit<PollutionReport, 'id' | 'createdAt' | 'synced'>) => {
  const basePoints = report.severity === 'High' || report.severity === 'Critical' ? 20 : 10;
  const hasImage = report.media.some((item) => item.type === 'photo');
  const hasGps = Number.isFinite(report.location.latitude) && Number.isFinite(report.location.longitude);
  const hasNote = report.description.trim().length > 0 || Boolean(report.voiceNoteLabel);
  const bonusPoints = hasImage && hasGps && hasNote ? 5 : 0;
  const pointsEarned = basePoints + bonusPoints;
  const reasons = [
    basePoints === 20 ? 'high-severity report' : 'valid pollution report',
    bonusPoints ? 'rich evidence bonus' : null,
  ].filter(Boolean);

  return {
    pointsEarned,
    reason: reasons.join(' + '),
  };
};

const badgeForTrustScore = (trustScore: number) => {
  if (trustScore >= 96) return 'Ocean Guardian Elite';
  if (trustScore >= 90) return 'Trusted Captain';
  if (trustScore >= 82) return 'BlueWave Steward';
  return 'Coastal Watchmate';
};

const mergeBadges = (existing: string[], trustScore: number, streakDays: number) => {
  const next = new Set(existing);
  next.add(badgeForTrustScore(trustScore));
  if (streakDays >= 15) next.add('Streak Navigator');
  if (streakDays >= 20) next.add('Biodiversity Defender');
  return Array.from(next);
};

const createContribution = (report: PollutionReport, pointsEarned: number): Contribution => ({
  id: `contrib-${report.id}`,
  title: 'Pollution report submitted',
  subtitle: `${report.severity} severity report logged at ${report.location.latitude.toFixed(3)}, ${report.location.longitude.toFixed(3)}.`,
  points: pointsEarned,
  timestamp: report.createdAt,
});

const createRewardLogItem = (report: PollutionReport, pointsEarned: number, reason: string): RewardLogItem => ({
  id: `reward-${report.id}`,
  reportId: report.id,
  timestamp: report.createdAt,
  pointsEarned,
  reason,
  location: report.location,
  severity: report.severity,
});

const createRewardEvent = (pointsEarned: number, timestamp: string): RewardEarnedEvent => ({
  id: `reward-event-${timestamp}`,
  title: `+${pointsEarned} Eco Points Earned`,
  message: 'Great job protecting marine biodiversity',
  points: pointsEarned,
  timestamp,
});

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      hydrated: false,
      role: null,
      phone: '',
      email: '',
      authenticated: false,
      onboardingComplete: false,
      otpHint: '',
      vesselProfile: defaultProfile,
      loraPaired: false,
      locationGranted: false,
      offlineModeEnabled: true,
      connectionStatus: 'online',
      mapLayers: defaultLayers,
      currentLocationIndex: 0,
      currentLocationOverride: null,
      marineConditions: null,
      selectedRoute: null,
      routeProgress: 0,
      alerts: seededAlerts,
      reports: [],
      rewards: rewardSummary,
      sosHistory: [],
      sosQueue: [],
      sosInFlight: false,
      lastSosId: null,
      syncInFlight: false,
      lastSyncAt: null,
      setHydrated: () => set({ hydrated: true }),
      selectRole: (role) => set({ role }),
      setPhone: (phone) => set({ phone }),
      setEmail: (email) => set({ email }),
      setOtpHint: (otpHint) => set({ otpHint }),
      setAuthenticated: (authenticated) => set({ authenticated }),
      saveVesselProfile: (vesselProfile) => set({ vesselProfile }),
      setLoraPaired: (loraPaired) => set({ loraPaired }),
      setLocationGranted: (locationGranted) => set({ locationGranted }),
      setOfflineModeEnabled: (offlineModeEnabled) => set({ offlineModeEnabled }),
      completeOnboarding: () => set({ onboardingComplete: true }),
      toggleLayer: (layer) =>
        set((state) => ({
          mapLayers: {
            ...state.mapLayers,
            [layer]: !state.mapLayers[layer],
          },
        })),
      setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
      cycleLocation: (currentLocationIndex) => set({ currentLocationIndex }),
      setCurrentLocation: (currentLocationOverride) => set({ currentLocationOverride }),
      setMarineConditions: (marineConditions) => set({ marineConditions }),
      setRoute: (selectedRoute) => set({ selectedRoute, routeProgress: 0 }),
      setRouteProgress: (routeProgress) => set({ routeProgress }),
      addAlert: (alert) => set((state) => ({ alerts: [alert, ...state.alerts] })),
      addReport: (report) => {
        const createdAt = new Date().toISOString();
        const createdReport: PollutionReport = {
          ...report,
          id: `report-${Date.now()}`,
          createdAt,
          synced: false,
        };
        const { pointsEarned, reason } = calculateReportReward(report);
        const contribution = createContribution(createdReport, pointsEarned);
        const rewardLogItem = createRewardLogItem(createdReport, pointsEarned, reason);
        const rewardEvent = createRewardEvent(pointsEarned, createdAt);

        set((state) => {
          const trustScore = Math.min(100, state.rewards.trustScore + (createdReport.severity === 'Critical' ? 2 : 1));
          const streakDays = state.rewards.streakDays + 1;
          const ecoPoints = state.rewards.ecoPoints + pointsEarned;
          const localCaptainIndex = state.rewards.leaderboard.findIndex((entry) => entry.id === 'lb-local');
          const leaderboard =
            localCaptainIndex >= 0
              ? state.rewards.leaderboard
                  .map((entry, index) =>
                    index === localCaptainIndex
                      ? {
                          ...entry,
                          points: ecoPoints,
                          streak: streakDays,
                          role: state.role ?? entry.role,
                        }
                      : entry
                  )
                  .sort((a, b) => b.points - a.points)
              : [
                  {
                    id: 'lb-local',
                    name: state.vesselProfile.vesselName || 'Captain BlueWave',
                    role: state.role ?? 'Fisherman',
                    points: ecoPoints,
                    streak: streakDays,
                  },
                  ...state.rewards.leaderboard,
                ].sort((a, b) => b.points - a.points);

          return {
            reports: [createdReport, ...state.reports],
            rewards: {
              ...state.rewards,
              ecoPoints,
              streakDays,
              trustScore,
              badge: badgeForTrustScore(trustScore),
              badgesUnlocked: mergeBadges(state.rewards.badgesUnlocked, trustScore, streakDays),
              leaderboard,
              recentContributions: [contribution, ...state.rewards.recentContributions].slice(0, 8),
              rewardLog: [rewardLogItem, ...state.rewards.rewardLog].slice(0, 30),
              lastRewardEarned: rewardEvent,
            },
          };
        });

        return {
          report: createdReport,
          rewardEvent,
        };
      },
      enqueueSos: (record) =>
        set((state) => ({
          sosHistory: [record, ...state.sosHistory].slice(0, 25),
          sosQueue: record.queued ? [record, ...state.sosQueue].slice(0, 10) : state.sosQueue,
          lastSosId: record.id,
        })),
      markSosSending: (sosInFlight) => set({ sosInFlight }),
      markSosDelivered: (localId, remoteAlertId) =>
        set((state) => ({
          sosHistory: state.sosHistory.map((item) =>
            item.id === localId
              ? {
                  ...item,
                  id: remoteAlertId ?? item.id,
                  queued: false,
                  syncError: null,
                  updatedAt: new Date().toISOString(),
                }
              : item
          ),
          sosQueue: state.sosQueue.filter((item) => item.id !== localId),
          lastSosId: remoteAlertId ?? localId,
        })),
      markSosFailed: (localId, error) =>
        set((state) => {
          const updatedAt = new Date().toISOString();
          const queuedRecord = state.sosHistory.find((item) => item.id === localId);
          const nextQueuedRecord = queuedRecord
            ? {
                ...queuedRecord,
                queued: true,
                syncError: error,
                updatedAt,
              }
            : null;

          return {
            sosHistory: state.sosHistory.map((item) =>
              item.id === localId
                ? {
                    ...item,
                    queued: true,
                    syncError: error,
                    updatedAt,
                  }
                : item
            ),
            sosQueue: state.sosQueue.some((item) => item.id === localId)
              ? state.sosQueue
              : nextQueuedRecord
                ? [nextQueuedRecord, ...state.sosQueue].slice(0, 10)
                : state.sosQueue,
          };
        }),
      acknowledgeSosLocally: (id) =>
        set((state) => ({
          sosHistory: state.sosHistory.map((item) =>
            item.id === id
              ? { ...item, status: 'acknowledged', updatedAt: new Date().toISOString() }
              : item
          ),
        })),
      resolveSosLocally: (id) =>
        set((state) => ({
          sosHistory: state.sosHistory.map((item) =>
            item.id === id
              ? { ...item, status: 'resolved', updatedAt: new Date().toISOString() }
              : item
          ),
        })),
      replaceReports: (reports) => set({ reports }),
      markSyncing: (syncInFlight) => set({ syncInFlight }),
      setLastSyncAt: (lastSyncAt) => set({ lastSyncAt }),
      attachMediaToLatestDraft: (media) => {
        const reports = get().reports;
        if (!reports.length) {
          return;
        }
        const [latest, ...rest] = reports;
        set({
          reports: [
            {
              ...latest,
              media: [...latest.media, media],
            },
            ...rest,
          ],
        });
      },
    }),
    {
      name: 'oceanmind-mobile-store-v5',
      storage: createJSONStorage(() => AsyncStorage),
      onRehydrateStorage: () => () => {
        useAppStore.getState().setHydrated();
      },
      partialize: (state) => ({
        role: state.role,
        phone: state.phone,
        email: state.email,
        authenticated: state.authenticated,
        onboardingComplete: state.onboardingComplete,
        otpHint: state.otpHint,
        vesselProfile: state.vesselProfile,
        loraPaired: state.loraPaired,
        locationGranted: state.locationGranted,
        offlineModeEnabled: state.offlineModeEnabled,
        mapLayers: state.mapLayers,
        currentLocationOverride: state.currentLocationOverride,
        marineConditions: state.marineConditions,
        selectedRoute: state.selectedRoute,
        alerts: state.alerts,
        reports: state.reports,
        rewards: state.rewards,
        sosHistory: state.sosHistory,
        sosQueue: state.sosQueue,
        lastSosId: state.lastSosId,
        lastSyncAt: state.lastSyncAt,
      }),
    }
  )
);

export const selectCurrentLocation = (state: AppState): Coordinate => {
  return state.currentLocationOverride ?? boatPath[state.currentLocationIndex] ?? boatPath[0];
};
