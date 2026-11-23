import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { DevicePosition } from './location-types';

export function useDeviceLocation({ autoStart = false }: { autoStart?: boolean } = {}) {
  const [position, setPosition] = useState<DevicePosition | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState('');
  const watcher = useRef<Location.LocationSubscription | null>(null);
  const generation = useRef(0);
  const completion = useRef<((value: DevicePosition) => void) | null>(null);
  const cancelPendingFix = useCallback(() => { completion.current = null; }, []);
  const busy = useRef(false);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const stop = useCallback(() => {
    completion.current = null;
    generation.current += 1; busy.current = false;
    watcher.current?.remove(); watcher.current = null; clearTimeout(timeout.current);
    setPosition(null); setRequesting(false); setError('');
  }, []);
  const request = useCallback(async (onFix?: (value: DevicePosition) => void) => {
    if (onFix) completion.current = onFix;
    if (busy.current || watcher.current) return;
    if (!onFix) completion.current = null;
    busy.current = true;
    const token = ++generation.current;
    setRequesting(true); setError('');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (token !== generation.current) return;
      if (!permission.granted) { setError('Location permission was denied. Allow location for Expo Go in Settings and try again.'); setRequesting(false); return; }
      if (!await Location.hasServicesEnabledAsync()) { if (token === generation.current) { setError('Turn on your device location services and try again.'); setRequesting(false); } return; }
      if (token !== generation.current) return;
      timeout.current = setTimeout(() => {
        if (token !== generation.current) return;
        generation.current += 1; watcher.current?.remove(); watcher.current = null; busy.current = false;
        setRequesting(false); setError('Finding your location timed out. Please try again.');
      }, 20000);
      const subscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 3000 }, (value) => {
        if (token !== generation.current) return;
        clearTimeout(timeout.current);
        const point = { latitude: value.coords.latitude, longitude: value.coords.longitude, accuracy: value.coords.accuracy ?? 0 };
        setPosition(point);
        const done = completion.current; completion.current = null; done?.(point);
        setRequesting(false); setError('');
      }, () => {
        if (token !== generation.current) return;
        clearTimeout(timeout.current); generation.current += 1;
        watcher.current?.remove(); watcher.current = null; busy.current = false;
        setRequesting(false); setPosition(null); setError('Your location is unavailable. Check location services and try again.');
      });
      if (token !== generation.current) subscription.remove();
      else watcher.current = subscription;
    } catch {
      if (token === generation.current) { clearTimeout(timeout.current); setRequesting(false); setError('Could not get your location. Check location permission and try again.'); }
    } finally { if (token === generation.current) busy.current = false; }
  }, []);
  useEffect(() => {
    const startup = autoStart ? setTimeout(() => { void request(); }, 0) : undefined;
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'background') stop();
      else if (state === 'active' && autoStart) void request();
    });
    return () => { clearTimeout(startup); listener.remove(); generation.current += 1; clearTimeout(timeout.current); watcher.current?.remove(); watcher.current = null; busy.current = false; completion.current = null; };
  }, [autoStart, request, stop]);
  return { position, requesting, error, request, stop, cancelPendingFix };
}
