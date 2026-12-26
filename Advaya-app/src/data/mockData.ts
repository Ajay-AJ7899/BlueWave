import {
  AlertItem,
  Contribution,
  Coordinate,
  LeaderboardEntry,
  MarineLayers,
  MarineZone,
  RewardSummary,
  Role,
  RoutePlan,
} from '../types';
import { centroid, interpolateRoute } from '../utils/geo';

export const defaultLayers: MarineLayers = {
  safeZones: true,
  restrictedZones: true,
  pollutionHotspots: true,
  trafficLayer: true,
  reserveAreas: true,
  cleanupMarkers: true,
};

export const roles: { title: Role; subtitle: string; tint: string }[] = [
  { title: 'Fisherman', subtitle: 'Daily operations, catches, and route execution', tint: '#DCEBFF' },
  { title: 'Volunteer', subtitle: 'Cleanup tracking, photo reporting, and relay support', tint: '#DFF8F3' },
  { title: 'Coastal Officer', subtitle: 'Marine oversight, alerts, and emergency control', tint: '#E7F0FF' },
  { title: 'Research Vessel', subtitle: 'Survey missions, reserve monitoring, and samples', tint: '#EAF5FF' },
];

export const boatPath: Coordinate[] = [
  { latitude: 13.0489, longitude: 80.2836 },
  { latitude: 13.0505, longitude: 80.2883 },
  { latitude: 13.0541, longitude: 80.2941 },
  { latitude: 13.0582, longitude: 80.2993 },
  { latitude: 13.0643, longitude: 80.3047 },
  { latitude: 13.0695, longitude: 80.3116 },
];

export const marineZones: MarineZone[] = [
  {
    id: 'zone-safe-01',
    title: 'Pelagic Safe Zone Alpha',
    type: 'safe',
    description: 'High sardine probability with calm current drift and low traffic density.',
    score: 92,
    fishDensity: 87,
    points: [
      { latitude: 13.0741, longitude: 80.3127 },
      { latitude: 13.0793, longitude: 80.3195 },
      { latitude: 13.073, longitude: 80.3267 },
      { latitude: 13.0654, longitude: 80.3198 },
    ],
  },
  {
    id: 'zone-safe-02',
    title: 'Blue Net Corridor',
    type: 'safe',
    description: 'Fuel efficient approach with verified net-safe depth and strong shoal confidence.',
    score: 88,
    fishDensity: 81,
    points: [
      { latitude: 13.0449, longitude: 80.3048 },
      { latitude: 13.0502, longitude: 80.3116 },
      { latitude: 13.0418, longitude: 80.3171 },
      { latitude: 13.0368, longitude: 80.3096 },
    ],
  },
  {
    id: 'zone-restrict-01',
    title: 'Coast Guard Exclusion',
    type: 'restricted',
    description: 'Temporary tanker approach lane. Avoid until 18:40 local time.',
    restrictionReason: 'Active tanker traffic and patrol notice',
    points: [
      { latitude: 13.0609, longitude: 80.2871 },
      { latitude: 13.0674, longitude: 80.2919 },
      { latitude: 13.0627, longitude: 80.2998 },
      { latitude: 13.0569, longitude: 80.2952 },
    ],
  },
  {
    id: 'zone-pollution-01',
    title: 'Oil Sheen Hotspot',
    type: 'pollution',
    description: 'Observed spill sheen and reported floating debris in this patch.',
    points: [
      { latitude: 13.0562, longitude: 80.3078 },
      { latitude: 13.0591, longitude: 80.3117 },
      { latitude: 13.0547, longitude: 80.3152 },
      { latitude: 13.0519, longitude: 80.3112 },
    ],
  },
  {
    id: 'zone-reserve-01',
    title: 'Marine Reserve Buffer',
    type: 'reserve',
    description: 'Protected coral regeneration area. Transit only, no fishing activity.',
    points: [
      { latitude: 13.0821, longitude: 80.2967 },
      { latitude: 13.0876, longitude: 80.3048 },
      { latitude: 13.0808, longitude: 80.312 },
      { latitude: 13.0755, longitude: 80.3041 },
    ],
  },
];

export const cleanupMarkers = [
  {
    id: 'cleanup-01',
    title: 'Volunteer Cleanup Buoy',
    coordinate: { latitude: 13.0476, longitude: 80.2965 },
    subtitle: 'Plastic trawl checkpoint',
  },
  {
    id: 'cleanup-02',
    title: 'Net Recovery Point',
    coordinate: { latitude: 13.0714, longitude: 80.3231 },
    subtitle: 'Ghost net retrieval team',
  },
];

