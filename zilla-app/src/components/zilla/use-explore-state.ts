import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { demoTaxis, makeTripPreview, type DemoTaxi } from './trip-options';
import { departureLabel, sampleFutureInfo, suggestedDeparture, validateDeparture } from './departure-time';
import { customPlace, placeToDestination, suggestedStarts, type JourneyPlace } from './journey-places';
import { findPlace, hasCoordinates } from './local-places';
import { useNearbyPlaces } from './use-nearby-places';
import type { DevicePosition } from './location-types';
import { destinations, ranks, type Destination, type Rank } from './sample-data';

export type Panel = 'planner' | 'search' | 'rank' | 'route' | 'taxi' | 'walk' | 'ask' | 'saved' | 'activity' | 'account' | 'menu' | 'hire' | 'parcel' | 'live' | null;
export type Service = 'core' | 'hire' | 'parcel';
export type TravelMode = 'Local travel' | 'Long distance';

/** The same guest, search and save flow powers the browser and Expo app. */
export function useExploreState() {
  const [splash, setSplash] = useState(true);
  const [panel, setPanel] = useState<Panel>(null);
  const [service, setService] = useState<Service>('core');
  const [travelMode, setTravelMode] = useState<TravelMode>('Local travel');
  const [rank, setRank] = useState<Rank>(ranks[0]);
  const [route, setRoute] = useState<Destination>(destinations[0]);
  const [destinationPlace, setDestinationPlace] = useState<JourneyPlace | null>(null);
  const [selectedTaxi, setSelectedTaxi] = useState<DemoTaxi>(demoTaxis[0]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [origin, setOrigin] = useState<JourneyPlace | null>(null);
  const tripActive = panel === 'route' || panel === 'taxi' || panel === 'walk';
  const tripStage = panel === 'walk' ? 'walk' : 'overview';
  const tripMap = useMemo(() => tripActive ? makeTripPreview(origin, destinationPlace, selectedTaxi, tripStage) : null, [tripActive, origin, destinationPlace, selectedTaxi, tripStage]);
  const [searchStep, setSearchStep] = useState<'start' | 'end'>('start');
  const [searchTab, setSearchTab] = useState<'suggestions' | 'favourites'>('suggestions');
  const [resolvingPlace, setResolvingPlace] = useState(false);
  const [placeError, setPlaceError] = useState('');
  const [knownPlaces, setKnownPlaces] = useState<Record<string, JourneyPlace>>({});
  const placeRequest = useRef(0);
  function chooseOrigin(place: JourneyPlace) { if (!place.name.trim()) return; placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setKnownPlaces((items) => ({ ...items, [place.name]: place })); setOrigin(place); setSearchStep('end'); setSearchTab('suggestions'); setQuery(''); }
  function editDestination() { placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setSearchStep(origin ? 'end' : 'start'); setSearchTab('suggestions'); setQuery(''); setPanel('search'); }
  function viewTaxi(id: DemoTaxi['id']) { const taxi = demoTaxis.find((item) => item.id === id); if (taxi) { setSelectedTaxi(taxi); setPanel('taxi'); } }
  function confirmTaxi() { setPanel('walk'); }
  function editOrigin() { placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setSearchStep('start'); setSearchTab('suggestions'); setQuery(origin?.name || ''); setPanel('search'); }
  function chooseDestination(place: JourneyPlace) {
    if (!origin) { setSearchStep('start'); return; }
    if (place.name.trim().toLowerCase() === origin.name.trim().toLowerCase()) { setNotice('Choose a different ending destination.'); return; }
    placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setKnownPlaces((items) => ({ ...items, [place.name]: place }));
    setDestinationPlace(place); setSelectedTaxi(demoTaxis[0]);
    setRoute(placeToDestination(place, travelMode)); setPanel('route'); setQuery('');
  }

  const [compact, setCompact] = useState(false);
  const [recenter, setRecenter] = useState(0);
  const [account, setAccount] = useState(false);
  const [auth, setAuth] = useState(false);
  const [login, setLogin] = useState(false);
  const [saved, setSaved] = useState<string[]>([]);
  const [pendingSave, setPendingSave] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [plannedFor, setPlannedFor] = useState<string | null>(null);
  const [departureDraft, setDepartureDraft] = useState(() => suggestedDeparture());
  const [plannerError, setPlannerError] = useState('');
  const nearby = useNearbyPlaces(origin, panel === 'search' && searchStep === 'end' && !auth);
  const [plannerReturn, setPlannerReturn] = useState<'search' | 'route'>('search');
  function openPlanner() { setDepartureDraft(plannedFor || suggestedDeparture()); setPlannerError(''); setPlannerReturn(panel === 'route' ? 'route' : 'search'); setPanel('planner'); }
  function changeDeparture(value: string) { setDepartureDraft(value); setPlannerError(''); }
  function applyDeparture() {
    const error = validateDeparture(departureDraft);
    if (error) { setPlannerError(error); return; }
    setPlannedFor(departureDraft);
    if (plannerReturn === 'search') { setCategory(travelMode); setQuery(''); }
    setPanel(plannerReturn);
  }
  function travelNow() { setPlannedFor(null); setPlannerError(''); if (panel === 'planner') { setCategory(travelMode); setPanel(plannerReturn); } }
  const plannedLabel = plannedFor ? departureLabel(plannedFor) : '';
  const futureInfo = plannedFor ? sampleFutureInfo(plannedFor, panel === 'route' ? route.area : travelMode) : null;


  useEffect(() => { const timer = setTimeout(() => setSplash(false), 1250); return () => clearTimeout(timer); }, []);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 4000); return () => clearTimeout(timer); }, [notice]);

  const close = useCallback(() => { placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setPanel(null); setAuth(false); setPendingSave(null); }, [setPanel, setAuth, setPendingSave, setResolvingPlace, setPlaceError]);
  const openRank = useCallback((value: Rank) => { setRank(value); setPanel('rank'); }, []);
  function selectTravelMode(mode: TravelMode) { setTravelMode(mode); setCategory(mode); }
  function search(kind: TravelMode = travelMode) { placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setOrigin(null); setDestinationPlace(null); setSelectedTaxi(demoTaxis[0]); setSearchStep('start'); setSearchTab('suggestions'); setTravelMode(kind); setQuery(''); setCategory(kind); setService('core'); setPanel('search'); }
  function saveItem(name: string, place?: JourneyPlace) {
    if (place) setKnownPlaces((items) => ({ ...items, [name]: place }));
    if (!account) { setPendingSave(name); setAuth(true); return; }
    setSaved((items) => items.includes(name) ? items : [...items, name]);
    setNotice('Saved to your places');
  }
  function completeSignIn() {
    setAccount(true); setAuth(false);
    if (pendingSave) { setSaved((items) => items.includes(pendingSave) ? items : [...items, pendingSave]); setNotice('Your place is saved'); }
    else setNotice('Welcome to your preview account');
    setPendingSave(null);
  }
  const results = destinations.filter((item) => (!category || item.area === category) && `${item.name} ${item.area}`.toLowerCase().includes(query.toLowerCase().trim()));
  const suggestionPool: JourneyPlace[] = searchStep === 'start' ? [] : nearby.places;
  const favouritePool = saved.map((name) => knownPlaces[name] || suggestedStarts.find((item) => item.name === name) || customPlace(name));
  const searchPlaces = (searchTab === 'favourites' ? favouritePool : suggestionPool).filter((item) => item.name !== origin?.name && `${item.name} ${item.detail}`.toLowerCase().includes(query.toLowerCase().trim()));
  async function submitPlace(near?: DevicePosition | null) {
    if (!query.trim() || resolvingPlace) return;
    const token = ++placeRequest.current;
    setResolvingPlace(true); setPlaceError('');
    try {
      const bias = searchStep === 'end' && hasCoordinates(origin) ? origin : near;
      const exact = searchStep === 'end' ? nearby.places.find((place) => place.name.toLowerCase() === query.trim().toLowerCase()) : undefined;
      const place = exact || await findPlace(query, bias, searchStep === 'end' && travelMode === 'Local travel');
      if (token !== placeRequest.current) return;
      if (!place) { setPlaceError(searchStep === 'start' ? 'Could not find that starting place. Try a place name with its town.' : 'No matching destination found nearby. Try another place.'); return; }
      if (searchStep === 'start') chooseOrigin(place); else chooseDestination(place);
    } catch { if (token === placeRequest.current) setPlaceError('Places could not load. Check your connection and try again.'); }
    finally { if (token === placeRequest.current) setResolvingPlace(false); }
  }
  function changeQuery(value: string) { placeRequest.current++; setResolvingPlace(false); setQuery(value); setPlaceError(''); }
  useEffect(() => () => { placeRequest.current++; }, []);
  const title = auth ? 'Make Zilla yours' : panel === 'rank' ? rank.name : panel === 'route' ? `Your trip to ${route.name}` : ({ planner: 'When are you going?', search: searchStep === 'start' ? 'Choose your start' : 'Choose your destination', ask: 'Ask Zilla', saved: 'Your saved places', activity: 'Your activity', account: 'Your Zilla', menu: 'Hello, traveller.', hire: 'Travel together', parcel: 'Send it with Zilla', live: 'Nearby taxi ranks' } as Record<string, string>)[panel || ''];

  return { tripActive, tripMap, selectedTaxi, viewTaxi, confirmTaxi, editDestination, nearby, resolvingPlace, placeError, submitPlace, origin, searchStep, searchTab, setSearchTab, searchPlaces, chooseOrigin, chooseDestination, editOrigin, plannedFor, plannedLabel, departureDraft, plannerError, futureInfo, openPlanner, changeDeparture, applyDeparture, travelNow, splash, panel, setPanel, service, setService, travelMode, selectTravelMode, rank, route, setRoute, query, setQuery: changeQuery, category, compact, setCompact, recenter, setRecenter, account, setAccount, auth, setAuth, login, setLogin, saved, setSaved, setPendingSave, notice, setNotice, close, openRank, search, saveItem, completeSignIn, results, title };
}

export type ExploreModel = ReturnType<typeof useExploreState>;
