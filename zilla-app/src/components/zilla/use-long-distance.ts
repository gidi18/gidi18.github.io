import { useMemo, useState } from 'react';
import { departureSlots, longDistanceRank, sampleLongDuration, sampleLongFare } from './long-distance-data';
import { departureToDate, toDepartureValue } from './departure-time';
import { hasCoordinates } from './local-places';
import type { ExploreModel } from './use-explore-state';
import type { TripMapPreview } from './trip-options';

type Step = 'departures' | 'reserve' | 'ticket';
type Choice = { key: string; date: string; time: string; seats: number; step: Step; reference: string };
type Reservation = { reference: string; destination: string; end: { latitude: number; longitude: number } | null; rank: ReturnType<typeof longDistanceRank>; departure: string; arrival: string; fare: number; seats: number; rideMinutes: number };
const storageKey = 'zilla.demo-reservations.v1';
function readReservations(): Reservation[] {
  if (typeof window === 'undefined') return [];
  try {
    const items: unknown = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (!Array.isArray(items)) return [];
    return items.filter((item): item is Reservation => item && /^ZL-[A-F0-9]{8}$/.test(item.reference) && typeof item.destination === 'string' && typeof item.rank?.name === 'string' && typeof item.rank.address === 'string' && hasCoordinates(item.rank) && (item.end === null || hasCoordinates(item.end)) && typeof item.departure === 'string' && typeof item.arrival === 'string' && [item.departure, item.arrival].every((value) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) && Number.isFinite(departureToDate(value).getTime())) && Number.isFinite(item.fare) && item.fare > 0 && Number.isInteger(item.seats) && item.seats >= 1 && item.seats <= 4 && Number.isFinite(item.rideMinutes) && item.rideMinutes > 0).slice(0, 20).map(item => ({ ...item, rank: { ...item.rank, address: item.rank.address.replace(' · demo boarding point', '') } }));
  } catch { return []; }
}
export function useLongDistance(m: ExploreModel) {
  const [openedAt] = useState(() => new Date());
  const [reservations, setReservations] = useState(readReservations);
  const [openedReservation, setOpenedReservation] = useState<Reservation | null>(null);
  const [rankView, setRankView] = useState(false);
  const [storageWarning, setStorageWarning] = useState('');
  const savedTicket = m.panel === 'reservations' ? openedReservation : null;
  const list = m.panel === 'reservations' && !openedReservation;
  const today = toDepartureValue(openedAt).slice(0, 10);
  const nowTime = toDepartureValue(openedAt).slice(11, 16);
  const tomorrow = toDepartureValue(new Date(openedAt.getTime() + 86400000)).slice(0, 10);
  const defaultDate = m.plannedFor?.slice(0, 10) || (departureSlots.some((time) => time > nowTime) ? today : tomorrow);
  const key = `${m.origin?.latitude}:${m.origin?.longitude}:${m.route.id}:${m.plannedFor || ''}`;
  const [stored, setStored] = useState<Choice | null>(null);
  const choice: Choice = savedTicket ? { key: savedTicket.reference, date: savedTicket.departure.slice(0, 10), time: savedTicket.departure.slice(11, 16), seats: savedTicket.seats, step: 'ticket', reference: savedTicket.reference } : stored?.key === key ? stored : { key, date: defaultDate, time: '', seats: 1, step: 'departures', reference: '' };
  const cutoff = choice.date === today ? nowTime : '';
  const requestedTime = choice.date === m.plannedFor?.slice(0, 10) ? m.plannedFor.slice(11, 16) : '';
  const times = choice.date < today ? [] : departureSlots.filter((time) => time > cutoff && time >= requestedTime);
  const selectedTime = choice.step === 'ticket' ? choice.time : times.includes(choice.time) ? choice.time : times[0] || '';
  const active = m.panel === 'reservations' || (m.travelMode === 'Long distance' && m.tripActive);
  const originLat = m.origin?.latitude;
  const originLon = m.origin?.longitude;
  const rank = useMemo(() => savedTicket?.rank || (originLat !== undefined && originLon !== undefined ? longDistanceRank({ latitude: originLat, longitude: originLon }) : null), [savedTicket, originLat, originLon]);
  const destination = savedTicket?.destination || m.route.name;
  const end = savedTicket ? savedTicket.end : hasCoordinates(m.destinationPlace) ? { latitude: m.destinationPlace.latitude, longitude: m.destinationPlace.longitude } : null;
  const endLat = end?.latitude;
  const endLon = end?.longitude;
  const fare = savedTicket?.fare ?? (rank && end ? sampleLongFare(rank, end) : 180);
  const rideMinutes = savedTicket?.rideMinutes ?? (rank && end ? sampleLongDuration(rank, end) : 180);
  const departure = savedTicket?.departure || (selectedTime ? `${choice.date}T${selectedTime}` : '');
  const arrival = savedTicket?.arrival || (departure ? toDepartureValue(new Date(departureToDate(departure).getTime() + rideMinutes * 60000)) : '');
  const arriveAtRank = departure ? toDepartureValue(new Date(departureToDate(departure).getTime() - 15 * 60000)) : '';
  const map = useMemo<TripMapPreview | null>(() => active && !list && rank ? {
    mode: 'long-distance', rankName: rank.name, start: rank,
    pickup: rank, end: !rankView && endLat !== undefined && endLon !== undefined ? { latitude: endLat, longitude: endLon } : null,
    stage: 'overview', selectedId: '', plate: '', stop: '', walkMinutes: 0, dropoff: null, terminus: null,
    finalDestination: destination, arrivalWalkMetres: null, arrivalWalkMinutes: null,
  } : null, [active, list, rank, rankView, endLat, endLon, destination]);
  function update(patch: Partial<Choice>) { setStored({ ...choice, time: selectedTime, ...patch }); setRankView(false); }
  function showReservations() { setOpenedReservation(null); setRankView(false); m.setPanel('reservations'); }
  function openReservation(reservation: Reservation) { setOpenedReservation(reservation); setRankView(false); m.setPanel('reservations'); }
  function goBack() {
    if (rankView) { setRankView(false); return; }
    if (savedTicket) { showReservations(); return; }
    if (list) { m.setPanel('menu'); return; }
    if (choice.step !== 'departures') update({ step: 'departures' }); else m.goBack();
  }
  function confirm() {
    if (!selectedTime || m.offline || choice.date < today || !rank) return;
    const reference = `ZL-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const reservation: Reservation = { reference, destination, end, rank, departure, arrival, fare, seats: choice.seats, rideMinutes };
    const next = [reservation, ...reservations].slice(0, 20);
    setReservations(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); setStorageWarning(''); }
    catch { setStorageWarning('Browser storage is unavailable. This ticket will only last until you refresh.'); }
    update({ step: 'ticket', reference });
  }
  return { active, list, rankView, showRank: () => setRankView(true), map, rank, destination, choice, today, times, selectedTime, departure, arrival, arriveAtRank, fare, rideMinutes, update, goBack, confirm, reservations, showReservations, openReservation, storageWarning };
}
export type LongDistanceModel = ReturnType<typeof useLongDistance>;