export const trafficMarkers = [
  {
    id: 'traffic-01',
    title: 'Cargo Vessel MV Seabridge',
    coordinate: { latitude: 13.0647, longitude: 80.2882 },
  },
  {
    id: 'traffic-02',
    title: 'Research Patrol Delta',
    coordinate: { latitude: 13.0862, longitude: 80.3095 },
  },
];

export const seededAlerts: AlertItem[] = [
  {
    id: 'alert-1',
    title: 'Weather shift at 16:30',
    body: 'Crosswind expected from the south-east. Route optimizer now favors northern entry into Safe Zone Alpha.',
    severity: 'high',
    timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    category: 'weather',
    actionLabel: 'Review route',
  },
  {
    id: 'alert-2',
    title: 'Tanker corridor active',
    body: 'Cargo convoy entering the exclusion lane. Avoid Coast Guard Exclusion until local clearance notice.',
    severity: 'critical',
    timestamp: new Date(Date.now() - 1000 * 60 * 28).toISOString(),
    category: 'traffic',
    actionLabel: 'Reroute now',
  },
  {
    id: 'alert-3',
    title: 'Cleanup relay request',
    body: 'Volunteer team requests visual confirmation of debris plume near Oil Sheen Hotspot.',
    severity: 'moderate',
    timestamp: new Date(Date.now() - 1000 * 60 * 41).toISOString(),
    category: 'reroute',
    actionLabel: 'Open report',
  },
];

export const leaderboard: LeaderboardEntry[] = [
  { id: 'lb-local', name: 'Captain BlueWave', role: 'Fisherman', points: 2480, streak: 14 },
  { id: 'lb-1', name: 'Captain Arohi', role: 'Fisherman', points: 4520, streak: 18 },
  { id: 'lb-2', name: 'Blue Coast Unit', role: 'Volunteer', points: 4310, streak: 24 },
  { id: 'lb-3', name: 'Officer Kareem', role: 'Coastal Officer', points: 4175, streak: 9 },
  { id: 'lb-4', name: 'RV Sagar Quest', role: 'Research Vessel', points: 4060, streak: 12 },
];

export const recentContributions: Contribution[] = [
  {
    id: 'contrib-1',
    title: 'Hotspot report verified',
    subtitle: 'Oil sheen report synced with exact GPS and media evidence.',
    points: 120,
    timestamp: new Date(Date.now() - 1000 * 60 * 48).toISOString(),
  },
  {
    id: 'contrib-2',
    title: 'Safe route executed',
    subtitle: 'Fuel-efficient route completed while respecting reserve boundaries.',
    points: 80,
    timestamp: new Date(Date.now() - 1000 * 60 * 155).toISOString(),
  },
  {
    id: 'contrib-3',
    title: 'Cleanup buoy reached',
    subtitle: 'Volunteer relay marker was checked in with status confirmation.',
    points: 60,
    timestamp: new Date(Date.now() - 1000 * 60 * 390).toISOString(),
  },
];

export const rewardSummary: RewardSummary = {
  ecoPoints: 2480,
  streakDays: 14,
  trustScore: 93,
  badge: 'Trusted Captain',
  badgesUnlocked: ['Trusted Captain', 'Clean Coast Scout', 'Rapid Reporter'],
  leaderboard,
  recentContributions,
  rewardLog: [],
  lastRewardEarned: null,
};

export const makeRoutePlan = (zoneId: string, start: Coordinate): RoutePlan => {
  const destination = marineZones.find((zone) => zone.id === zoneId) ?? marineZones[0];
  const destinationCenter = centroid(destination.points);
  const routePoints = interpolateRoute(start, destinationCenter, [
    { latitude: start.latitude + 0.0045, longitude: start.longitude + 0.007 },
    { latitude: start.latitude + 0.009, longitude: start.longitude + 0.011 },
    { latitude: destinationCenter.latitude - 0.005, longitude: destinationCenter.longitude - 0.006 },
  ]);

  return {
    id: `route-${destination.id}`,
    destinationZoneId: destination.id,
    destinationTitle: destination.title,
    etaMinutes: destination.id === 'zone-safe-01' ? 26 : 18,
    distanceNm: destination.id === 'zone-safe-01' ? 7.8 : 5.3,
    fuelSavingPercent: destination.id === 'zone-safe-01' ? 17 : 14,
    reasoning: [
      'Avoids tanker exclusion lane and active pollution polygon.',
      'Uses calmer current window from the northern channel.',
      'Cuts 17% projected fuel burn against the direct path.',
    ],
    points: routePoints,
    cachedAt: new Date().toISOString(),
  };
};
