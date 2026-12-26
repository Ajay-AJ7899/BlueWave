import { useEffect } from 'react';
import { useMap } from 'react-leaflet';

function FocusController({ center, zoom = 6 }) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const resizeMap = () => {
      map.invalidateSize({ pan: false, debounceMoveend: true });
    };

    const timers = [
      window.setTimeout(resizeMap, 0),
      window.setTimeout(resizeMap, 180),
      window.setTimeout(resizeMap, 420),
    ];

    const observer = new ResizeObserver(() => {
      resizeMap();
    });

    observer.observe(container);
    window.addEventListener('resize', resizeMap);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', resizeMap);
      timers.forEach((timerId) => window.clearTimeout(timerId));
    };
  }, [map]);

  useEffect(() => {
    if (!center) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      map.invalidateSize({ pan: false, debounceMoveend: true });
      map.flyTo(center, zoom, {
        duration: 0.9,
      });
    }, 40);

    return () => window.clearTimeout(timeoutId);
  }, [center, map, zoom]);

  return null;
}

export default FocusController;
