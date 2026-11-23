import { useEffect, useState } from 'react';

import { findNearbyPlaces, hasCoordinates, type NearbyPlaces } from './local-places';
import type { JourneyPlace } from './journey-places';

export function useNearbyPlaces(origin: JourneyPlace | null, enabled: boolean) {
  const latitude = origin?.latitude;
  const longitude = origin?.longitude;
  const key = enabled && hasCoordinates(origin) ? `${latitude!.toFixed(3)},${longitude!.toFixed(3)}` : '';
  const [retryCount, setRetryCount] = useState(0);
  const [result, setResult] = useState<{ key: string; data?: NearbyPlaces; error?: string }>({ key: '' });
  useEffect(() => {
    if (!key || latitude === undefined || longitude === undefined) return;
    let cancelled = false;
    void findNearbyPlaces({ latitude, longitude }).then((data) => {
      if (!cancelled) setResult({ key, data });
    }).catch(() => {
      if (!cancelled) setResult({ key, error: 'Nearby places could not load. Check your connection and try again.' });
    });
    return () => { cancelled = true; };
  }, [key, latitude, longitude, retryCount]);
  const current = result.key === key ? result : undefined;
  return { places: current?.data?.places || [], area: current?.data?.area || origin?.city || 'your starting point', loading: !!key && !current?.data && !current?.error, error: current?.error || '', retry: () => { setResult({ key }); setRetryCount((value) => value + 1); } };
}
