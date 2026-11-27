import { useMemo, useState } from 'react';
import { departureSlots, longDistanceRank, sampleLongDuration, sampleLongFare } from './long-distance-data';
import { departureToDate, toDepartureValue } from './departure-time';
import { hasCoordinates } from './local-places';
import type { ExploreModel } from './use-explore-state';
import type { TripMapPreview } from './trip-options';

type Step = 'departures' | 'reserve' | 'ticket';
type Choice = { key: string; date: string; time: string; seats: number; step: Step; reference: string };
export function useLongDistance(m: ExploreModel) {
  const [openedAt] = useState(() => new Date());
  const today = toDepartureValue(openedAt).slice(0, 10);
  const nowTime = toDepartureValue(openedAt).slice(11, 16);
  const tomorrow = toDepartureValue(new Date(openedAt.getTime() + 86400000)).slice(0, 10);
  const defaultDate = m.plannedFor?.slice(0, 10) || (departureSlots.some((time) => time > nowTime) ? today : tomorrow);
  const key = `${m.origin?.latitude}:${m.origin?.longitude}:${m.route.id}:${m.plannedFor || ''}`;
  const [stored, setStored] = useState<Choice | null>(null);
  const choice: Choice = stored?.key === key ? stored : { key, date: defaultDate, time: '', seats: 1, step: 'departures', reference: '' };
  const cutoff = choice.date === today ? nowTime : '';
  const requestedTime = choice.date === m.plannedFor?.slice(0, 10) ? m.plannedFor.slice(11, 16) : '';
  const times = choice.date < today ? [] : departureSlots.filter((time) => time > cutoff && time >= requestedTime);
  const selectedTime = times.includes(choice.time) ? choice.time : times[0] || '';
  const active = m.travelMode === 'Long distance' && m.tripActive;
  const originLat = m.origin?.latitude;
  const originLon = m.origin?.longitude;
  const endLat = m.destinationPlace?.latitude;
  const endLon = m.destinationPlace?.longitude;
  const rank = useMemo(() => originLat !== undefined && originLon !== undefined ? longDistanceRank({ latitude: originLat, longitude: originLon }) : null, [originLat, originLon]);
  const fare = rank && hasCoordinates(m.destinationPlace) ? sampleLongFare(rank, m.destinationPlace) : 180;
  const rideMinutes = rank && hasCoordinates(m.destinationPlace) ? sampleLongDuration(rank, m.destinationPlace) : 180;
  const departure = selectedTime ? `${choice.date}T${selectedTime}` : '';
  const arrival = departure ? toDepartureValue(new Date(departureToDate(departure).getTime() + rideMinutes * 60000)) : '';
  const map = useMemo<TripMapPreview | null>(() => active && rank && originLat !== undefined && originLon !== undefined ? {
    mode: 'long-distance', rankName: rank.name, start: { latitude: originLat, longitude: originLon }, pickup: rank,
    end: endLat !== undefined && endLon !== undefined ? { latitude: endLat, longitude: endLon } : null,
    stage: 'overview', selectedId: '', plate: '', stop: '', walkMinutes: 0, dropoff: null, terminus: null,
    finalDestination: m.route.name, arrivalWalkMetres: null, arrivalWalkMinutes: null,
  } : null, [active, rank, originLat, originLon, endLat, endLon, m.route.name]);
  function update(patch: Partial<Choice>) { setStored({ ...choice, time: selectedTime, ...patch }); }
  function goBack() { if (choice.step === 'ticket') update({ step: 'departures' }); else if (choice.step === 'reserve') update({ step: 'departures' }); else m.goBack(); }
  function confirm() {
    if (!selectedTime || m.offline || choice.date < today) return;
    update({ step: 'ticket', reference: `ZL-${crypto.randomUUID().slice(0, 8).toUpperCase()}` });
  }
  return { active, map, rank, choice, today, times, selectedTime, departure, arrival, fare, rideMinutes, update, goBack, confirm };
}
export type LongDistanceModel = ReturnType<typeof useLongDistance>;
