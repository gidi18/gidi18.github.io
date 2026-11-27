import { useEffect, type ReactNode } from 'react';
import NavigationButton from './navigation-button';
import { demoWalk } from './trip-options';
import type { ExploreModel } from './use-explore-state';
import './trip-experience.css';

type Glyph = 'taxi' | 'walk' | 'pin' | 'arrow' | 'offline';
function TripIcon({ name, size = 18 }: { name: Glyph; size?: number }) {
  const paths: Record<Glyph, ReactNode> = {
    taxi: <><path d="M4 16V7a2 2 0 0 1 2-2h11l3 6v5M3 16h18v4H3ZM8 5v6h11M12 5v6M7 16h.01M17 16h.01" /><path d="M6 20v2m12-2v2" /></>,
    walk: <><circle cx="13" cy="3" r="1.5" /><path d="m10 8 3-2 3 5 4 1M5 11l5-3-1 6 4 3 1 5M9 14l-3 8" /></>,
    pin: <><path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    offline: <><path d="M2 2 22 22M3 7a16 16 0 0 1 18 0M6 11a10 10 0 0 1 8-2M9 15a5 5 0 0 1 6 0" /><circle cx="12" cy="20" r="1" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
function metres(value: number) { return value >= 1000 ? `${(value / 1000).toFixed(1)} km` : `${value} m`; }

export default function TripExperience({ model: m }: { model: ExploreModel }) {
  const taxi = m.selectedTaxi;
  const match = m.selectedMatch;
  const detail = m.panel === 'taxi';
  const walking = m.panel === 'walk';
  const boardingWalk = demoWalk(m.origin, taxi);
  const cheapestFare = m.taxiResults.length ? Math.min(...m.taxiResults.map((item) => item.fare)) : null;
  const showCheapest = cheapestFare !== null && m.taxiResults.some((item) => item.fare > cheapestFare);
  const selectedVisible = m.taxiResults.some((item) => item.id === taxi.id);
  useEffect(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }, []);
  const details = [
    ['Taxi’s final stop', match.finalDestination],
    ['Get off at', match.dropoffLabel],
    ['Walk to your destination', match.arrivalWalkMinutes === null ? 'Estimate unavailable' : match.arrivalWalkMinutes === 0 ? 'No walk needed' : `About ${match.arrivalWalkMinutes} min · ${metres(match.arrivalWalkMetres!)}`],
    ['Number plate', taxi.plate],
    ['Boarding stop', `Stop ${taxi.stop}`],
    ['Walk to the boarding stop', `${boardingWalk.minutes} min · ${metres(boardingWalk.metres)}`],
    ['Time in the taxi', `About ${taxi.rideMinutes} min`],
    ['Taxi changes', taxi.transfers ? `${taxi.transfers} change` : 'None'],
  ];
  return <div className="web-trip" data-testid="web-trip">
    <NavigationButton model={m} />
    <button type="button" className="trip-summary" data-testid="journey-summary" aria-label={`Change journey from ${m.origin?.name || 'Current location'} to ${m.route.name}`} onClick={m.editDestination}><span className="trip-summary-start"><TripIcon name="pin" size={12} /><span>{m.origin?.name || 'Current location'}</span></span><strong>{m.route.name}</strong></button>
    <span className="trip-demo">Demo</span>
    <section className={`trip-sheet ${detail ? 'trip-sheet-detail' : walking ? 'trip-sheet-walk' : ''}`} aria-label={detail ? 'Taxi details' : walking ? 'Boarding stop' : 'Available taxis'}>
      <div className="trip-grip" />
      <div className="trip-scroll">
        {m.offline ? <div className="trip-empty" role="status"><TripIcon name="offline" size={30} /><h2>You’re offline.</h2><p>Reconnect to refresh taxi information. Your journey is kept here.</p></div> : walking ? <>
          <h2>Your boarding stop</h2><div className="trip-boarding"><TripIcon name="pin" size={27} /><div><strong>Boarding stop {taxi.stop}</strong><p>{boardingWalk.minutes} min walk · about {metres(boardingWalk.metres)}</p></div></div><p>To {taxi.finalDestination} · {taxi.plate} · R{taxi.fare} per person</p><p className="trip-note">Illustrative stop and path. Confirm the route and fare before boarding.</p>
        </> : detail ? <>
          <div className="trip-detail-title"><span className="trip-small-taxi"><TripIcon name="taxi" size={25} /></span><div><h2>To {taxi.finalDestination}</h2><p>{taxi.status === 'live' ? 'Live' : 'Scheduled'} · {taxi.plate}</p></div></div><p>{taxi.description}</p>
          <div className="trip-metrics"><div><strong>R{taxi.fare}</strong><span>Fare per person</span></div><div><strong>{taxi.pickupMinutes} min</strong><span>{taxi.status === 'scheduled' ? 'Departs in' : 'Arrives at the stop in'}</span></div></div>
          <dl className="trip-detail-rows">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          {boardingWalk.minutes > taxi.pickupMinutes && <p className="trip-timing-note">Your walk takes about {boardingWalk.minutes} minutes; this taxi is due in {taxi.pickupMinutes} minutes.</p>}
          <p className="trip-note">Illustrative routes, fares and walking estimates.</p>
        </> : <>
          <h2>Taxis heading your way</h2>{m.plannedFor && <p className="trip-planned">{m.plannedLabel} SAST</p>}
          <div className="trip-filters" role="tablist" aria-label="Taxi availability">{([{ id: 'all', label: 'All' }, { id: 'live', label: 'Live now' }, { id: 'scheduled', label: 'Scheduled' }] as const).map((filter) => <button type="button" key={filter.id} role="tab" aria-selected={m.taxiFilter === filter.id} className={m.taxiFilter === filter.id ? 'active' : ''} onClick={() => m.changeTaxiFilter(filter.id)}>{filter.label}</button>)}</div>
          {!m.taxiResults.length ? <div className="trip-empty"><TripIcon name="taxi" size={30} /><h3>No taxis heading this way.</h3><p>Try another departure time or destination.</p><button type="button" className="trip-link" onClick={m.openPlanner}>Choose another time</button></div> : <div className="trip-card-list">{m.taxiResults.map((item, index) => {
            const walk = demoWalk(m.origin, item);
            const cheapest = showCheapest && item.fare === cheapestFare;
            const remaining = item.match.arrivalWalkMetres;
            const etaLabel = item.status === 'scheduled' ? 'Departs in' : 'Arrives in';
            const label = [`${etaLabel} ${item.pickupMinutes} minutes`, `To ${item.finalDestination}`, `R${item.fare}`, item.status === 'live' ? 'Live' : 'Scheduled', `${walk.minutes} minute walk to the boarding stop`, index === 0 ? 'Soonest' : '', cheapest ? 'Cheapest' : '', remaining !== null && remaining > 0 ? `Stops ${metres(remaining)} from your destination` : ''].filter(Boolean).join('. ');
            return <button type="button" key={item.id} className={`taxi-result-card ${taxi.id === item.id ? 'selected' : ''}`} data-testid={`taxi-card-${item.id}`} aria-pressed={taxi.id === item.id} aria-label={label} onClick={() => m.selectTaxi(item.id)}>
              <span className="taxi-card-eta"><span>{etaLabel}</span><strong>{item.pickupMinutes}</strong><span>min</span></span>
              <span className="taxi-card-info"><span className="taxi-card-destination"><TripIcon name="taxi" size={19} /><strong>To {item.finalDestination}</strong></span><span className="taxi-card-badges"><span className={`taxi-status ${item.status}`}>{item.status === 'live' ? 'Live' : 'Scheduled'}</span>{index === 0 && <span className="taxi-card-award">Soonest</span>}{cheapest && <span className="taxi-card-award">Cheapest</span>}</span><span className="taxi-card-walk"><TripIcon name="walk" size={15} />{walk.minutes} min walk to board</span>{remaining !== null && remaining > 0 && <span className="taxi-card-exception">Stops {metres(remaining)} from your destination</span>}</span>
              <strong className="taxi-card-fare">R{item.fare}</strong>
            </button>;
          })}</div>}
        </>}
      </div>
      {!walking && <div className="trip-footer"><button type="button" className={`trip-action ${!detail && !m.taxiResults.length ? 'secondary' : ''}`} disabled={!detail && !!m.taxiResults.length && (m.offline || !selectedVisible)} onClick={detail ? m.showBoardingStop : m.taxiResults.length ? () => m.viewTaxi(taxi.id) : m.editDestination}>{detail ? 'See boarding stop' : m.taxiResults.length ? 'View taxi details' : 'Change destination'}<TripIcon name="arrow" size={20} /></button></div>}
    </section>
  </div>;
}
