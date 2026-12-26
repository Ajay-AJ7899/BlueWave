import { Ionicons } from '@expo/vector-icons';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import MapView, { Marker, Polygon, Polyline } from 'react-native-maps';
import Svg, { Circle, Line, Polygon as SvgPolygon, Polyline as SvgPolyline } from 'react-native-svg';

import { GlassCard } from '../components/GlassCard';
import { StatPill } from '../components/StatPill';
import { cleanupMarkers, marineZones, trafficMarkers } from '../data/mockData';
import { MainTabParamList, RootStackParamList } from '../navigation/types';
import { useAppStore, selectCurrentLocation } from '../store/useAppStore';
import { theme } from '../theme';
import { Coordinate } from '../types';
import { centroid } from '../utils/geo';
import { formatTimeAgo } from '../utils/format';

type Props = BottomTabScreenProps<MainTabParamList, 'Map'>;

const polygonPalette = {
  safe: { fill: 'rgba(47, 157, 255, 0.18)', stroke: '#2D90FF' },
  restricted: { fill: 'rgba(246, 97, 97, 0.18)', stroke: '#F66161' },
  pollution: { fill: 'rgba(243, 178, 59, 0.18)', stroke: '#F3B23B' },
  reserve: { fill: 'rgba(34, 181, 115, 0.16)', stroke: '#22B573' },
};

const canvasWidth = 1000;
const canvasHeight = 1600;

