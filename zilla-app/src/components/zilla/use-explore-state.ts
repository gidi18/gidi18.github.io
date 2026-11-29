import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { demoTaxis, demoPickup, filterTaxis, makeTripPreview, taxiJourneyMatch, type DemoTaxi, type TaxiFilter } from './trip-options';
import { departureLabel, sampleFutureInfo, suggestedDeparture, validateDeparture } from './departure-time';
import { currentPlace, customPlace, placeToDestination, suggestedStarts, type JourneyPlace } from './journey-places';
import { findPlace, hasCoordinates } from './local-places';
import { longDistanceTowns } from './long-distance-data';
import { useNearbyPlaces } from './use-nearby-places';
import type { DevicePosition } from './location-types';
import { destinations, ranks, type Destination, type Rank } from './sample-data';

export type Panel = 'long-ranks' | 'my-parcels' | 'my-hires' | 'reservations' | 'planner' | 'search' | 'rank' | 'route' | 'taxi' | 'walk' | 'ask' | 'saved' | 'activity' | 'account' | 'menu' | 'hire' | 'parcel' | 'live' | null;
export type Service = 'core' | 'hire' | 'parcel';
export type TravelMode = 'Local travel' | 'Long distance';

/** The same guest, search and save flow powers the browser and Expo app. */
export function useExploreState({ position = null, offline = false, locating = false }: { position?: DevicePosition | null; offline?: boolean; locating?: boolean } = {}) {
  const [splash, setSplash] = useState(true);
  const [panel, setPanel] = useState<Panel>(null);
  const [service, setService] = useState<Service>('core');
  const [travelMode, setTravelMode] = useState<TravelMode>('Local travel');
  const [rank, setRank] = useState<Rank>(ranks[0]);
  const [route, setRoute] = useState<Destination>(destinations[0]);
  const [destinationPlace, setDestinationPlace] = useState<JourneyPlace | null>(null);
  const [taxiFilter, setTaxiFilter] = useState<TaxiFilter>('all');
  const [recentPlaces, setRecentPlaces] = useState<JourneyPlace[]>([]);
  const [selectedTaxi, setSelectedTaxi] = useState<DemoTaxi>(demoTaxis[0]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [chosenOrigin, setOrigin] = useState<JourneyPlace | null>(null);
  const waitingOnDevice = chosenOrigin?.id === 'current-location' && !hasCoordinates(chosenOrigin);
  const origin = waitingOnDevice && position ? currentPlace(position) : chosenOrigin;
  const tripActive = panel === 'route' || panel === 'taxi' || panel === 'walk';
  const tripStage = panel === 'walk' ? 'walk' : 'overview';
  const [trackingClock, setTrackingClock] = useState<{ taxiId: string; seconds: number } | null>(null);
  useEffect(() => {
    if (panel !== 'walk' || offline) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setTrackingClock((previous) => ({ taxiId: selectedTaxi.id, seconds: Math.min(selectedTaxi.pickupMinutes * 60, previous?.taxiId === selectedTaxi.id ? previous.seconds + 1 : 1) }));
    }, 1000);
    return () => clearInterval(timer);
  }, [panel, offline, selectedTaxi]);
  const elapsed = trackingClock?.taxiId === selectedTaxi.id ? trackingClock.seconds : 0;
  const remainingSeconds = Math.max(0, selectedTaxi.pickupMinutes * 60 - elapsed);
  const pickup = demoPickup(origin, selectedTaxi);
  // One shared demo clock drives the readout and map marker at an illustrative 15 km/h.
  const tracking = pickup ? { remainingSeconds, distanceMetres: Math.round(remainingSeconds * 250 / 60 / 10) * 10, position: { latitude: Math.max(-89.99, pickup.latitude - remainingSeconds * 250 / 60 / 111000), longitude: pickup.longitude } } : null;
  const tripMap = useMemo(() => {
    const preview = tripActive ? makeTripPreview(origin, destinationPlace, selectedTaxi, tripStage) : null;
    if (preview && tripStage === 'walk') {
      const point = demoPickup(origin, selectedTaxi)!;
      preview.tracking = { remainingSeconds, distanceMetres: Math.round(remainingSeconds * 250 / 60 / 10) * 10, position: { latitude: Math.max(-89.99, point.latitude - remainingSeconds * 250 / 60 / 111000), longitude: point.longitude } };
    }
    return preview;
  }, [tripActive, origin, destinationPlace, selectedTaxi, tripStage, remainingSeconds]);
  const [chosenSearchStep, setSearchStep] = useState<'start' | 'end'>('start');
  const searchStep = chosenSearchStep === 'end' && waitingOnDevice && !position && !locating ? 'start' : chosenSearchStep;
  const [searchTab, setSearchTab] = useState<'suggestions' | 'favourites'>('suggestions');
  const [resolvingPlace, setResolvingPlace] = useState(false);
  const [placeError, setPlaceError] = useState('');
  const [knownPlaces, setKnownPlaces] = useState<Record<string, JourneyPlace>>({});
  const placeRequest = useRef(0);
  function chooseOrigin(place: JourneyPlace) { if (!place.name.trim()) return; placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setKnownPlaces((items) => ({ ...items, [place.name]: place })); setOrigin(place); setSearchStep('end'); setSearchTab('suggestions'); setQuery(''); }
  function editDestination() { placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setSearchStep(origin ? 'end' : 'start'); setSearchTab('suggestions'); setQuery(''); setPanel('search'); }
  function selectTaxi(id: DemoTaxi['id']) { const taxi = demoTaxis.find((item) => item.id === id); if (taxi) setSelectedTaxi(taxi); }
  function changeTaxiFilter(filter: TaxiFilter) { setTaxiFilter(filter); const first = filterTaxis(availableTaxis, filter)[0]; if (first) setSelectedTaxi(first); }
  function viewTaxi(id: DemoTaxi['id']) { const taxi = demoTaxis.find((item) => item.id === id); if (taxi) { setSelectedTaxi(taxi); setPanel('taxi'); } }
  function showBoardingStop() { setPanel('walk'); }
  function editOrigin() { placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setSearchStep('start'); setSearchTab('suggestions'); setQuery(origin?.id === 'current-location' ? '' : origin?.name || ''); setPanel('search'); }
  function chooseDestination(place: JourneyPlace) {
    if (!origin || !hasCoordinates(origin)) { setSearchStep('start'); setPlaceError('Choose a starting location before selecting your destination.'); return; }
    if (place.name.trim().toLowerCase() === origin.name.trim().toLowerCase()) { setNotice('Choose a different ending destination.'); return; }
    placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setKnownPlaces((items) => ({ ...items, [place.name]: place }));
    if (waitingOnDevice) setOrigin(origin);
    setTrackingClock(null); setDestinationPlace(place); setSelectedTaxi(filterTaxis(availableTaxis, 'all')[0] || demoTaxis[0]); setTaxiFilter('all'); setRecentPlaces((items) => [place, ...items.filter((item) => item.id !== place.id)].slice(0, 6));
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
  const nearby = useNearbyPlaces(origin, panel === 'search' && searchStep === 'end' && !auth && !offline);
  const [plannerReturn, setPlannerReturn] = useState<'search' | 'route'>('search');
  function openPlanner() { if (!panel) search(); setDepartureDraft(plannedFor || suggestedDeparture()); setPlannerError(''); setPlannerReturn(panel === 'route' ? 'route' : 'search'); setPanel('planner'); }
  function changeDeparture(value: string) { setDepartureDraft(value); setPlannerError(''); }
  function applyDeparture() {
    const error = validateDeparture(departureDraft);
    if (error) { setPlannerError(error); return; }
    setPlannedFor(departureDraft);
    if (plannerReturn === 'search') { setCategory(travelMode); setQuery(''); }
    setPanel(travelMode === 'Long distance' && plannerReturn === 'search' ? 'long-ranks' : plannerReturn);
  }
  function travelNow() { setPlannedFor(null); setPlannerError(''); if (panel === 'planner') { setCategory(travelMode); setPanel(travelMode === 'Long distance' && plannerReturn === 'search' ? 'long-ranks' : plannerReturn); } }
  const plannedLabel = plannedFor ? departureLabel(plannedFor) : '';
  const futureInfo = plannedFor ? sampleFutureInfo(plannedFor, panel === 'route' ? route.area : travelMode) : null;

  const availableTaxis = plannedFor && futureInfo && !futureInfo.departure ? [] : plannedFor ? demoTaxis.filter((taxi) => taxi.status === 'scheduled') : demoTaxis;
  const taxiResults = filterTaxis(availableTaxis, taxiFilter).map((taxi) => ({ ...taxi, match: taxiJourneyMatch(taxi, origin, destinationPlace) }));
  const selectedMatch = taxiJourneyMatch(selectedTaxi, origin, destinationPlace);


  useEffect(() => { const timer = setTimeout(() => setSplash(false), 1250); return () => clearTimeout(timer); }, []);
  useEffect(() => { if (!notice) return; const timer = setTimeout(() => setNotice(''), 4000); return () => clearTimeout(timer); }, [notice]);

  const close = useCallback(() => { placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setPanel(null); setAuth(false); setPendingSave(null); }, [setPanel, setAuth, setPendingSave, setResolvingPlace, setPlaceError]);
  function goBack() {
    if (auth) { setAuth(false); setPendingSave(null); if (panel === 'saved' || panel === 'account') setPanel('menu'); return; }
    if (panel === 'walk') { setPanel('taxi'); return; }
    if (panel === 'taxi') { setPanel('route'); return; }
    if (panel === 'route') { editDestination(); return; }
    if (panel === 'search' && searchStep === 'start' && origin) { editDestination(); return; }
    if (panel === 'planner') { setPanel(plannerReturn); return; }
    if (panel === 'saved' || panel === 'activity' || panel === 'account') { setPanel('menu'); return; }
    close();
  }
  const openRank = useCallback((value: Rank) => { setRank(value); setPanel('rank'); }, []);
  function selectTravelMode(mode: TravelMode) { setTravelMode(mode); setCategory(mode); }
  function search(kind: TravelMode = travelMode) { placeRequest.current++; setResolvingPlace(false); setPlaceError(''); setOrigin(position ? currentPlace(position) : locating ? { id: 'current-location', name: 'Current location', detail: 'Finding your location…' } : null); setDestinationPlace(null); setSelectedTaxi(demoTaxis[0]); setTaxiFilter('all'); setSearchStep(position || locating ? 'end' : 'start'); setSearchTab('suggestions'); setTravelMode(kind); setQuery(''); setCategory(kind); setService('core'); setPanel(kind === 'Long distance' ? 'long-ranks' : 'search'); }
  function saveItem(name: string, place?: JourneyPlace) {
    if (place) setKnownPlaces((items) => ({ ...items, [name]: place }));
    if (!account) { setPendingSave(name); setAuth(true); return; }
    setSaved((items) => items.includes(name) ? items : [...items, name]);
    setNotice('Saved to your places');
  }
  function completeSignIn() {
    setAccount(true); setAuth(false);
    if (pendingSave) { setSaved((items) => items.includes(pendingSave) ? items : [...items, pendingSave]); setNotice('Your place is saved'); }
    else setNotice('Welcome to Zilla');
    setPendingSave(null);
  }
  const results = destinations.filter((item) => (!category || item.area === category) && `${item.name} ${item.area}`.toLowerCase().includes(query.toLowerCase().trim()));
  const suggestionPool: JourneyPlace[] = searchStep === 'start' ? [] : [...recentPlaces, ...(travelMode === 'Long distance' ? longDistanceTowns : nearby.places).filter((place) => !recentPlaces.some((recent) => recent.id === place.id))];
  const favouritePool = saved.map((name) => knownPlaces[name] || suggestedStarts.find((item) => item.name === name) || customPlace(name));
  const searchPlaces = (searchTab === 'favourites' ? favouritePool : suggestionPool).filter((item) => item.name !== origin?.name && `${item.name} ${item.detail}`.toLowerCase().includes(query.toLowerCase().trim()));
  const searchGroups = searchTab === 'favourites' ? [{ title: 'Saved places', places: searchPlaces }] : [{ title: 'Places to go', places: searchPlaces.filter((place) => place.kind === 'place' && !recentPlaces.some((recent) => recent.id === place.id)) }, { title: 'Recent', places: searchPlaces.filter((place) => recentPlaces.some((recent) => recent.id === place.id)) }, { title: 'Taxi ranks', places: searchPlaces.filter((place) => place.kind === 'rank' && !recentPlaces.some((recent) => recent.id === place.id)) }, { title: 'Towns', places: searchPlaces.filter((place) => place.kind === 'town' && !recentPlaces.some((recent) => recent.id === place.id)) }];
  async function submitPlace(near?: DevicePosition | null) {
    if (!query.trim() || resolvingPlace) return;
    if (offline) { setPlaceError('You’re offline. Reconnect to search for places.'); return; }
    const token = ++placeRequest.current;
    setResolvingPlace(true); setPlaceError('');
    try {
      const bias = searchStep === 'end' && hasCoordinates(origin) ? origin : near;
      const exact = searchStep === 'end' ? searchPlaces.find((place) => place.name.toLowerCase() === query.trim().toLowerCase()) : undefined;
      const place = exact || await findPlace(query, bias, searchStep === 'end' && travelMode === 'Local travel');
      if (token !== placeRequest.current) return;
      if (!place) { setPlaceError(searchStep === 'start' ? 'Could not find that starting place. Try a place name with its town.' : travelMode === 'Long distance' ? 'No matching destination found. Try a town or city.' : 'No matching destination found nearby. Try another place.'); return; }
      if (searchStep === 'start') chooseOrigin(place); else chooseDestination(place);
    } catch { if (token === placeRequest.current) setPlaceError('Places could not load. Check your connection and try again.'); }
    finally { if (token === placeRequest.current) setResolvingPlace(false); }
  }
  function changeQuery(value: string) { placeRequest.current++; setResolvingPlace(false); setQuery(value); setPlaceError(''); }
  useEffect(() => () => { placeRequest.current++; }, []);
  const title = auth ? 'Make Zilla yours' : panel === 'rank' ? rank.name : panel === 'route' ? `Your trip to ${route.name}` : ({ planner: 'When are you going?', search: searchStep === 'start' ? 'Choose your start' : 'Choose your destination', ask: 'Ask Zilla', saved: 'Your saved places', activity: 'Your activity', account: 'Your Zilla', menu: 'Hello, traveller.', hire: 'Travel together', parcel: 'Send it with Zilla', live: 'Nearby taxi ranks' } as Record<string, string>)[panel || ''];

  return { destinationPlace, tracking, selectedMatch, goBack, offline, selectTaxi, changeTaxiFilter, taxiFilter, setTaxiFilter, taxiResults, searchGroups, recentPlaces, tripActive, tripMap, selectedTaxi, viewTaxi, showBoardingStop, editDestination, nearby, resolvingPlace, placeError, submitPlace, origin, searchStep, searchTab, setSearchTab, searchPlaces, chooseOrigin, chooseDestination, editOrigin, plannedFor, plannedLabel, departureDraft, plannerError, futureInfo, openPlanner, changeDeparture, applyDeparture, travelNow, splash, panel, setPanel, service, setService, travelMode, selectTravelMode, rank, route, setRoute, query, setQuery: changeQuery, category, compact, setCompact, recenter, setRecenter, account, setAccount, auth, setAuth, login, setLogin, saved, setSaved, setPendingSave, notice, setNotice, close, openRank, search, saveItem, completeSignIn, results, title };
}

export type ExploreModel = ReturnType<typeof useExploreState>;
