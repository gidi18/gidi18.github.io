import type { JourneyPlace } from './journey-places';
import { distanceKm, type PlacePoint } from './local-places';

export const longDistanceTowns: JourneyPlace[] = [
  { id: 'ld-durban', name: 'Durban', latitude: -29.8587, longitude: 31.0218 },
  { id: 'ld-johannesburg', name: 'Johannesburg', latitude: -26.2041, longitude: 28.0473 },
  { id: 'ld-pretoria', name: 'Pretoria', latitude: -25.7479, longitude: 28.2293 },
  { id: 'ld-mbombela', name: 'Mbombela', latitude: -25.4753, longitude: 30.9694 },
  { id: 'ld-polokwane', name: 'Polokwane', latitude: -23.9045, longitude: 29.4689 },
  { id: 'ld-cape-town', name: 'Cape Town', latitude: -33.9249, longitude: 18.4241 },
  { id: 'ld-ermelo', name: 'Ermelo', latitude: -26.5333, longitude: 29.9833 },
].map((place) => ({ ...place, detail: 'Long-distance destination · sample trips', kind: 'town' }));

// Approximate town-centre boarding points for the prototype, not verified rank locations.
export function longDistanceRank(origin: PlacePoint) {
  const town = [...longDistanceTowns].sort((a, b) => distanceKm(origin, a as PlacePoint) - distanceKm(origin, b as PlacePoint))[0];
  return { name: `${town.name} taxi rank`, address: `${town.name} town centre · demo boarding point`, latitude: town.latitude!, longitude: town.longitude! };
}
export const departureSlots = ['06:00', '09:00', '12:00', '15:00', '18:00'];
export function sampleLongFare(start: PlacePoint, end: PlacePoint) { return Math.max(80, Math.round(distanceKm(start, end) * 1.2 * .8 / 10) * 10); }
export function sampleLongDuration(start: PlacePoint, end: PlacePoint) { return Math.max(60, Math.round(distanceKm(start, end) * 1.2 / 65 * 60 / 15) * 15); }
export function durationLabel(minutes: number) { const hours = Math.floor(minutes / 60); const rest = minutes % 60; return [hours ? `${hours} hr` : '', rest ? `${rest} min` : ''].filter(Boolean).join(' '); }
