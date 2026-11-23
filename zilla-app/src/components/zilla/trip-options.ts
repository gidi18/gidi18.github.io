import type { JourneyPlace } from './journey-places';
import { distanceKm, hasCoordinates, type PlacePoint } from './local-places';

export const demoTaxis = [
  { id: 'direct', name: 'Direct taxi', badge: 'Suggested · demo', description: 'A simple journey with no taxi changes.', fare: 25, seats: 4, pickupMinutes: 4, rideMinutes: 14, transfers: 0, stop: 'A', offset: [0.0012, 0.0018] },
  { id: 'saver', name: 'Next departure', badge: 'Lower fare · demo', description: 'A little more time to spare, with a lower example fare.', fare: 20, seats: 7, pickupMinutes: 9, rideMinutes: 18, transfers: 0, stop: 'B', offset: [-0.002, 0.0022] },
  { id: 'connect', name: 'Via town centre', badge: '1 taxi change', description: 'An alternative journey with one change along the way.', fare: 30, seats: 2, pickupMinutes: 6, rideMinutes: 22, transfers: 1, stop: 'C', offset: [0.0008, -0.0012] },
] as const;
export type DemoTaxi = typeof demoTaxis[number];
export type TripMapPreview = { start: PlacePoint; pickup: PlacePoint; end: PlacePoint | null; stage: 'overview' | 'walk'; stop: string; walkMinutes: number };
export function demoPickup(origin: JourneyPlace | null, taxi: DemoTaxi) {
  if (!hasCoordinates(origin)) return null;
  const latitude = Math.max(-89.99, Math.min(89.99, origin.latitude + taxi.offset[0]));
  const longitude = ((origin.longitude + taxi.offset[1] + 540) % 360) - 180;
  return { latitude, longitude };
}
export function demoWalk(origin: JourneyPlace | null, taxi: DemoTaxi) {
  const pickup = demoPickup(origin, taxi);
  if (!pickup || !hasCoordinates(origin)) return { metres: 300, minutes: 4 };
  // An illustrative bent line, never a pedestrian routing result.
  const corner = { latitude: origin.latitude, longitude: pickup.longitude };
  const metres = Math.round((distanceKm(origin, corner) + distanceKm(corner, pickup)) * 1000 / 10) * 10;
  return { metres, minutes: Math.max(1, Math.ceil(metres / 75)) };
}
export function makeTripPreview(origin: JourneyPlace | null, end: JourneyPlace | null, taxi: DemoTaxi, stage: TripMapPreview['stage']): TripMapPreview | null {
  const pickup = demoPickup(origin, taxi);
  if (!pickup || !hasCoordinates(origin)) return null;
  return { start: { latitude: origin.latitude, longitude: origin.longitude }, pickup, end: hasCoordinates(end) ? { latitude: end.latitude, longitude: end.longitude } : null, stage, stop: taxi.stop, walkMinutes: demoWalk(origin, taxi).minutes };
}
