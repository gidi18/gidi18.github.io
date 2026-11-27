import type { JourneyPlace } from './journey-places';
import type { DevicePosition } from './location-types';

export const PLACE_RADIUS_KM = 15;
const endpoint = (process.env.EXPO_PUBLIC_PLACES_URL || 'https://photon.komoot.io').replace(/\/$/, '');
const cache = new Map<string, { expires: number; value: Promise<PhotonData> }>();
let queue: Promise<unknown> = Promise.resolve();
let lastRequest = 0;

type PhotonFeature = { geometry?: { coordinates?: number[] }; properties?: Record<string, unknown> };
type PhotonData = { features?: PhotonFeature[] };
export type NearbyPlaces = { places: JourneyPlace[]; area: string };
export type PlacePoint = Pick<DevicePosition, 'latitude' | 'longitude'>;

export function hasCoordinates(place: { latitude?: number; longitude?: number } | null | undefined): place is PlacePoint {
  return !!place && Number.isFinite(place.latitude) && Number.isFinite(place.longitude) && Math.abs(place.latitude!) <= 90 && Math.abs(place.longitude!) <= 180;
}

export function distanceKm(a: PlacePoint, b: PlacePoint) {
  const radians = (value: number) => value * Math.PI / 180;
  const lat = radians(b.latitude - a.latitude);
  const lon = radians(b.longitude - a.longitude);
  const h = Math.sin(lat / 2) ** 2 + Math.cos(radians(a.latitude)) * Math.cos(radians(b.latitude)) * Math.sin(lon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
}

function request(path: string, params: URLSearchParams) {
  const url = `${endpoint}/${path}?${params}`;
  const previous = cache.get(url);
  if (previous && previous.expires > Date.now()) return previous.value;
  const value: Promise<PhotonData> = queue.catch(() => {}).then(async () => {
    const delay = Math.max(0, 1000 - (Date.now() - lastRequest));
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    lastRequest = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('Place service unavailable');
      const data = await response.json() as PhotonData;
      if (!Array.isArray(data.features)) throw new Error('Invalid place response');
      return data;
    } finally { clearTimeout(timeout); }
  });
  queue = value;
  cache.set(url, { expires: Date.now() + 10 * 60 * 1000, value });
  // Keep location caches in memory only, with a small fixed upper bound.
  if (cache.size > 40) cache.delete(cache.keys().next().value!);
  void value.catch(() => { cache.delete(url); });
  return value;
}

function text(value: unknown) { return typeof value === 'string' ? value.trim() : ''; }
function pretty(value: string) { return value.replace(/_/g, ' ').replace(/^\w/, (letter) => letter.toUpperCase()); }

export function featureToPlace(feature: PhotonFeature, near?: PlacePoint): JourneyPlace | null {
  const coordinates = feature.geometry?.coordinates;
  const props = feature.properties || {};
  const point = { latitude: coordinates?.[1], longitude: coordinates?.[0] };
  const name = text(props.name) || [text(props.housenumber), text(props.street)].filter(Boolean).join(' ');
  if (!name || !hasCoordinates(point)) return null;
  const city = text(props.city) || text(props.district) || text(props.county);
  const type = pretty(text(props.osm_value));
  const distance = near ? distanceKm(near, point) : undefined;
  const detail = [type, city, distance === undefined ? '' : `${distance < 1 ? Math.round(distance * 1000) + ' m' : distance.toFixed(1) + ' km'} away`].filter(Boolean).join(' · ');
  return { id: `osm:${text(props.osm_type)}:${String(props.osm_id || name)}`, name, detail, ...point, city, distanceKm: distance, kind: props.osm_key === 'place' ? 'town' : ['taxi', 'bus_station', 'bus_stop'].includes(text(props.osm_value)) ? 'rank' : 'place', source: 'osm' };
}

export async function findNearbyPlaces(point: PlacePoint): Promise<NearbyPlaces> {
  const rounded = { latitude: Number(point.latitude.toFixed(3)), longitude: Number(point.longitude.toFixed(3)) };
  const params = new URLSearchParams({ lat: String(rounded.latitude), lon: String(rounded.longitude), radius: String(PLACE_RADIUS_KM), limit: '40', lang: 'en' });
  const rankParams = new URLSearchParams(params);
  for (const tag of ['amenity:taxi', 'amenity:bus_station']) rankParams.append('osm_tag', tag);
  const townParams = new URLSearchParams(params);
  for (const tag of ['place:town', 'place:city', 'place:village']) townParams.append('osm_tag', tag);
  const placeParams = new URLSearchParams(params);
  for (const tag of ['amenity', 'shop', 'tourism', 'leisure']) placeParams.append('osm_tag', tag);
  const responses = await Promise.all([request('reverse', placeParams), request('reverse', rankParams), request('reverse', townParams)]);
  const data = { features: responses.flatMap((response) => response.features || []) };
  const candidates = data.features!.map((feature) => featureToPlace(feature, point)).filter((place): place is JourneyPlace => !!place && place.distanceKm! <= PLACE_RADIUS_KM);
  const seen = new Set<string>();
  const places = candidates.sort((a, b) => a.distanceKm! - b.distanceKm!).filter((place) => {
    const identity = `${place.name.toLowerCase()}:${place.latitude?.toFixed(3)}:${place.longitude?.toFixed(3)}`;
    if (seen.has(identity)) return false;
    seen.add(identity); return true;
  });
  const cities = new Map<string, number>();
  for (const place of places) if (place.city) cities.set(place.city, (cities.get(place.city) || 0) + 1);
  const area = [...cities.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 'your starting point';
  return { places, area };
}

/** Only runs on explicit submit; typing filters the cached nearby list locally. */
export async function findPlace(query: string, near?: PlacePoint | null, localOnly = false) {
  const params = new URLSearchParams({ q: query.trim(), limit: '5', lang: 'en', countrycode: process.env.EXPO_PUBLIC_PLACES_COUNTRY || 'ZA' });
  if (near) {
    params.set('lat', String(near.latitude)); params.set('lon', String(near.longitude));
    if (localOnly) {
      const latDelta = PLACE_RADIUS_KM / 111;
      const lonDelta = PLACE_RADIUS_KM / Math.max(1, 111 * Math.cos(near.latitude * Math.PI / 180));
      params.set('bbox', [near.longitude - lonDelta, near.latitude - latDelta, near.longitude + lonDelta, near.latitude + latDelta].join(','));
    }
  }
  const data = await request('api/', params);
  return data.features!.map((feature) => featureToPlace(feature, near || undefined)).find((place): place is JourneyPlace => !!place && (!localOnly || !near || place.distanceKm! <= PLACE_RADIUS_KM)) || null;
}

/** Street address near the illustrative pickup; never invent an address if none is returned. */
export async function findBoardingAddress(point: PlacePoint): Promise<string | null> {
  const params = new URLSearchParams({ lat: String(point.latitude), lon: String(point.longitude), radius: '0.1', limit: '5', lang: 'en' });
  const data = await request('reverse', params);
  for (const feature of data.features || []) {
    const props = feature.properties || {};
    const coordinates = feature.geometry?.coordinates;
    const candidate = { latitude: coordinates?.[1], longitude: coordinates?.[0] };
    const street = text(props.street) || (props.osm_key === 'highway' ? text(props.name) : '');
    if (!street || !hasCoordinates(candidate) || distanceKm(point, candidate) > 0.15) continue;
    const address = [text(props.housenumber), street].filter(Boolean).join(' ');
    const city = text(props.city) || text(props.town) || text(props.village);
    return `Near ${[address, city].filter(Boolean).join(', ')}`;
  }
  return null;
}
