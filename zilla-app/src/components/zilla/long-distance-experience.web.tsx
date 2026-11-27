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
  useEffect(() => { scroll.current?.scrollTo({ top: 0 }); }, [choice.step, choice.reference, t.list, t.rankView, t.destination]);
  const reserve = choice.step === 'reserve';
  const ticket = choice.step === 'ticket';
  useEffect(() => {
    function keyboard(event: KeyboardEvent) { if (event.key === 'Escape') { event.preventDefault(); event.stopImmediatePropagation(); t.goBack(); } }
    window.addEventListener('keydown', keyboard, true);
    return () => window.removeEventListener('keydown', keyboard, true);
  }, [t]);
  useEffect(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }, []);
  function findTrip() { m.selectTravelMode('Long distance'); m.search('Long distance'); }
  const rankContent = <><span className="long-section-label">BOARD AT THE TAXI RANK</span><strong>{rank?.name || 'Departure taxi rank'}</strong><span>{rank?.address || 'Choose a starting town to see the rank.'}</span></>;
  const unavailable = m.offline && !ticket && !t.list && !t.rankView;
  return <div className="web-trip long-distance-trip" data-testid="long-distance-trip">
    <NavigationButton model={{ ...m, goBack: t.goBack }} />
    {ticket || t.list ? <div className="trip-summary"><span className="trip-summary-start">{t.list ? 'Your trips' : 'Long distance'}</span><strong>{t.list ? 'Reservations' : t.destination}</strong></div> : <button type="button" className="trip-summary" onClick={m.editDestination} aria-label="Change long-distance destination"><span className="trip-summary-start">Long distance</span><strong>{t.destination}</strong></button>}<span className="trip-demo">Demo</span>
    <section className={`trip-sheet long-distance-sheet ${t.rankView ? 'long-rank-sheet' : ''}`} aria-label={t.list ? 'Reservations' : t.rankView ? 'Departure rank' : ticket ? 'Demo reservation' : reserve ? 'Reserve seats' : 'Long-distance departures'}>
      <div className="trip-grip" /><div className="trip-scroll" ref={scroll}>
        {t.list ? <>
          <h2>Your reservations</h2><p>Open a ticket to see its departure rank, time and booking details.</p>
          {t.reservations.length ? <div className="long-reservation-list">{t.reservations.map((reservation) => <button type="button" className="long-reservation-card" key={reservation.reference} onClick={() => t.openReservation(reservation)} aria-label={`View reservation ${reservation.reference} to ${reservation.destination}`}><span className="taxi-status scheduled">Demo reservation</span><strong>To {reservation.destination}</strong><span>{departureLabel(reservation.departure)} SAST</span><span>From {reservation.rank.name}</span><span>{reservation.seats} {reservation.seats === 1 ? 'seat' : 'seats'} · R{reservation.fare * reservation.seats}</span><small>{reservation.reference} · View ticket →</small></button>)}</div> : <div className="trip-empty"><h3>No reservations yet.</h3><p>Choose a long-distance departure to reserve a seat.</p></div>}
          <p className="trip-note">Demo tickets are stored on this browser, not shared across devices.</p>
        </> : t.rankView ? <>
          <h2>Departure taxi rank</h2><div className="long-rank">{rankContent}</div>
          <dl className="trip-detail-rows"><div><dt>Taxi leaves</dt><dd>{t.departure ? departureLabel(t.departure) : 'Choose a departure'} SAST</dd></div><div><dt>Be at the rank by</dt><dd>{t.arriveAtRank ? departureLabel(t.arriveAtRank) : '—'} SAST</dd></div><div><dt>Destination</dt><dd>{t.destination}</dd></div></dl>
          <p className="long-arrival-note">The map is centred on the boarding rank. Confirm your taxi and destination before boarding.</p>
        </> : unavailable ? <div className="trip-empty" role="status"><h2>You’re offline.</h2><p>Reconnect to view departures or reserve seats. Your selection is kept here.</p></div> : <>
        <h2>{ticket ? 'Your demo reservation' : reserve ? 'Reserve your seats' : 'Choose a departure'}</h2>
        {ticket ? <div className="long-ticket-status" role="status"><strong>Seats reserved · Demo</strong><p>{t.storageWarning || 'Find this ticket again in Menu → Reservations.'}</p></div> : <p>{reserve ? 'Check your trip and choose how many seats to reserve.' : 'Scheduled trips to your destination. All departures leave from the rank.'}</p>}
        <button type="button" className="long-rank" onClick={t.showRank} aria-label={`View departure rank: ${rank?.name || 'Taxi rank'}`}>{rankContent}<span className="long-rank-link">View rank on map · Departure details →</span></button>
        {choice.step === 'departures' ? <>
          <label className="long-date">Travel date<input type="date" min={t.today} value={choice.date} onChange={(event) => { if (event.target.value && event.target.value >= t.today) t.update({ date: event.target.value, time: '', reference: '' }); }} /></label>
          <div className="long-departures" role="group" aria-label="Scheduled departures">{t.times.map((time, index) => <button type="button" key={time} className={`long-departure ${t.selectedTime === time ? 'selected' : ''}`} aria-pressed={t.selectedTime === time} onClick={() => t.update({ time })} data-testid={`departure-${time}`}><span className="long-departure-time"><strong>{time}</strong><small>Departs · SAST</small></span><span className="long-departure-route"><strong>To {t.destination}</strong><span className="taxi-status scheduled">Scheduled</span>{index === 0 && <small>Next departure</small>}<small>About {durationLabel(t.rideMinutes)}</small></span><span className="long-departure-fare"><strong>R{t.fare}</strong><small>per person</small></span></button>)}</div>
          {!t.times.length && <div className="trip-empty"><h3>No more departures for this date.</h3><p>Choose another travel date to see sample trips.</p></div>}
        </> : <>
          {ticket && <div className="long-reference"><span>RESERVATION REFERENCE</span><strong>{choice.reference}</strong></div>}
          <dl className="trip-detail-rows"><div><dt>Destination</dt><dd>{t.destination}</dd></div><div><dt>Departure</dt><dd>{t.departure ? departureLabel(t.departure) : 'Choose a departure'} SAST</dd></div><div><dt>Be at the rank by</dt><dd>{t.arriveAtRank ? departureLabel(t.arriveAtRank) : '—'} SAST</dd></div><div><dt>Estimated arrival</dt><dd>{t.arrival ? departureLabel(t.arrival) : '—'} SAST</dd></div><div><dt>Time in the taxi</dt><dd>About {durationLabel(t.rideMinutes)}</dd></div><div><dt>Fare per person</dt><dd>R{t.fare}</dd></div>{ticket && <div><dt>Seats reserved</dt><dd>{choice.seats}</dd></div>}</dl>
          {reserve && <label className="long-seat-choice">Seats to reserve<select aria-label="Seats to reserve" value={choice.seats} onChange={(event) => t.update({ seats: Number(event.target.value) })}>{[1, 2, 3, 4].map((count) => <option key={count} value={count}>{count} {count === 1 ? 'seat' : 'seats'}</option>)}</select></label>}
          <div className="long-total"><span>Total fare</span><strong>R{t.fare * choice.seats}</strong></div>
          <p className="long-arrival-note">Be at the rank 15 minutes before departure. Confirm the taxi and destination before boarding.</p>
        </>}
        </>}
      </div><div className="trip-footer"><p className="trip-footer-note">Sample ranks, times and fares. Demo reservations only; no payment is taken.</p><button type="button" className="trip-action" disabled={!ticket && !t.list && !t.rankView && (m.offline || !t.selectedTime)} onClick={t.list ? findTrip : t.rankView ? t.goBack : ticket ? m.close : reserve ? t.confirm : () => t.update({ step: 'reserve', reference: '' })}>{t.list ? 'Find a long-distance trip' : t.rankView ? ticket ? 'Back to reservation' : 'Back to trip' : ticket ? 'Back to exploring' : reserve ? `Confirm demo reservation · R${t.fare * choice.seats}` : 'Reserve a seat'}</button></div>
    </section>
  </div>;
}