const normalizePoints = (
  points: Coordinate[],
  bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number }
) => {
  return points
    .map((point) => {
      const x = ((point.longitude - bounds.minLng) / Math.max(bounds.maxLng - bounds.minLng, 0.0001)) * canvasWidth;
      const y =
        canvasHeight -
        ((point.latitude - bounds.minLat) / Math.max(bounds.maxLat - bounds.minLat, 0.0001)) * canvasHeight;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
};

const toCanvasPoint = (
  point: Coordinate,
  bounds: { minLat: number; maxLat: number; minLng: number; maxLng: number }
) => {
  return {
    x: ((point.longitude - bounds.minLng) / Math.max(bounds.maxLng - bounds.minLng, 0.0001)) * canvasWidth,
    y:
      canvasHeight -
      ((point.latitude - bounds.minLat) / Math.max(bounds.maxLat - bounds.minLat, 0.0001)) * canvasHeight,
  };
};

type MarineCanvasFallbackProps = {
  currentLocation: Coordinate;
  layers: ReturnType<typeof useAppStore.getState>['mapLayers'];
  selectedRoute: ReturnType<typeof useAppStore.getState>['selectedRoute'];
  activeRoutePoints: Coordinate[];
};

const MarineCanvasFallback = ({
  currentLocation,
  layers,
  selectedRoute,
  activeRoutePoints,
}: MarineCanvasFallbackProps) => {
  const allCoordinates = [
    currentLocation,
    ...marineZones.flatMap((zone) => zone.points),
    ...cleanupMarkers.map((item) => item.coordinate),
    ...trafficMarkers.map((item) => item.coordinate),
    ...(selectedRoute?.points ?? []),
  ];

  const bounds = allCoordinates.reduce(
    (acc, point) => ({
      minLat: Math.min(acc.minLat, point.latitude),
      maxLat: Math.max(acc.maxLat, point.latitude),
      minLng: Math.min(acc.minLng, point.longitude),
      maxLng: Math.max(acc.maxLng, point.longitude),
    }),
    {
      minLat: allCoordinates[0]?.latitude ?? 0,
      maxLat: allCoordinates[0]?.latitude ?? 1,
      minLng: allCoordinates[0]?.longitude ?? 0,
      maxLng: allCoordinates[0]?.longitude ?? 1,
    }
  );

  const currentPoint = toCanvasPoint(currentLocation, bounds);
  const routeIndicator = selectedRoute
    ? toCanvasPoint(activeRoutePoints[activeRoutePoints.length - 1] ?? currentLocation, bounds)
    : null;

  return (
    <View style={StyleSheet.absoluteFill}>
      <LinearGradient colors={['#F5FAFF', '#E8F2FF', '#DCEBFF']} style={StyleSheet.absoluteFill} />
      <View style={styles.mapTexture}>
        <LineRow top={180} />
        <LineRow top={360} />
        <LineRow top={720} />
        <LineRow top={1080} />
      </View>
      <Svg width="100%" height="100%" viewBox={`0 0 ${canvasWidth} ${canvasHeight}`} style={StyleSheet.absoluteFill}>
        {marineZones.map((zone) => {
          if (zone.type === 'safe' && !layers.safeZones) return null;
          if (zone.type === 'restricted' && !layers.restrictedZones) return null;
          if (zone.type === 'pollution' && !layers.pollutionHotspots) return null;
          if (zone.type === 'reserve' && !layers.reserveAreas) return null;
          const tone = polygonPalette[zone.type as keyof typeof polygonPalette] ?? polygonPalette.safe;
          return (
            <SvgPolygon
              key={zone.id}
              points={normalizePoints(zone.points, bounds)}
              fill={tone.fill}
              stroke={tone.stroke}
              strokeWidth={10}
            />
          );
        })}

        {selectedRoute ? (
          <>
            <SvgPolyline
              points={normalizePoints(selectedRoute.points, bounds)}
              fill="none"
              stroke="rgba(31,111,229,0.22)"
              strokeWidth={16}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <SvgPolyline
              points={normalizePoints(activeRoutePoints, bounds)}
              fill="none"
              stroke={theme.colors.cyan}
              strokeWidth={16}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        ) : null}

        {layers.cleanupMarkers &&
          cleanupMarkers.map((marker) => {
            const point = toCanvasPoint(marker.coordinate, bounds);
            return <Circle key={marker.id} cx={point.x} cy={point.y} r={24} fill="#22B573" opacity={0.9} />;
          })}

        {layers.trafficLayer &&
          trafficMarkers.map((marker) => {
            const point = toCanvasPoint(marker.coordinate, bounds);
            return <Circle key={marker.id} cx={point.x} cy={point.y} r={22} fill="#1F6FE5" opacity={0.9} />;
          })}

        <Circle cx={currentPoint.x} cy={currentPoint.y} r={28} fill="rgba(31,111,229,0.22)" />
        <Circle cx={currentPoint.x} cy={currentPoint.y} r={13} fill={theme.colors.primary} />
        {routeIndicator ? <Circle cx={routeIndicator.x} cy={routeIndicator.y} r={18} fill={theme.colors.cyan} /> : null}
      </Svg>
    </View>
  );
};

const LineRow = ({ top }: { top: number }) => {
  return (
    <>
      <View style={[styles.textureLine, { top, left: '7%', width: '72%', transform: [{ rotate: '16deg' }] }]} />
      <View style={[styles.textureLine, { top, right: '6%', width: '54%', transform: [{ rotate: '-11deg' }] }]} />
    </>
  );
};

export const MapScreen = ({ navigation }: Props) => {
  const rootNavigation = useNavigation<any>();
  const layers = useAppStore((state) => state.mapLayers);
  const alerts = useAppStore((state) => state.alerts);
  const marineConditions = useAppStore((state) => state.marineConditions);
  const selectedRoute = useAppStore((state) => state.selectedRoute);
  const routeProgress = useAppStore((state) => state.routeProgress);
  const setRouteProgress = useAppStore((state) => state.setRouteProgress);
  const toggleLayer = useAppStore((state) => state.toggleLayer);
  const currentLocation = useAppStore(selectCurrentLocation);
  const mapRef = useRef<MapView | null>(null);
  const slide = useRef(new Animated.Value(18)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const [layersOpen, setLayersOpen] = useState(false);
  const [androidCanvasZoom, setAndroidCanvasZoom] = useState(1);
  const [mapRegion, setMapRegion] = useState({
    latitude: currentLocation.latitude,
    longitude: currentLocation.longitude,
    latitudeDelta: 0.06,
    longitudeDelta: 0.05,
  });
  const shouldUseNativeMap = Platform.OS === 'ios';
  const isAndroid = Platform.OS === 'android';
  const showTopOverlay = !isAndroid;
  const showZoneCarousel = !isAndroid;

  const safeZones = marineZones.filter((zone) => zone.type === 'safe');

  const activeRoutePoints = useMemo(() => {
    if (!selectedRoute) {
      return [];
    }
    const visibleCount = Math.max(2, Math.ceil(selectedRoute.points.length * Math.max(routeProgress, 0.2)));
    return selectedRoute.points.slice(0, visibleCount);
  }, [routeProgress, selectedRoute]);

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slide, {
        toValue: 0,
        useNativeDriver: true,
        friction: 8,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, slide]);

  useEffect(() => {
    if (!selectedRoute) {
      return undefined;
    }

    const timer = setInterval(() => {
      const next = (useAppStore.getState().routeProgress + 0.12) % 1;
      setRouteProgress(next);
    }, 1200);

    return () => clearInterval(timer);
  }, [selectedRoute, setRouteProgress]);

  useEffect(() => {
    if (selectedRoute && mapRef.current) {
      mapRef.current.fitToCoordinates(selectedRoute.points, {
        edgePadding: { top: 160, right: 70, bottom: 260, left: 70 },
        animated: true,
      });
    }
  }, [selectedRoute]);

  const changeZoom = (direction: 'in' | 'out') => {
    if (shouldUseNativeMap && mapRef.current) {
      const nextRegion = {
        ...mapRegion,
        latitudeDelta:
          direction === 'in'
            ? Math.max(0.004, mapRegion.latitudeDelta * 0.7)
            : Math.min(0.35, mapRegion.latitudeDelta * 1.35),
        longitudeDelta:
          direction === 'in'
            ? Math.max(0.004, mapRegion.longitudeDelta * 0.7)
            : Math.min(0.35, mapRegion.longitudeDelta * 1.35),
      };
      setMapRegion(nextRegion);
      mapRef.current.animateToRegion(nextRegion, 220);
      return;
    }

    setAndroidCanvasZoom((value) => {
      const next = direction === 'in' ? value + 0.18 : value - 0.18;
      return Math.max(1, Math.min(2.4, next));
    });
  };

  const recenterMap = () => {
    if (shouldUseNativeMap && mapRef.current) {
      const resetRegion = {
        latitude: currentLocation.latitude,
        longitude: currentLocation.longitude,
        latitudeDelta: 0.06,
        longitudeDelta: 0.05,
      };
      setMapRegion(resetRegion);
      mapRef.current.animateToRegion(resetRegion, 260);
      return;
    }

    setAndroidCanvasZoom(1);
  };

  const latestAlert = alerts[0];

  return (
    <View style={styles.container}>
      {shouldUseNativeMap ? (
        <MapView
          ref={mapRef}
          style={StyleSheet.absoluteFill}
          initialRegion={mapRegion}
          onRegionChangeComplete={setMapRegion}
          showsCompass={false}
          showsScale={false}
          rotateEnabled={false}
          zoomEnabled
          zoomTapEnabled
          zoomControlEnabled={false}
          pitchEnabled={false}
        >
          {marineZones.map((zone) => {
            if (zone.type === 'safe' && !layers.safeZones) return null;
            if (zone.type === 'restricted' && !layers.restrictedZones) return null;
            if (zone.type === 'pollution' && !layers.pollutionHotspots) return null;
            if (zone.type === 'reserve' && !layers.reserveAreas) return null;
            const tone = polygonPalette[zone.type as keyof typeof polygonPalette] ?? polygonPalette.safe;
            return (
              <Polygon
                key={zone.id}
                coordinates={zone.points}
                fillColor={tone.fill}
                strokeColor={tone.stroke}
                strokeWidth={2}
              />
            );
          })}
          {layers.cleanupMarkers &&
            cleanupMarkers.map((marker) => (
              <Marker key={marker.id} coordinate={marker.coordinate} title={marker.title} description={marker.subtitle}>
                <View style={[styles.markerBubble, { backgroundColor: '#E8F8F1' }]}>
                  <Ionicons name="leaf-outline" size={18} color={theme.colors.success} />
                </View>
              </Marker>
            ))}
          {layers.trafficLayer &&
            trafficMarkers.map((marker) => (
              <Marker key={marker.id} coordinate={marker.coordinate} title={marker.title}>
                <View style={[styles.markerBubble, { backgroundColor: '#E7F0FF' }]}>
                  <Ionicons name="boat-outline" size={18} color={theme.colors.primary} />
                </View>
              </Marker>
            ))}
          <Marker coordinate={currentLocation} title="Your vessel">
            <View style={styles.currentMarker}>
              <View style={styles.currentMarkerInner} />
            </View>
          </Marker>
          {selectedRoute ? (
            <>
              <Polyline coordinates={selectedRoute.points} strokeWidth={5} strokeColor="rgba(31, 111, 229, 0.15)" />
              <Polyline coordinates={activeRoutePoints} strokeWidth={5} strokeColor={theme.colors.cyan} lineCap="round" />
              <Marker coordinate={activeRoutePoints[activeRoutePoints.length - 1] ?? currentLocation}>
                <View style={styles.routeIndicator}>
                  <Ionicons name="navigate" size={14} color="#FFFFFF" />
                </View>
              </Marker>
            </>
          ) : null}
        </MapView>
      ) : (
        <View style={styles.androidCanvasViewport}>
          <View style={[styles.androidCanvasScale, { transform: [{ scale: androidCanvasZoom }] }]}>
            <MarineCanvasFallback
              currentLocation={currentLocation}
              layers={layers}
              selectedRoute={selectedRoute}
              activeRoutePoints={activeRoutePoints}
            />
          </View>
        </View>
      )}

      {showTopOverlay ? (
        <Animated.View style={[styles.topOverlay, { opacity, transform: [{ translateY: slide }] }]}>
          <GlassCard style={styles.topCardCompact}>
            <View style={styles.compactTopRow}>
              <View style={styles.compactHeading}>
                <Text style={styles.welcome}>OceanMind live map</Text>
                <Text style={styles.routeTitleCompact}>{selectedRoute?.destinationTitle ?? 'No route engaged'}</Text>
              </View>
              <View style={styles.compactStats}>
                <Text style={styles.compactStat}>
                  {selectedRoute ? `${selectedRoute.etaMinutes}m ETA` : marineConditions?.waveHeightM ? `${marineConditions.waveHeightM.toFixed(1)}m waves` : 'Ready'}
                </Text>
                <Text style={[styles.compactStat, { color: latestAlert ? theme.colors.success : theme.colors.primary }]}>
                  {marineConditions?.source === 'open-meteo' ? 'Live' : latestAlert ? 'Alerted' : 'Calm'}
                </Text>
              </View>
            </View>
          </GlassCard>

          {latestAlert ? (
            <GlassCard style={styles.alertCardCompact}>
              <Text style={styles.alertEyebrow}>Live alert · {formatTimeAgo(latestAlert.timestamp)}</Text>
              <Text style={styles.alertTitleCompact}>{latestAlert.title}</Text>
            </GlassCard>
          ) : null}

          {layersOpen ? (
            <GlassCard style={styles.layerPanel} intensity={38}>
              {[
                ['safeZones', 'Safe fishing zones'],
                ['restrictedZones', 'Restricted areas'],
                ['pollutionHotspots', 'Pollution hotspots'],
                ['trafficLayer', 'Vessel traffic'],
                ['reserveAreas', 'Marine reserves'],
                ['cleanupMarkers', 'Cleanup markers'],
              ].map(([key, label]) => (
                <Pressable key={key} onPress={() => toggleLayer(key as any)} style={styles.layerRow}>
                  <Text style={styles.layerLabel}>{label}</Text>
                  <View
                    style={[
                      styles.layerSwitch,
                      { backgroundColor: layers[key as keyof typeof layers] ? theme.colors.primary : '#DCE4F1' },
                    ]}
                  />
                </Pressable>
              ))}
            </GlassCard>
          ) : null}
        </Animated.View>
      ) : null}

      <View style={styles.androidControls}>
        <Pressable onPress={() => setLayersOpen((value) => !value)} style={styles.androidControlButton}>
          <Ionicons name="layers-outline" size={20} color={theme.colors.primary} />
        </Pressable>
        <Pressable onPress={() => changeZoom('in')} style={styles.androidControlButton}>
          <Ionicons name="add" size={22} color={theme.colors.primary} />
        </Pressable>
        <Pressable onPress={() => changeZoom('out')} style={styles.androidControlButton}>
          <Ionicons name="remove" size={22} color={theme.colors.primary} />
        </Pressable>
        <Pressable onPress={recenterMap} style={styles.androidControlButton}>
          <Ionicons name="locate-outline" size={20} color={theme.colors.primary} />
        </Pressable>
      </View>

      {isAndroid && layersOpen ? (
        <GlassCard style={styles.androidLayerPanel} intensity={42}>
          {[
            ['safeZones', 'Safe zones'],
            ['restrictedZones', 'Restricted'],
            ['pollutionHotspots', 'Pollution'],
            ['trafficLayer', 'Traffic'],
            ['reserveAreas', 'Reserves'],
            ['cleanupMarkers', 'Cleanup'],
          ].map(([key, label]) => (
            <Pressable key={key} onPress={() => toggleLayer(key as any)} style={styles.layerRow}>
              <Text style={styles.layerLabel}>{label}</Text>
              <View
                style={[
                  styles.layerSwitch,
                  { backgroundColor: layers[key as keyof typeof layers] ? theme.colors.primary : '#DCE4F1' },
                ]}
              />
            </Pressable>
          ))}
        </GlassCard>
      ) : null}

      {isAndroid ? <View pointerEvents="none" style={styles.androidBottomFill} /> : null}

      <View style={styles.bottomOverlay}>
        {showZoneCarousel ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.zoneScroll}>
            {safeZones.map((zone) => {
              const center = centroid(zone.points);
              return (
                <Pressable
                  key={zone.id}
                  onPress={() => rootNavigation.navigate('RoutePlanner', { zoneId: zone.id })}
                  style={styles.zoneCard}
                >
                  <Text style={styles.zoneName}>{zone.title}</Text>
                  <Text numberOfLines={2} style={styles.zoneMeta}>
                    {zone.description}
                  </Text>
                  <View style={styles.zoneStats}>
                    <Text style={styles.zoneStatText}>Fish density {zone.fishDensity}%</Text>
                    <Text style={styles.zoneStatText}>Score {zone.score}</Text>
                  </View>
                  <Text style={styles.zoneCoord}>
                    {center.latitude.toFixed(3)}, {center.longitude.toFixed(3)}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <View style={styles.androidCompactStrip}>
            <Text style={styles.androidCompactTitle}>{selectedRoute?.destinationTitle ?? 'Marine field view'}</Text>
            <Text style={styles.androidCompactMeta}>
              {selectedRoute
                ? `${selectedRoute.etaMinutes} min ETA · fuel -${selectedRoute.fuelSavingPercent}%`
                : marineConditions
                  ? `Wave ${marineConditions.waveHeightM?.toFixed(1) ?? '--'} m · current ${marineConditions.currentSpeedKmh?.toFixed(1) ?? '--'} km/h · ${marineConditions.source === 'open-meteo' ? 'live feed' : 'fallback feed'}`
                  : 'Pinch, zoom, and navigate with less obstruction'}
            </Text>
          </View>
        )}

        <View style={styles.actionsRow}>
          <Pressable style={styles.actionCard} onPress={() => rootNavigation.navigate('RoutePlanner')}>
            <View style={styles.actionIconShell}>
              <Ionicons name="navigate" size={18} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionText}>Optimize{'\n'}route</Text>
          </Pressable>
          <Pressable style={styles.actionCard} onPress={() => navigation.navigate('Reports')}>
            <View style={styles.actionIconShell}>
              <Ionicons name="camera-outline" size={18} color={theme.colors.primary} />
            </View>
            <Text style={styles.actionText}>New{'\n'}report</Text>
          </Pressable>
          <Pressable style={[styles.actionCard, styles.sosAction]} onPress={() => rootNavigation.navigate('SOS')}>
            <View style={[styles.actionIconShell, styles.sosIconShell]}>
              <Ionicons name="warning-outline" size={18} color="#FFFFFF" />
            </View>
            <Text style={[styles.actionText, { color: '#FFFFFF' }]}>SOS</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
    overflow: 'hidden',
  },
  androidCanvasViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  androidCanvasScale: {
    flex: 1,
  },
  mapTexture: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.52,
  },
  textureLine: {
    position: 'absolute',
    height: 2,
    backgroundColor: 'rgba(77, 130, 196, 0.14)',
    borderRadius: 999,
  },
  topOverlay: {
    position: 'absolute',
    top: 64,
    left: 16,
    right: 16,
    gap: 12,
  },
  topCard: {
    padding: 0,
  },
  topCardCompact: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: theme.spacing.md,
  },
  compactTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  compactHeading: {
    flex: 1,
  },
  compactStats: {
    alignItems: 'flex-end',
    gap: 4,
  },
  compactStat: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '800',
  },
  welcome: {
    color: theme.colors.textMuted,
    fontSize: 13,
    fontWeight: '700',
  },
  routeTitle: {
    marginTop: 6,
    color: theme.colors.text,
    fontSize: 22,
    fontWeight: '800',
  },
  routeTitleCompact: {
    marginTop: 4,
    color: theme.colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: theme.spacing.md,
  },
  circleAction: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.78)',
  },
  alertCard: {
    paddingVertical: 14,
  },
  alertCardCompact: {
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  alertEyebrow: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  alertTitle: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  alertBody: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  alertTitleCompact: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  layerPanel: {
    borderRadius: 24,
  },
  layerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  layerLabel: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  layerSwitch: {
    width: 38,
    height: 22,
    borderRadius: 11,
  },
  markerBubble: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  currentMarker: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(31,111,229,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currentMarkerInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: theme.colors.primary,
  },
  routeIndicator: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: Platform.OS === 'android' ? 76 : 104,
    gap: 10,
  },
  zoneScroll: {
    paddingHorizontal: theme.spacing.md,
    gap: theme.spacing.md,
  },
  zoneCard: {
    width: 205,
    minHeight: 148,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 14,
    ...theme.shadows.card,
  },
  zoneName: {
    color: theme.colors.text,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
  },
  zoneMeta: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 10,
  },
  zoneStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  zoneStatText: {
    color: theme.colors.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  zoneCoord: {
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingBottom: Platform.OS === 'android' ? 8 : 0,
  },
  actionCard: {
    flex: 1,
    minHeight: 72,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.72)',
    ...theme.shadows.card,
  },
  actionIconShell: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(47, 157, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(47, 157, 255, 0.16)',
  },
  sosAction: {
    backgroundColor: theme.colors.critical,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  sosIconShell: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderColor: 'rgba(255,255,255,0.12)',
  },
  actionText: {
    color: theme.colors.text,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 18,
    letterSpacing: -0.2,
  },
  androidControls: {
    position: 'absolute',
    right: 16,
    top: Platform.OS === 'android' ? 74 : 92,
    gap: 10,
  },
  androidControlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...theme.shadows.card,
  },
  androidLayerPanel: {
    position: 'absolute',
    top: 74,
    left: 16,
    right: 78,
  },
  androidCompactStrip: {
    marginHorizontal: theme.spacing.md,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.88)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    ...theme.shadows.card,
  },
  androidCompactTitle: {
    color: theme.colors.text,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 4,
  },
  androidCompactMeta: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  androidBottomFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 220,
    backgroundColor: 'rgba(196, 234, 248, 0.96)',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
  },
});
