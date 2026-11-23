import { useCallback, useEffect, useRef, useState } from 'react';

import type { DevicePosition } from './location-types';

export function useDeviceLocation({ autoStart = false }: { autoStart?: boolean } = {}) {
  const [position, setPosition] = useState<DevicePosition | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState('');
  const watcher = useRef<number | null>(null);
  const generation = useRef(0);
  const completion = useRef<((value: DevicePosition) => void) | null>(null);
  const cancelPendingFix = useCallback(() => { completion.current = null; }, []);
  const stop = useCallback(() => {
    completion.current = null;
    generation.current += 1;
    if (watcher.current !== null) navigator.geolocation.clearWatch(watcher.current);
    watcher.current = null;
    setPosition(null); setRequesting(false); setError('');
  }, []);
  const request = useCallback((onFix?: (value: DevicePosition) => void) => {
    if (onFix) completion.current = onFix;
    if (watcher.current !== null) return;
    if (!onFix) completion.current = null;
    if (!window.isSecureContext) { setError('Location needs HTTPS or localhost. Open the secure website to try it.'); return; }
    if (!navigator.geolocation) { setError('This browser does not support location. You can still explore the sample map.'); return; }
    setRequesting(true); setError('');
    const token = ++generation.current;
    try { watcher.current = navigator.geolocation.watchPosition((value) => {
      if (token !== generation.current) return;
      const point = { latitude: value.coords.latitude, longitude: value.coords.longitude, accuracy: value.coords.accuracy };
      setPosition(point);
      const done = completion.current; completion.current = null; done?.(point);
      setRequesting(false); setError('');
    }, (failure) => {
      if (token !== generation.current) return;
      if (watcher.current !== null) navigator.geolocation.clearWatch(watcher.current);
      watcher.current = null; completion.current = null;
      generation.current += 1;
      setRequesting(false); setPosition(null);
      setError(failure.code === 1 ? 'Location permission was denied. Allow it in your browser settings and try again.' : failure.code === 3 ? 'Finding your location timed out. Please try again.' : 'Your location is unavailable. Check location services and try again.');
    }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }); } catch { watcher.current = null; setRequesting(false); setError('Location could not start. Check your browser permissions and try again.'); }
  }, []);
  useEffect(() => {
    const startup = autoStart && !document.hidden ? setTimeout(request, 0) : undefined;
    const pause = () => { if (document.hidden) stop(); else if (autoStart) request(); };
    document.addEventListener('visibilitychange', pause);
    return () => {
      clearTimeout(startup);
      document.removeEventListener('visibilitychange', pause);
      generation.current += 1;
      if (watcher.current !== null) navigator.geolocation.clearWatch(watcher.current);
      watcher.current = null; completion.current = null;
    };
  }, [autoStart, request, stop]);
  return { position, requesting, error, request, stop, cancelPendingFix };
}
