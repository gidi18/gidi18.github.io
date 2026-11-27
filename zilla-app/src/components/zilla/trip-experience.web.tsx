import { useEffect, useState, type ReactNode } from 'react';
import NavigationButton from './navigation-button';
import { distanceKm, findBoardingAddress } from './local-places';
import { demoPickup, demoWalk } from './trip-options';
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
function countdown(seconds: number) { return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`; }
function metres(value: number) { return value >= 1000 ? `${(value / 1000).toFixed(1)} km` : `${value} m`; }

export default function TripExperience({ model: m }: { model: ExploreModel }) {
  const [previewStartedAt] = useState(() => Date.now());
  const taxi = m.selectedTaxi;
  const match = m.selectedMatch;
  const detail = m.panel === 'taxi';
  const walking = m.panel === 'walk';
  const boardingWalk = demoWalk(m.origin, taxi);
  const pickup = demoPickup(m.origin, taxi);
  const pickupLat = pickup?.latitude;
  const pickupLon = pickup?.longitude;
  const addressKey = `${pickupLat}:${pickupLon}`;
  const [boardingAddress, setBoardingAddress] = useState<{ key: string; value: string | null } | null>(null);
  useEffect(() => {
    if (pickupLat === undefined || pickupLon === undefined || m.offline) return;
    let active = true;
    const key = `${pickupLat}:${pickupLon}`;
    void findBoardingAddress({ latitude: pickupLat, longitude: pickupLon }).then(
      (value) => { if (active) setBoardingAddress({ key, value }); },
      () => { if (active) setBoardingAddress({ key, value: null }); },
    );
    return () => { active = false; };
  }, [pickupLat, pickupLon, m.offline]);
  const address = boardingAddress?.key === addressKey ? boardingAddress.value || 'Street address unavailable' : m.offline ? 'Street address unavailable offline' : 'Finding the street address…';
  const directions: string[] = [];
  if (pickup && m.origin?.latitude !== undefined && m.origin.longitude !== undefined) {
    const start = { latitude: m.origin.latitude, longitude: m.origin.longitude };
    const corner = { latitude: start.latitude, longitude: pickup.longitude };
    const firstLeg = Math.round(distanceKm(start, corner) * 1000 / 10) * 10;
    const secondLeg = Math.round(distanceKm(corner, pickup) * 1000 / 10) * 10;
    if (firstLeg > 0) directions.push(`Head ${pickup.longitude >= start.longitude ? 'east' : 'west'} for about ${metres(firstLeg)}.`);
    if (secondLeg > 0) directions.push(`Then head ${pickup.latitude >= start.latitude ? 'north' : 'south'} for about ${metres(secondLeg)} to the stop.`);
  }
  const cheapestFare = m.taxiResults.length ? Math.min(...m.taxiResults.map((item) => item.fare)) : null;
  const showCheapest = cheapestFare !== null && m.taxiResults.some((item) => item.fare > cheapestFare);
  const soonestReachable = m.taxiResults.find((item) => demoWalk(m.origin, item).minutes <= item.pickupMinutes);
  const mayMiss = boardingWalk.minutes > taxi.pickupMinutes;
  const nextTaxi = m.taxiResults.find((item) => item.pickupMinutes > taxi.pickupMinutes && demoWalk(m.origin, item).minutes <= item.pickupMinutes);
  const leaveIn = Math.max(0, taxi.pickupMinutes - boardingWalk.minutes);
  const arrivalTime = new Intl.DateTimeFormat('en-ZA', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Africa/Johannesburg' }).format(new Date(new Date(m.plannedFor || previewStartedAt).getTime() + (taxi.pickupMinutes + taxi.rideMinutes) * 60000));
  const selectedVisible = m.taxiResults.some((item) => item.id === taxi.id);
  useEffect(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); }, []);
  const details = [
    ['Fare per person', `R${taxi.fare}`],
    ['Get off at', match.dropoffLabel],
    ['Walk to your destination', match.arrivalWalkMinutes === null ? 'Estimate unavailable' : match.arrivalWalkMinutes === 0 ? 'No walk needed' : `About ${match.arrivalWalkMinutes} min · ${metres(match.arrivalWalkMetres!)}`],
    ['Time in the taxi', `About ${taxi.rideMinutes} min · arrive ${arrivalTime}`],
  ];
  return <div className="web-trip" data-testid="web-trip">
    <NavigationButton model={m} />
    <button type="button" className="trip-summary" data-testid="journey-summary" aria-label={`Change journey from ${m.origin?.name || 'Current location'} to ${m.route.name}`} onClick={m.editDestination}><span className="trip-summary-start"><TripIcon name="pin" size={12} /><span>{m.origin?.name || 'Current location'}</span></span><strong>{m.route.name}</strong></button>
    <span className="trip-demo">Demo</span>
    <section className={`trip-sheet ${detail ? 'trip-sheet-detail' : walking ? 'trip-sheet-walk' : ''}`} aria-label={detail ? 'Taxi details' : walking ? 'Boarding stop' : 'Available taxis'}>
      <div className="trip-grip" />
      <div className="trip-scroll">
        {m.offline ? <div className="trip-empty" role="status"><TripIcon name="offline" size={30} /><h2>You’re offline.</h2><p>Reconnect to refresh taxi information. Your journey is kept here.</p></div> : walking ? <>
          <div className="trip-tracking" data-testid="taxi-tracking"><div className="trip-tracking-heading"><span className="trip-tracking-dot" /><strong>{m.tracking?.remainingSeconds === 0 ? 'Taxi at the stop' : taxi.status === 'scheduled' ? 'Tracking scheduled taxi' : 'Taxi approaching your stop'}</strong><span className="trip-plate">{taxi.plate}</span></div><div className="trip-tracking-metrics"><div><strong data-testid="taxi-countdown">{m.tracking ? countdown(m.tracking.remainingSeconds) : '—'}</strong><span>{taxi.status === 'scheduled' ? 'until departure' : 'until arrival'}</span></div><div><strong data-testid="taxi-distance">{m.tracking ? metres(m.tracking.distanceMetres) : '—'}</strong><span>from the stop</span></div></div><p className="trip-tracking-status">{m.tracking?.remainingSeconds === 0 ? 'Look for this plate and confirm the destination before boarding.' : 'Position and arrival estimate update every second.'}</p></div><h2>Your boarding stop</h2><div className="trip-boarding"><TripIcon name="pin" size={27} /><div><strong>{address}</strong><p>{boardingWalk.minutes} min walk · about {metres(boardingWalk.metres)}</p></div></div><p>To {taxi.finalDestination} · {taxi.plate} · R{taxi.fare} per person</p><ol className="trip-walk-directions">{directions.map((step) => <li key={step}>{step}</li>)}</ol><p className="trip-note">Simulated taxi tracking. Demo stop and path, not verified street directions.</p>
        </> : detail ? <>
          <div className="trip-detail-title"><span className="trip-small-taxi"><TripIcon name="taxi" size={25} /></span><div><h2>Taxi details</h2><div className="trip-header-badges"><span className="trip-plate">{taxi.plate}</span><span className={`taxi-status ${taxi.status}`}>{taxi.status === 'live' ? 'Live' : 'Scheduled'}</span>{!taxi.transfers && <span className="trip-direct">Direct</span>}</div></div></div>
          <div className={`trip-catchability ${mayMiss ? 'warning' : 'success'}`} role="status" data-testid="catchability"><strong>{mayMiss ? 'You may miss this one.' : 'You’ll make it.'}</strong><span>{mayMiss ? `${boardingWalk.minutes} min walk; taxi ${taxi.status === 'scheduled' ? 'departs' : 'arrives'} in ${taxi.pickupMinutes} min.${nextTaxi ? ` Next taxi: ${nextTaxi.pickupMinutes} min.` : ' Check another taxi.'}` : leaveIn > 0 ? `Leave in ${leaveIn} min to reach the stop in time.` : 'Leave now — there’s no extra time for the walk.'}</span></div>
          <button type="button" className="trip-boarding-address" onClick={m.showBoardingStop} aria-label={`Walking directions to boarding stop: ${address}`}><TripIcon name="pin" size={22} /><span><span className="trip-boarding-label">Boarding stop</span><strong>{address}</strong><span>{boardingWalk.minutes} min walk · {metres(boardingWalk.metres)} · View directions</span></span><TripIcon name="arrow" size={19} /></button>
          <dl className="trip-detail-rows">{details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        </> : <>
          <h2>Taxis heading your way</h2>{m.plannedFor && <p className="trip-planned">{m.plannedLabel} SAST</p>}
          <div className="trip-filters" role="tablist" aria-label="Taxi availability">{([{ id: 'all', label: 'All' }, { id: 'live', label: 'Live now' }, { id: 'scheduled', label: 'Scheduled' }] as const).map((filter) => <button type="button" key={filter.id} role="tab" aria-selected={m.taxiFilter === filter.id} className={m.taxiFilter === filter.id ? 'active' : ''} onClick={() => m.changeTaxiFilter(filter.id)}>{filter.label}</button>)}</div>
          {!m.taxiResults.length ? <div className="trip-empty"><TripIcon name="taxi" size={30} /><h3>No taxis heading this way.</h3><p>Try another departure time or destination.</p><button type="button" className="trip-link" onClick={m.openPlanner}>Choose another time</button></div> : <div className="trip-card-list">{m.taxiResults.map((item) => {
            const walk = demoWalk(m.origin, item);
            const missed = walk.minutes > item.pickupMinutes;
            const soonest = item.id === soonestReachable?.id;
            const cheapest = showCheapest && item.fare === cheapestFare;
            const remaining = item.match.arrivalWalkMetres;
            const etaLabel = item.status === 'scheduled' ? 'Departs in' : 'Arrives in';
            const label = [`${etaLabel} ${item.pickupMinutes} minutes`, `To ${item.finalDestination}`, `R${item.fare}`, item.status === 'live' ? 'Live' : 'Scheduled', `${walk.minutes} minute walk to the boarding stop`, soonest ? 'Soonest' : '', missed ? 'May miss this taxi' : '', cheapest ? 'Cheapest' : '', remaining !== null && remaining > 0 ? `Stops ${metres(remaining)} from your destination` : ''].filter(Boolean).join('. ');
            return <button type="button" key={item.id} className={`taxi-result-card ${taxi.id === item.id ? 'selected' : ''}`} data-testid={`taxi-card-${item.id}`} aria-pressed={taxi.id === item.id} aria-label={label} onClick={() => m.selectTaxi(item.id)}>
              <span className="taxi-card-eta"><span>{etaLabel}</span><strong>{item.pickupMinutes}</strong><span>min</span></span>
              <span className="taxi-card-info"><span className="taxi-card-destination"><TripIcon name="taxi" size={19} /><strong>To {item.finalDestination}</strong></span><span className="taxi-card-badges"><span className={`taxi-status ${item.status}`}>{item.status === 'live' ? 'Live' : 'Scheduled'}</span>{soonest && <span className="taxi-card-award">Soonest</span>}{cheapest && <span className="taxi-card-award">Cheapest</span>}</span>{missed && <span className="taxi-card-warning">You may miss this one</span>}<span className="taxi-card-walk"><TripIcon name="walk" size={15} />{walk.minutes} min walk to board</span>{remaining !== null && remaining > 0 && <span className="taxi-card-exception">Stops {metres(remaining)} from your destination</span>}</span>
              <strong className="taxi-card-fare">R{item.fare}</strong>
            </button>;
          })}</div>}
        </>}
      </div>
      {!walking && <div className="trip-footer">{detail && <p className="trip-footer-note">Demo estimates for routes, fares and times.</p>}<button type="button" className={`trip-action ${!detail && !m.taxiResults.length ? 'secondary' : ''}`} disabled={!detail && !!m.taxiResults.length && (m.offline || !selectedVisible)} onClick={detail ? m.showBoardingStop : m.taxiResults.length ? () => m.viewTaxi(taxi.id) : m.editDestination}>{detail ? 'See boarding stop' : m.taxiResults.length ? 'View taxi details' : 'Change destination'}<TripIcon name="arrow" size={20} /></button></div>}
    </section>
  </div>;
}
