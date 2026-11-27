import { useEffect, useRef } from 'react';

import PlaceGroups from './place-groups';
import { currentPlace, type JourneyLocation } from './journey-places';
import type { ExploreModel } from './use-explore-state';

function SearchIcon({ name }: { name: 'search' | 'star' | 'pin' | 'arrow' | 'locate' | 'clock' }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{name === 'search' ? <><circle cx="10" cy="10" r="6" /><path d="m15 15 6 6" /></> : name === 'star' ? <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z" /> : name === 'pin' ? <><path d="M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.5" /></> : name === 'arrow' ? <path d="M4 12h16m-6-6 6 6-6 6" /> : name === 'locate' ? <><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /><path d="M12 2v4m0 12v4M2 12h4m12 0h4" /></> : <><circle cx="12" cy="12" r="9" /><path d="M12 6v6l4 2" /></>}</svg>;
}

export default function JourneySearch({ model: m, location }: { model: ExploreModel; location: JourneyLocation }) {
  const input = useRef<HTMLInputElement>(null);
  const { cancelPendingFix } = location;
  useEffect(() => { input.current?.focus(); }, [m.searchStep]);
  useEffect(() => () => cancelPendingFix(), [cancelPendingFix]);

  function submit() { cancelPendingFix(); void m.submitPlace(location.position); }
  const isStart = m.searchStep === 'start';
  const exactMatch = m.searchPlaces.some((item) => item.name.toLowerCase() === m.query.trim().toLowerCase());
  return <div className="journey-search">
    {!isStart && <h3 className="plan-trip-title">Plan your trip</h3>}
    <div className={isStart ? '' : 'route-fields'}>
      {!isStart && <button className="route-start-row" onClick={m.editOrigin} aria-label="Change starting location"><span className="route-point start-point" /><span className="route-start-value"><small>Starting point</small><strong>{m.origin?.name || 'Current location'}</strong></span><span className="route-change">Change</span></button>}
      <form className={`journey-field modal-search ${isStart ? '' : 'route-end-row'}`} onSubmit={(event) => { event.preventDefault(); submit(); }}>{isStart ? <SearchIcon name="search" /> : <span className="route-point end-point" />}<input ref={input} aria-label={isStart ? 'Starting location' : 'Ending destination'} placeholder={isStart ? 'Start' : 'Destination'} value={m.query} onChange={(event) => m.setQuery(event.target.value)} autoComplete="off" /><button className="journey-submit" aria-label={isStart ? 'Confirm starting location' : 'Confirm destination'} type="submit" disabled={!m.query.trim() || m.resolvingPlace}><span aria-live="polite">{m.resolvingPlace ? '…' : <SearchIcon name="arrow" />}</span></button></form>
    </div>
    {isStart && <button className="current-origin" disabled={location.requesting || m.resolvingPlace} onClick={() => { if (location.position) m.chooseOrigin(currentPlace(location.position)); else void location.request((position) => m.chooseOrigin(currentPlace(position))); }}><span className="journey-row-icon"><SearchIcon name="locate" /></span><span><strong>{location.requesting ? 'Finding your location…' : 'Use current location'}</strong></span></button>}
    {!!location.error && isStart && <p className="journey-location-error" role="status">{location.error}</p>}
    {m.offline && <p className="journey-location-error" role="status">You’re offline. Reconnect to search places.</p>}
    {!!m.placeError && <p className="journey-location-error" role="status">{m.placeError}</p>}
    {!isStart && <>
    <div className="journey-source-tabs" role="tablist" aria-label="Place lists">{(['suggestions', 'favourites'] as const).map((tab) => <button id={`places-${tab}`} key={tab} role="tab" aria-controls="journey-places" aria-selected={m.searchTab === tab} className={m.searchTab === tab ? 'active' : ''} onClick={() => m.setSearchTab(tab)}><SearchIcon name={tab === 'suggestions' ? 'clock' : 'star'} />{tab === 'suggestions' ? 'Suggestions' : 'Favourites'}{tab === 'favourites' && m.saved.length > 0 && <span>{m.saved.length}</span>}</button>)}</div>
    <div className="journey-results" onWheel={() => input.current?.blur()} onTouchMove={() => input.current?.blur()} id="journey-places" role="tabpanel" aria-labelledby={`places-${m.searchTab}`}>
      {m.query.trim() && !exactMatch && m.searchTab === 'suggestions' && <button className="typed-place" disabled={m.resolvingPlace} onClick={submit}><SearchIcon name="pin" /><span>Find “{m.query.trim()}”{m.travelMode === 'Local travel' ? ' nearby' : ''}</span><SearchIcon name="arrow" /></button>}
      <span className="journey-list-label">{m.searchTab === 'favourites' ? 'YOUR SAVED PLACES' : m.travelMode === 'Long distance' ? 'TOWNS & CITIES · SOUTH AFRICA' : `NEAR ${m.nearby.area.toUpperCase()} · WITHIN 15 KM`}</span>
      {m.travelMode === 'Local travel' && m.searchTab === 'suggestions' && m.nearby.loading && <p className="journey-status" role="status">Finding nearby places…</p>}
      {m.travelMode === 'Local travel' && m.searchTab === 'suggestions' && m.nearby.error && <div className="journey-status" role="status"><p>{m.nearby.error}</p><button onClick={m.nearby.retry}>Try again</button></div>}
      <PlaceGroups model={m} />
      <p className="journey-attribution">Places © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> · Photon</p>
    </div>
    {m.plannedFor && <button className="journey-departure" onClick={m.openPlanner}>{m.plannedLabel} SAST · Change time</button>}
    </>}
  </div>;
}
