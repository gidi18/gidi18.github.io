import { destinations, ranks, type Destination } from './sample-data';
import type { DevicePosition } from './location-types';

export type JourneyPlace = { id: string; name: string; detail: string; latitude?: number; longitude?: number; city?: string; distanceKm?: number; kind?: 'rank' | 'town' | 'place'; source?: 'osm' };
export type JourneyLocation = { position: DevicePosition | null; requesting: boolean; error: string; request: (onFix?: (position: DevicePosition) => void) => void | Promise<void>; cancelPendingFix: () => void };

export const suggestedStarts: JourneyPlace[] = [
  { id: 'johannesburg-cbd', name: 'Johannesburg CBD', detail: 'City centre · sample place' },
  ...ranks.map((rank) => ({ id: rank.id, name: rank.name, detail: `${rank.area} · sample rank`, latitude: rank.lat, longitude: rank.lng })),
  ...destinations.map((place) => ({ id: place.id, name: place.name, detail: `${place.area} · sample place` })),
];

export function customPlace(name: string): JourneyPlace {
  return { id: `custom:${name.trim().toLowerCase()}`, name: name.trim(), detail: 'Your chosen place · preview' };
}

export function placeToDestination(place: JourneyPlace, mode: string): Destination {
  return (place.source !== 'osm' && destinations.find((item) => item.name.toLowerCase() === place.name.toLowerCase())) || {
    id: place.id, name: place.name, area: mode, rank: 'No sample boarding rank for this journey', fare: 'Unavailable', time: 'Unavailable', custom: true,
  };
}

export function currentPlace(position: DevicePosition): JourneyPlace {
  return { id: 'current-location', name: 'Current location', detail: 'Your device location', latitude: position.latitude, longitude: position.longitude };
}
