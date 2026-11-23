const zone = 'Africa/Johannesburg';

/** All prototype trip-planning times are South African time, independent of device timezone. */
export function toDepartureValue(date: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}

export function departureToDate(value: string) {
  return new Date(`${value}:00+02:00`);
}

export function suggestedDeparture(now = new Date()) {
  return toDepartureValue(new Date(Math.ceil((now.getTime() + 60 * 60 * 1000) / 900000) * 900000));
}

export function validateDeparture(value: string, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return 'Choose a date and time.';
  const date = departureToDate(value);
  if (!Number.isFinite(date.getTime()) || toDepartureValue(date) !== value) return 'Choose a valid date and time.';
  if (date.getTime() <= now.getTime()) return 'Choose a time in the future.';
  return '';
}

export function departureLabel(value: string) {
  return new Intl.DateTimeFormat('en-ZA', { timeZone: zone, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(departureToDate(value));
}

/** Illustrative service windows only: no reservations or claims about actual taxi schedules. */
export function sampleFutureInfo(value: string, mode: string) {
  const minutes = Number(value.slice(11, 13)) * 60 + Number(value.slice(14, 16));
  const longDistance = mode === 'Long distance';
  const start = longDistance ? 360 : 300;
  const end = longDistance ? 1080 : 1200;
  const interval = longDistance ? 60 : 30;
  const next = Math.ceil(Math.max(start, minutes) / interval) * interval;
  return {
    window: longDistance ? '06:00–18:00' : '05:00–20:00',
    departure: next < end ? `${String(Math.floor(next / 60)).padStart(2, '0')}:${String(next % 60).padStart(2, '0')}` : null,
  };
}
