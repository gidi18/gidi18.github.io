import type { JourneyPlace } from './journey-places';
import { distanceKm, hasCoordinates, type PlacePoint } from './local-places';

export const demoTaxis = [
  { id: 'direct', name: 'Direct taxi', finalDestination: 'Main taxi rank', passesDestination: true, arrivalWalkTargetMetres: 0, plate: 'ZLA 241 MP', status: 'live', description: 'Passes your destination before continuing to its final stop.', fare: 25, seats: 4, pickupMinutes: 4, rideMinutes: 14, transfers: 0, stop: 'A', offset: [0.0012, 0.0018] },
  { id: 'saver', name: 'Next departure', finalDestination: 'Town centre', passesDestination: false, arrivalWalkTargetMetres: 375, plate: 'ZLA 682 MP', status: 'scheduled', description: 'Ends before your destination, with a short walk to finish your trip.', fare: 20, seats: 7, pickupMinutes: 12, rideMinutes: 18, transfers: 0, stop: 'B', offset: [-0.002, 0.0022] },
  { id: 'connect', name: 'Via town centre', finalDestination: 'Market taxi rank', passesDestination: false, arrivalWalkTargetMetres: 750, plate: 'ZLA 357 MP', status: 'live', description: 'An alternative final stop with a longer walk to your destination.', fare: 30, seats: 2, pickupMinutes: 6, rideMinutes: 22, transfers: 0, stop: 'C', offset: [0.0008, -0.0012] },
] as const;
export type TaxiFilter = 'all' | 'live' | 'scheduled';
/** Prototype ordering: shortest walk after drop-off, then the earliest taxi. */
export function filterTaxis(taxis: readonly DemoTaxi[], filter: TaxiFilter, origin?: JourneyPlace | null, end?: JourneyPlace | null) {
  return taxis.filter((taxi) => filter === 'all' || taxi.status === filter).sort((a, b) => {
    const walkA = taxiJourneyMatch(a, origin || null, end || null).arrivalWalkMetres;
    const walkB = taxiJourneyMatch(b, origin || null, end || null).arrivalWalkMetres;
    return (walkA ?? Infinity) - (walkB ?? Infinity) || a.pickupMinutes - b.pickupMinutes;
  });
}
export type DemoTaxi = typeof demoTaxis[number];
export type TripMapPreview = { start: PlacePoint; pickup: PlacePoint; end: PlacePoint | null; stage: 'overview' | 'walk'; selectedId: string; plate: string; stop: string; walkMinutes: number; dropoff: PlacePoint | null; terminus: PlacePoint | null; finalDestination: string; arrivalWalkMetres: number | null; arrivalWalkMinutes: number | null };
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
/** Sample corridor geometry only. These are not real taxi routes or pedestrian directions. */
export function taxiJourneyMatch(taxi: DemoTaxi, origin: JourneyPlace | null, end: JourneyPlace | null) {
  const dropoffLabel = taxi.passesDestination ? end?.name || 'Your destination' : taxi.finalDestination;
  if (!hasCoordinates(origin) || !hasCoordinates(end)) return { dropoffLabel, finalDestination: taxi.finalDestination, passesDestination: taxi.passesDestination, dropoff: null, terminus: null, arrivalWalkMetres: null, arrivalWalkMinutes: null };
  const tripMetres = distanceKm(origin, end) * 1000;
  const walkMetres = taxi.passesDestination ? 0 : Math.min(taxi.arrivalWalkTargetMetres, tripMetres * (taxi.id === 'saver' ? .4 : .65));
  const fraction = tripMetres > 0 ? walkMetres / tripMetres : 0;
  const dropoff = { latitude: end.latitude + (origin.latitude - end.latitude) * fraction, longitude: end.longitude + (origin.longitude - end.longitude) * fraction };
  const continuation = tripMetres > 0 ? Math.min(2, 800 / tripMetres) : 0;
  const terminus = taxi.passesDestination ? { latitude: Math.max(-89.99, Math.min(89.99, end.latitude + (end.latitude - origin.latitude) * continuation)), longitude: ((end.longitude + (end.longitude - origin.longitude) * continuation + 540) % 360) - 180 } : dropoff;
  const arrivalWalkMetres = Math.round(distanceKm(dropoff, end) * 1000 / 10) * 10;
  return { dropoffLabel, finalDestination: taxi.finalDestination, passesDestination: taxi.passesDestination, dropoff, terminus, arrivalWalkMetres, arrivalWalkMinutes: Math.ceil(arrivalWalkMetres / 75) };
}

export function makeTripPreview(origin: JourneyPlace | null, end: JourneyPlace | null, taxi: DemoTaxi, stage: TripMapPreview['stage']): TripMapPreview | null {
  const pickup = demoPickup(origin, taxi);
  if (!pickup || !hasCoordinates(origin)) return null;
  const match = taxiJourneyMatch(taxi, origin, end);
  return { dropoff: match.dropoff, terminus: match.terminus, finalDestination: match.finalDestination, arrivalWalkMetres: match.arrivalWalkMetres, arrivalWalkMinutes: match.arrivalWalkMinutes, start: { latitude: origin.latitude, longitude: origin.longitude }, pickup, end: hasCoordinates(end) ? { latitude: end.latitude, longitude: end.longitude } : null, stage, selectedId: taxi.id, plate: taxi.plate, stop: taxi.stop, walkMinutes: demoWalk(origin, taxi).minutes };
}
