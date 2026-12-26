import * as Location from 'expo-location';

import { Coordinate } from '../../types';

type Listener = (nextLocation: Coordinate) => void;

export const createDeviceLocationStream = async (listener: Listener) => {
  const permission = await Location.getForegroundPermissionsAsync();
  if (!permission.granted) {
    throw new Error('Location permission not granted');
  }

  const current = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  listener({
    latitude: current.coords.latitude,
    longitude: current.coords.longitude,
  });

  const subscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      distanceInterval: 25,
      timeInterval: 12000,
    },
    (update) => {
      listener({
        latitude: update.coords.latitude,
        longitude: update.coords.longitude,
      });
    }
  );

  return () => subscription.remove();
};
