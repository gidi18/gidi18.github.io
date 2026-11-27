import { useEffect, useRef } from 'react';
import NavigationButton from './navigation-button';
import { durationLabel } from './long-distance-data';
import { departureLabel } from './departure-time';
import type { ExploreModel } from './use-explore-state';
import type { LongDistanceModel } from './use-long-distance';
import './trip-experience.css';
import './long-distance-experience.css';

export default function LongDistanceExperience({ model: m, trip: t }: { model: ExploreModel; trip: LongDistanceModel }) {
  const { choice, rank } = t;
  const scroll = useRef<HTMLDivElement>(null);
  useEffect(() => { scroll.current?.scrollTo({ top: 0 }); }, [choice.step, m.route.id]);
  const reserve = choice.step === 'reserve';
  const ticket = choice.step === 'ticket';
  useEffect(() => {
    function keyboard(event: KeyboardEvent) { if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); t.goBack(); } }
    window.addEventListener('keydown', keyboard, true);
    return () => window.removeEventListener('keydown', keyboard, true);
  }, [t]);
  useEffect(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }, []);
  return <div className="web-trip long-distance-trip" data-testid="long-distance-trip">
    <NavigationButton model={{ ...m, goBack: t.goBack }} />
    <button type="button" className="trip-summary" onClick={m.editDestination} aria-label="Change long-distance destination"><span className="trip-summary-start">Long distance</span><strong>{m.route.name}</strong></button><span className="trip-demo">Demo</span>
    <section className="trip-sheet long-distance-sheet" aria-label={ticket ? 'Demo reservation' : reserve ? 'Reserve seats' : 'Long-distance departures'}>
      <div className="trip-grip" /><div className="trip-scroll" ref={scroll}>
        {m.offline ? <div className="trip-empty" role="status"><h2>You’re offline.</h2><p>Reconnect to view departures or reserve seats. Your selection is kept here.</p></div> : <>
        <h2>{ticket ? 'Your demo reservation' : reserve ? 'Reserve your seats' : 'Choose a departure'}</h2>
        {ticket ? <div className="long-ticket-status" role="status"><strong>Seats reserved · Demo</strong><p>This preview ticket is saved for this session only.</p></div> : <p>{reserve ? 'Check your trip and choose how many seats to reserve.' : 'Scheduled trips to your destination. All departures leave from the rank.'}</p>}
        <div className="long-rank"><span className="long-section-label">BOARD AT THE TAXI RANK</span><strong>{rank?.name || 'Departure taxi rank'}</strong><span>{rank?.address || 'Choose a starting town to see the rank.'}</span></div>
        {choice.step === 'departures' ? <>
          <label className="long-date">Travel date<input type="date" min={t.today} value={choice.date} onChange={(event) => { if (event.target.value && event.target.value >= t.today) t.update({ date: event.target.value, time: '', reference: '' }); }} /></label>
          <div className="long-departures" role="group" aria-label="Scheduled departures">{t.times.map((time, index) => <button type="button" key={time} className={`long-departure ${t.selectedTime === time ? 'selected' : ''}`} aria-pressed={t.selectedTime === time} onClick={() => t.update({ time })} data-testid={`departure-${time}`}><span className="long-departure-time"><strong>{time}</strong><small>Departs · SAST</small></span><span className="long-departure-route"><strong>To {m.route.name}</strong><span className="taxi-status scheduled">Scheduled</span>{index === 0 && <small>Next departure</small>}<small>About {durationLabel(t.rideMinutes)}</small></span><span className="long-departure-fare"><strong>R{t.fare}</strong><small>per person</small></span></button>)}</div>
          {!t.times.length && <div className="trip-empty"><h3>No more departures for this date.</h3><p>Choose another travel date to see sample trips.</p></div>}
        </> : <>
          {ticket && <div className="long-reference"><span>RESERVATION REFERENCE</span><strong>{choice.reference}</strong></div>}
          <dl className="trip-detail-rows"><div><dt>Destination</dt><dd>{m.route.name}</dd></div><div><dt>Departure</dt><dd>{t.departure ? departureLabel(t.departure) : 'Choose a departure'} SAST</dd></div><div><dt>Estimated arrival</dt><dd>{t.arrival ? departureLabel(t.arrival) : '—'} SAST</dd></div><div><dt>Time in the taxi</dt><dd>About {durationLabel(t.rideMinutes)}</dd></div><div><dt>Fare per person</dt><dd>R{t.fare}</dd></div>{ticket && <div><dt>Seats reserved</dt><dd>{choice.seats}</dd></div>}</dl>
          {reserve && <label className="long-seat-choice">Seats to reserve<select aria-label="Seats to reserve" value={choice.seats} onChange={(event) => t.update({ seats: Number(event.target.value) })}>{[1, 2, 3, 4].map((count) => <option key={count} value={count}>{count} {count === 1 ? 'seat' : 'seats'}</option>)}</select></label>}
          <div className="long-total"><span>Total fare</span><strong>R{t.fare * choice.seats}</strong></div>
          <p className="long-arrival-note">Be at the rank 15 minutes before departure. Confirm the taxi and destination before boarding.</p>
        </>}
        </>}
      </div><div className="trip-footer"><p className="trip-footer-note">Sample ranks, times and fares. Demo reservations only; no payment is taken.</p><button type="button" className="trip-action" disabled={m.offline || (!ticket && !t.selectedTime)} onClick={ticket ? m.close : reserve ? t.confirm : () => t.update({ step: 'reserve', reference: '' })}>{ticket ? 'Back to exploring' : reserve ? `Confirm demo reservation · R${t.fare * choice.seats}` : 'Reserve a seat'}</button></div>
    </section>
  </div>;
}
