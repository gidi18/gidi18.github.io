import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import './explore-experience.css';

import { useNetworkState } from 'expo-network';
import DiscoveryStatus from './discovery-status';
import NavigationButton from './navigation-button';
import CityMap from './city-map';
import TripExperience from './trip-experience';
import LongDistanceExperience from './long-distance-experience.web';
import { useLongDistance } from './use-long-distance';
import { useHire } from './use-hire';
import StepTracker from './step-tracker.web';
import { useParcel } from './use-parcel';
import ParcelExperience from './parcel-experience.web';
import HireExperience from './hire-experience.web';
import JourneySearch from './journey-search';
import { useDeviceLocation } from './use-device-location';
import { resolveSheetSnap } from './sheet-gesture';
import { destinations, ranks } from './sample-data';
import { useExploreState } from './use-explore-state';

type IconName = 'menu' | 'spark' | 'search' | 'bookmark' | 'home' | 'activity' | 'user' | 'route' | 'pin' | 'live' | 'taxi' | 'parcel' | 'close' | 'arrow' | 'locate' | 'back' | 'calendar';

function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 4h2" /></>,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    spark: <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z" /><path d="m20 2 .6 1.4L22 4l-1.4.6L20 6l-.6-1.4L18 4l1.4-.6Z" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    bookmark: <path d="M6 3h12v18l-6-4-6 4Z" />,
    home: <><path d="m3 10 9-7 9 7v11H3Z" /><path d="M9 21v-7h6v7" /></>,
    activity: <><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M10 7h4m-4 5h4m-4 5h2" /></>,
    user: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="9" r="3" /><path d="M6 19c0-6 12-6 12 0" /></>,
    route: <><circle cx="5" cy="18" r="3" /><path d="M8 18h9a4 4 0 0 0 0-8h-6a4 4 0 0 1 0-8h7" /></>,
    pin: <><path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    live: <><path d="M2 7a16 16 0 0 1 20 0M5 11a11 11 0 0 1 14 0M8 15a6 6 0 0 1 8 0" /><circle cx="12" cy="20" r="1" /></>,
    taxi: <><path d="m5 15 2-9h10l2 9M4 15h16v5H4Zm4-9V4h8v2M7 20v2m10-2v2M8 16h.01M16 16h.01" /></>,
    parcel: <><path d="m3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5M12 12v10M7 4.8 17 10" /></>,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    locate: <><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /><path d="M12 2v4m0 12v4M2 12h4m12 0h4" /></>,
    back: <path d="m14 5-7 7 7 7" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function ExploreExperience() {
  const location = useDeviceLocation({ autoStart: true });
  const network = useNetworkState();
  const offline = network.isConnected === false || network.isInternetReachable === false;
  const journey = useExploreState({ position: location.position, offline, locating: location.requesting });
  const longDistance = useLongDistance(journey);
  const hire = useHire(journey);
  const parcel = useParcel(journey, location.position);
  const { plannedFor, plannedLabel, departureDraft, plannerError, openPlanner, changeDeparture, applyDeparture, travelNow, splash, panel, setPanel, service, setService, travelMode, selectTravelMode, rank, setRoute, compact, setCompact, recenter, account, setAccount, auth, setAuth, login, setLogin, saved, setSaved, setPendingSave, notice, setNotice, close, openRank, search, saveItem, completeSignIn, title } = journey;
  const dialog = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const gesture = useRef<{ y: number; time: number; pointer: number; height: number; maxHeight: number } | null>(null);
  const dragged = useRef(false);
  const [sheetDrag, setSheetDrag] = useState(0);

  const [searchViewport, setSearchViewport] = useState<number | null>(null);


  useEffect(() => {
    if (panel !== 'search' || auth) return;
    const viewport = window.visualViewport;
    const update = () => setSearchViewport(viewport?.height || window.innerHeight);
    const frame = requestAnimationFrame(update);
    viewport?.addEventListener('resize', update);
    window.addEventListener('resize', update);
    return () => { cancelAnimationFrame(frame); viewport?.removeEventListener('resize', update); window.removeEventListener('resize', update); };
  }, [panel, auth]);
  useEffect(() => { document.title = 'Zilla · Know Before You Go'; }, []);
  useEffect(() => {
    if (!panel && !auth) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const timer = setTimeout(() => (dialog.current?.querySelector<HTMLElement>('input') || dialog.current?.querySelector<HTMLElement>('button'))?.focus(), 50);
    function keyboard(event: KeyboardEvent) {

      if (event.key !== 'Tab') return;
      const scope = dialog.current?.closest('.modal-backdrop, .drawer-backdrop') || dialog.current;
      const nodes = scope?.querySelectorAll<HTMLElement>('button, input, a[href], [tabindex="0"]');
      if (!nodes?.length) return;
      const first = nodes[0]; const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', keyboard);
    return () => { clearTimeout(timer); document.removeEventListener('keydown', keyboard); previous?.focus(); };
  }, [panel, auth, close]);
  useEffect(() => {
    if (!panel && !auth) return;
    function backKey(event: KeyboardEvent) { if (event.key === 'Escape') { event.preventDefault(); journey.goBack(); } }
    document.addEventListener('keydown', backKey);
    return () => document.removeEventListener('keydown', backKey);
  }, [panel, auth, journey]);
  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    completeSignIn();
  }

  return (
    <main className={`zilla-app ${compact ? 'map-expanded' : ''} ${journey.tripActive || longDistance.active || hire.active || parcel.active ? 'trip-active' : ''}`}>
      <div className="explore-scroll">
      <section className="map-region" aria-label="Explore the map">
        <CityMap onRank={openRank} recenter={recenter} position={location.position} trip={parcel.active ? parcel.map : longDistance.active ? longDistance.map : journey.tripMap} online={!offline} />
        {!panel && !auth && <div className="map-actions"><span className="home-demo">Demo</span></div>}
        {!panel && !auth && <div className="discovery-status"><DiscoveryStatus offline={offline} location={location} onManual={() => search()} /></div>}
      </section>

      {!panel && !auth && <section ref={sheet} className={`travel-sheet ${sheetDrag ? 'dragging' : ''}`} aria-label="Travel options" style={{ height: sheetDrag || undefined }}>
        <div className="sheet-grip" onWheel={(event) => { if (event.deltaY < -10) setCompact(false); else if (event.deltaY > 10) setCompact(true); }}
          onPointerDown={(event) => { gesture.current = { y: event.clientY, time: performance.now(), pointer: event.pointerId, height: sheet.current?.getBoundingClientRect().height || 128, maxHeight: Math.min(440, Math.max(200, (sheet.current?.parentElement?.clientHeight || 605) - 165)) }; dragged.current = false; }}
          onPointerMove={(event) => { if (!gesture.current || gesture.current.pointer !== event.pointerId) return; const distance = event.clientY - gesture.current.y; if (Math.abs(distance) > 7) { dragged.current = true; event.currentTarget.setPointerCapture(event.pointerId); } setSheetDrag(Math.max(128, Math.min(gesture.current.maxHeight, gesture.current.height - distance))); }}
          onPointerUp={(event) => { if (!gesture.current) return; const distance = event.clientY - gesture.current.y; const elapsed = Math.max(1, performance.now() - gesture.current.time); if (dragged.current) setCompact(resolveSheetSnap(compact, distance, distance / elapsed)); gesture.current = null; setSheetDrag(0); }}
          onPointerCancel={() => { gesture.current = null; setSheetDrag(0); dragged.current = true; }}>
          <button className="sheet-handle" onClick={(event) => { if (event.detail === 0 || !dragged.current) setCompact(!compact); }} onKeyDown={(event) => { if (event.key === 'ArrowUp') { event.preventDefault(); setCompact(false); } if (event.key === 'ArrowDown') { event.preventDefault(); setCompact(true); } }} aria-label={compact ? 'Swipe up or tap to show travel options' : 'Swipe down or tap to show more map'} aria-expanded={!compact}><span /></button>
        </div>
        <div className="sheet-body" onWheel={(event) => { if (compact && event.deltaY < -10) setCompact(false);  }}>
        <div className="sheet-heading"><h1>Know before you go.</h1><span className="eyebrow">YOUR NEXT JOURNEY STARTS HERE</span></div>
        <div className="destination-search"><button className="destination-action" onClick={() => service === 'hire' ? hire.start() : service === 'parcel' ? parcel.start() : search()}><Icon name="search" size={25} /><span>Where to?</span></button><button className="later-button" onClick={openPlanner} aria-label="Choose a future departure date and time"><Icon name="calendar" size={20} /><span>{plannedFor ? plannedFor.slice(11, 16) : 'Later'}</span></button></div>
        {!compact && plannedFor && <div className="departure-chip"><button onClick={openPlanner}><Icon name="calendar" size={14} />{plannedLabel} SAST</button><button onClick={travelNow} aria-label="Clear future departure time"><Icon name="close" size={14} /></button></div>}
        {!compact && <>
          <div className="service-tabs" role="tablist" aria-label="Zilla services">
            {(['core', 'hire', 'parcel'] as const).map((id) => <button key={id} id={`service-${id}`} role="tab" aria-selected={service === id} aria-controls="service-panel" className={service === id ? 'active' : ''} onClick={() => setService(id)}><Icon name={id === 'core' ? 'route' : id === 'hire' ? 'taxi' : 'parcel'} size={18} />{id === 'core' ? 'Zilla' : id === 'hire' ? 'Hire' : 'Parcel'}</button>)}
          </div>
          <div id="service-panel" role="tabpanel" aria-labelledby={`service-${service}`}>
            {service === 'core' ? <>
              <div className="core-options" role="group" aria-label="Travel mode">
                <button className={`core-card ${travelMode === 'Local travel' ? 'selected' : ''}`} aria-pressed={travelMode === 'Local travel'} onClick={() => selectTravelMode('Local travel')}><span className="eyebrow">ZILLA</span><h2>Local travel</h2><span className="card-bottom"><span>Routes, fares, ranks</span><Icon name="route" size={30} /></span></button>
                <button className={`core-card ${travelMode === 'Long distance' ? 'selected' : ''}`} aria-pressed={travelMode === 'Long distance'} onClick={() => selectTravelMode('Long distance')}><span className="eyebrow">ZILLA</span><h2>Long distance</h2><span className="card-bottom"><span>Plan the full trip</span><Icon name="pin" size={29} /></span></button>
              </div>
            </> : service === 'hire' ? <div className="service-preview"><h2>A taxi for your whole group.</h2><p>Hire a taxi with a driver for an outing, or arrange regular school and work trips.</p><button className="primary-button" onClick={() => hire.start('once')}>Once-off trip</button><button className="secondary-button" onClick={() => hire.start('recurring')}>Recurring transport</button><button className="text-button" onClick={hire.showHires}><Icon name="taxi" />My hires{hire.hires.length ? ` (${hire.hires.length})` : ''}</button></div> : <div className="service-preview"><h2>A new way to send.</h2><p>Send from one taxi rank to another. Choose a departure and give your recipient a collection code.</p><button className="primary-button" onClick={parcel.start}>Send a parcel</button><button className="secondary-button" onClick={parcel.showParcels}><Icon name="parcel" />My parcels{parcel.parcels.length ? ` (${parcel.parcels.length})` : ''}</button></div>}
          </div>
        </>}
        </div>
      </section>}

      </div>
      {!panel && !auth && <NavigationButton model={journey} />}
      {(journey.tripActive || longDistance.active) && (longDistance.active ? <LongDistanceExperience model={journey} trip={longDistance} /> : <TripExperience model={journey} />)}

      {hire.active && <HireExperience model={journey} hire={hire} />}
      {parcel.active && <ParcelExperience model={journey} parcel={parcel} />}

      {panel === 'menu' && !auth && <div className="drawer-backdrop" onClick={close}><aside className="side-drawer" ref={dialog} role="dialog" aria-modal="true" aria-labelledby="drawer-title" onClick={(event) => event.stopPropagation()}>
        <NavigationButton model={journey} />
        <button className="drawer-profile" onClick={() => { setPanel('account'); if (!account) setAuth(true); }}><span className="drawer-avatar"><Icon name="user" size={30} /></span><span><strong id="drawer-title">{account ? 'Your Zilla' : 'Welcome to Zilla'}</strong><small>{account ? 'Your preview account' : 'Exploring as a guest'}</small></span><Icon name="arrow" size={20} /></button>
        <nav aria-label="Main navigation" className="drawer-links">
          <button className="drawer-link" onClick={() => { close(); setCompact(false); setService('core'); }}><Icon name="home" />Home</button>
          <button className="drawer-link" onClick={() => { selectTravelMode('Local travel'); setService('core'); setCompact(false); close(); }}><Icon name="route" />Local travel</button>
          <button className="drawer-link" onClick={() => { selectTravelMode('Long distance'); setService('core'); setCompact(false); close(); }}><Icon name="pin" />Long distance</button>
          <button className="drawer-link" onClick={() => { setPanel('saved'); if (!account) setAuth(true); }}><Icon name="bookmark" />Saved places{saved.length > 0 && <span className="drawer-count">{saved.length}</span>}</button>
          <button className="drawer-link" onClick={parcel.showParcels}><Icon name="parcel" />My parcels{parcel.parcels.length > 0 && <span className="drawer-count">{parcel.parcels.length}</span>}</button>
          <button className="drawer-link" onClick={hire.showHires}><Icon name="taxi" />My hires{hire.hires.length > 0 && <span className="drawer-count">{hire.hires.length}</span>}</button>
          <button className="drawer-link" onClick={longDistance.showReservations}><Icon name="calendar" />Reservations{longDistance.reservations.length > 0 && <span className="drawer-count">{longDistance.reservations.length}</span>}</button>
          <button className="drawer-link" onClick={() => setPanel('activity')}><Icon name="activity" />Activity</button>
          <button className="drawer-link" onClick={openPlanner}><Icon name="calendar" />Plan for later</button>
          <button className="drawer-link" onClick={() => { setPanel('account'); if (!account) setAuth(true); }}><Icon name="user" />Account</button>
        </nav>
        <div className="drawer-footer"><span className="drawer-wordmark">Zilla</span><span>Know Before You Go</span></div>
      </aside></div>}

      {((panel && panel !== 'menu' && !journey.tripActive && !longDistance.active && !hire.active && !parcel.active) || auth) && <div className={`modal-backdrop ${panel === 'search' && !auth ? 'search-backdrop' : ''}`} style={panel === 'search' && !auth && searchViewport ? { height: searchViewport, bottom: 'auto' } : undefined} role="dialog" aria-modal="true" aria-labelledby="detail-title" onClick={close}><NavigationButton model={journey} /><div className={`detail-sheet ${panel === 'search' && !auth ? 'journey-detail-sheet' : ''}`} ref={dialog} onClick={(event) => event.stopPropagation()}>
        <div className="modal-handle" />
        <span className="eyebrow modal-kicker">{auth ? 'SAVE YOUR FAVOURITES' : 'ZILLA · KNOW BEFORE YOU GO'}</span><h2 id="detail-title">{title}</h2>

        {auth ? <><p>Save your favourite places and make every journey a little more yours.</p><div className="auth-switch"><button className={!login ? 'active' : ''} onClick={() => setLogin(false)}>Create account</button><button className={login ? 'active' : ''} onClick={() => setLogin(true)}>Log in</button></div><form onSubmit={signIn}><label>Email address<input type="email" name="email" placeholder="you@example.com" required autoComplete="email" /></label><label>Password<input type="password" name="password" placeholder="At least 6 characters" minLength={6} required autoComplete={login ? 'current-password' : 'new-password'} /></label><button className="primary-button" type="submit">{login ? 'Log in' : 'Create account'}<Icon name="arrow" size={20} /></button></form><small className="preview-note">Preview account only. Use made-up details; nothing is sent or stored.</small><button className="text-button" onClick={() => { setAuth(false); setPendingSave(null); if (panel === 'saved' || panel === 'account') setPanel(null); }}>Maybe later</button></> : <>
          {panel === 'planner' && <form onSubmit={(event) => { event.preventDefault(); applyDeparture(); }}><p>Choose when you want to travel and explore sample taxi information for that time.</p><label>Departure date<input type="date" value={departureDraft.slice(0, 10)} onChange={(event) => changeDeparture(event.target.value + 'T' + (departureDraft.slice(11, 16) || '08:00'))} required /></label><label>Departure time · South Africa<input type="time" value={departureDraft.slice(11, 16)} onChange={(event) => changeDeparture(departureDraft.slice(0, 10) + 'T' + event.target.value)} required /></label>{plannerError && <p className="planner-error" role="alert">{plannerError}</p>}<button className="primary-button" type="submit">Check taxi info<Icon name="arrow" size={20} /></button><button className="text-button" type="button" onClick={travelNow}>Travel now instead</button><small className="preview-note">Future information is illustrative sample data, not a confirmed timetable or booking.</small></form>}
          {panel === 'search' && <JourneySearch model={journey} location={location} />}
          {panel === 'rank' && <><p>{rank.area}</p><div className="info-banner"><Icon name="taxi" size={30} /><div><strong>{rank.walk} walk from the sample starting point</strong><span>Walk times and rank locations are illustrative.</span></div></div><h3>Places you could go</h3><p>{rank.destinations}</p><button className="primary-button" onClick={() => search('Local travel')}>Explore routes<Icon name="arrow" size={20} /></button><button className="secondary-button" onClick={() => saveItem(rank.name)}><Icon name="bookmark" size={20} />{saved.includes(rank.name) ? 'Saved' : 'Save this rank'}</button></>}
          {panel === 'ask' && <><p>A little help before you head out. Try one of these preview questions.</p>{['Where is the nearest taxi rank?', 'How do I get to Soweto?', 'What should I know before I go?'].map((question, index) => <button key={question} className="question-button" onClick={() => { if (index === 0) openRank(ranks[0]); else if (index === 1) { setRoute(destinations[0]); setPanel('route'); } else setNotice('Check the rank, confirm your destination and ask the fare before boarding.'); }}><Icon name="spark" size={18} />{question}<Icon name="arrow" size={18} /></button>)}<small className="preview-note">These are prepared preview answers. Live assistance comes later.</small></>}
          {panel === 'live' && <><p>Ranks, routes and fares together in Zilla.</p><span className="list-caption">SAMPLE DATA · NO LIVE VEHICLE TRACKING</span>{ranks.map((item) => <button key={item.id} className="list-item" onClick={() => openRank(item)}><span className="list-icon"><Icon name="taxi" size={22} /></span><span><strong>{item.name}</strong><small>{item.walk} walk · sample</small></span><Icon name="arrow" size={18} /></button>)}</>}
          {panel === 'saved' && <>{saved.length ? saved.map((name) => <div className="list-item" key={name}><span className="list-icon"><Icon name="bookmark" size={22} /></span><strong>{name}</strong><button aria-label={`Remove ${name}`} className="close-inline" onClick={() => setSaved((items) => items.filter((item) => item !== name))}><Icon name="close" size={18} /></button></div>) : <div className="empty-state"><Icon name="bookmark" size={40} /><h3>Your places, all together.</h3><p>Save a rank or a journey and find it here next time.</p><button className="primary-button" onClick={() => search()}>Find somewhere to go<Icon name="arrow" size={20} /></button></div>}</>}
          {panel === 'activity' && <div className="empty-state"><Icon name="activity" size={40} /><h3>A fresh start.</h3><p>Your journey activity will appear here. For now, take a look around.</p><button className="primary-button" onClick={() => search()}>Explore local travel<Icon name="arrow" size={20} /></button></div>}
          {panel === 'account' && <><div className="info-banner"><Icon name="user" size={32} /><div><strong>Your preview account</strong><span>You are exploring Zilla with sample data.</span></div></div><button className="secondary-button" onClick={() => setPanel('saved')}>Your saved places<Icon name="bookmark" size={20} /></button><button className="text-button" onClick={() => { setAccount(false); setSaved([]); close(); setNotice('Signed out of your preview account'); }}>Log out</button></>}
          {panel === 'menu' && <><p>Your city. Your journey. A little more know-how.</p><button className="list-item" onClick={() => search('Local travel')}><Icon name="route" /><strong>Local travel</strong><Icon name="arrow" size={20} /></button><button className="list-item" onClick={() => search('Long distance')}><Icon name="pin" /><strong>Long distance</strong><Icon name="arrow" size={20} /></button><div className="about-note">A first look at Zilla. Explore freely, and create a preview account when you want to save something.</div></>}
          {(panel === 'hire' || panel === 'parcel') && <div className="empty-state"><Icon name={panel === 'hire' ? 'taxi' : 'parcel'} size={44} /><h3>{panel === 'hire' ? 'Room for your whole crew.' : 'A new way to send.'}</h3><p>{panel === 'hire' ? 'Group trips, events and shared journeys. This is where the hire experience will live.' : 'Sending parcels by taxi is part of the Zilla idea. We’ll shape this experience next.'}</p><span className="feature-label">Experience preview</span><button className="secondary-button" onClick={close}>Back to exploring</button></div>}
        </>}
      </div></div>}
      <StepTracker available={!splash && !auth && panel !== 'menu'} onNotice={setNotice} />
      {notice && <div className="toast" role="status">{notice}</div>}
      {splash && <div className="zilla-splash" aria-label="Zilla is opening"><div className="splash-logo">Zilla</div><span>Know Before You Go</span></div>}
    </main>
  );
}
