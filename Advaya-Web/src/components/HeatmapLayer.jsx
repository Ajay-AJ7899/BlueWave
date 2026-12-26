import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useMap } from 'react-leaflet';

function HeatmapLayer({ points, visible }) {
  const map = useMap();
  const layerGroupRef = useRef(null);
  const paneNameRef = useRef(`pollution-spot-pane-${L.Util.stamp(map)}`);

  useEffect(() => {
    const paneName = paneNameRef.current;

    if (!map.getPane(paneName)) {
      const pane = map.createPane(paneName);
      pane.style.zIndex = '440';
    }
  }, [map]);

  useEffect(() => {
    if (layerGroupRef.current) {
      map.removeLayer(layerGroupRef.current);
      layerGroupRef.current = null;
    }

    if (!visible) {
      return undefined;
    }

    const pollutionSpots = points.flatMap((point) => {
      const center = [point.lat, point.lng];
      const intensity = Math.max(0.5, point.intensity);

      return [
        L.circleMarker(center, {
          pane: paneNameRef.current,
          radius: 28 + intensity * 12,
          stroke: false,
          fillColor: '#facc15',
          fillOpacity: 0.16,
        }),
        L.circleMarker(center, {
          pane: paneNameRef.current,
          radius: 18 + intensity * 8,
          stroke: false,
          fillColor: '#f59e0b',
          fillOpacity: 0.24,
        }),
        L.circleMarker(center, {
          pane: paneNameRef.current,
          radius: 8 + intensity * 5,
          color: '#fde047',
          weight: 2,
          fillColor: '#facc15',
          fillOpacity: 0.92,
        }),
      ];
    });

    layerGroupRef.current = L.layerGroup(pollutionSpots).addTo(map);

    return () => {
      if (layerGroupRef.current) {
        map.removeLayer(layerGroupRef.current);
        layerGroupRef.current = null;
      }
    };
  }, [map, points, visible]);

  return null;
}

export default HeatmapLayer;
