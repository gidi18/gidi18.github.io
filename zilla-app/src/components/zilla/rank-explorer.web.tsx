import { useEffect, useMemo, useState } from 'react';
import NavigationButton from './navigation-button';
import { durationLabel } from './long-distance-data';
import { distanceKm, hasCoordinates, type PlacePoint } from './local-places';
import type { JourneyPlace } from './journey-places';
import { journeyFromRank, ranksServing, type LongDistanceRank as TaxiRank } from './long-distance-ranks';
import type { ExploreModel } from './use-explore-state';
import type { TripMapPreview } from './trip-options';
import './trip-experience.css';
import './rank-explorer.css';

type Route={coordinates:PlacePoint[];metres:number;minutes:number};
export function useRankExplorer(position:PlacePoint|null,destination:JourneyPlace|null,enabled:boolean,offline:boolean){
 const[selected,setSelected]=useState<TaxiRank|null>(null);const[stage,setStage]=useState<'details'|'directions'>('details');const[query,setQuery]=useState('');const[attempt,setAttempt]=useState(0);const[result,setResult]=useState<{key:string;route?:Route;error?:string}>({key:''});
 const latitude=position?Number(position.latitude.toFixed(4)):null,longitude=position?Number(position.longitude.toFixed(4)):null;
 const origin=useMemo(()=>latitude!==null&&longitude!==null?{latitude,longitude}:null,[latitude,longitude]);
 const key=enabled&&selected&&origin?`${origin.latitude},${origin.longitude}:${selected.id}:${attempt}`:'';
 useEffect(()=>{
  if(!enabled||!selected||!origin||offline||stage!=='directions')return;
  const controller=new AbortController();let cancelled=false;const timer=setTimeout(()=>controller.abort(),15000);
  const coordinates=`${origin.longitude},${origin.latitude};${selected.longitude},${selected.latitude}`;
  void fetch(`https://router.project-osrm.org/route/v1/driving/${coordinates}?overview=full&geometries=geojson&steps=false`,{signal:controller.signal}).then(async response=>{
   if(!response.ok)throw new Error('Route unavailable');const data=await response.json();const route=data.routes?.[0];const points:unknown=route?.geometry?.coordinates;
   if(data.code!=='Ok'||!Array.isArray(points)||points.length<2||!Number.isFinite(route.distance)||route.distance<0||!Number.isFinite(route.duration)||route.duration<0)throw new Error('Route unavailable');
   const line=points.map((point:unknown)=>{if(!Array.isArray(point))throw new Error('Invalid route');const p={latitude:point[1],longitude:point[0]};if(!hasCoordinates(p))throw new Error('Invalid route');return p;});
   if(!cancelled)setResult({key,route:{coordinates:line,metres:route.distance,minutes:Math.max(1,Math.ceil(route.duration/60))}});
  }).catch(()=>{if(!cancelled)setResult({key,error:'Directions could not load. Try again or open directions in Maps.'});}).finally(()=>clearTimeout(timer));
  return()=>{cancelled=true;clearTimeout(timer);controller.abort();};
 },[enabled,selected,origin,offline,key,stage]);
 const current=result.key===key?result:null;const route=offline?undefined:current?.route;
 const map=useMemo<TripMapPreview|null>(()=>enabled&&selected?{mode:'long-distance',rankAccess:stage==='directions',routeCoordinates:stage==='directions'?route?.coordinates:undefined,rankName:selected.name,start:stage==='directions'?(origin||selected):selected,pickup:selected,end:null,stage:'overview',selectedId:'',plate:'',stop:'',walkMinutes:0,dropoff:null,terminus:null,finalDestination:selected.name,arrivalWalkMetres:null,arrivalWalkMinutes:null}:null,[enabled,selected,origin,route,stage]);
 const ranks=ranksServing(destination).sort((a,b)=>origin?distanceKm(origin,a)-distanceKm(origin,b):a.name.localeCompare(b.name)).filter(rank=>`${rank.name} ${rank.address}`.toLowerCase().includes(query.toLowerCase().trim()));
 useEffect(()=>{if(enabled)return;const timer=setTimeout(()=>{setSelected(null);setStage('details');setQuery('');},0);return()=>clearTimeout(timer);},[enabled]);
 function choose(rank:TaxiRank|null){setSelected(rank);setStage('details');}
 function back(){if(selected&&stage==='directions'){setStage('details');return true;}if(selected){setSelected(null);return true;}return false;}
 return{selected,stage,showDirections:()=>setStage('directions'),journey:journeyFromRank(selected,destination),choose,query,setQuery,ranks,origin,route,map,loading:!!key&&!offline&&!current,error:current?.error||'',retry:()=>setAttempt(value=>value+1),back};
}
export default function RankExplorer({model:m,explorer:t,requestLocation,locating,locationError}:{model:ExploreModel;explorer:ReturnType<typeof useRankExplorer>;requestLocation:()=>void;locating:boolean;locationError:string}){
 function back(){if(!t.back())m.editDestination();}
 useEffect(()=>{function keyboard(event:KeyboardEvent){if(event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();back();}}window.addEventListener('keydown',keyboard,true);return()=>window.removeEventListener('keydown',keyboard,true);});
 const maps=t.selected&&t.origin?`https://www.google.com/maps/dir/?api=1&origin=${t.origin.latitude},${t.origin.longitude}&destination=${t.selected.latitude},${t.selected.longitude}&travelmode=driving`:'';
 return <div className="web-trip rank-explorer" data-testid="rank-explorer"><NavigationButton model={{...m,goBack:back}}/><div className="trip-summary"><span className="trip-summary-start">{t.selected?(m.origin?.name||'Starting point'):'Long distance'}</span><strong>{t.selected?t.selected.name:`To ${m.destinationPlace?.name||m.route.name}`}</strong></div><section className={`trip-sheet ${t.selected?t.stage==='details'?'rank-journey-sheet':'rank-directions-sheet':'rank-directory-sheet'}`} aria-label={t.selected?t.stage==='details'?'Long-distance journey details':'Route to taxi rank':'Taxi ranks'}><div className="trip-grip"/><div className="trip-scroll">
 {t.selected&&t.stage==='details'?<RankJourneyDetails explorer={t} destination={m.destinationPlace?.name||m.route.name}/>:t.selected?<><span className="eyebrow">GET TO THE RANK</span><h2>{t.selected.name}</h2><p>{t.selected.address}</p>{t.origin?<>{m.offline?<p role="status" className="rank-warning">You’re offline. Reconnect to load directions.</p>:t.loading?<p role="status">Finding a route from your starting point…</p>:t.route?<div className="rank-route-metrics"><div><strong>{durationLabel(t.route.minutes)}</strong><span>Estimated drive</span></div><div><strong>{(t.route.metres/1000).toFixed(1)} km</strong><span>To the taxi rank</span></div></div>:<div role="status" className="rank-warning"><p>{t.error}</p><button type="button" className="text-button" onClick={t.retry}>Try directions again</button></div>}</>:<div className="rank-warning"><p>{locating?'Finding your current location…':locationError||'Enable your location to see the route to this rank.'}</p><button type="button" className="secondary-button" disabled={locating} onClick={requestLocation}>{locating?'Finding location…':'Use my current location'}</button></div>}</>:<><h2>Taxis to {m.destinationPlace?.name||m.route.name}</h2><p>These ranks have taxis heading to your destination.{t.origin?' Ordered nearest to furthest from your starting point.':''}</p><button type="button" className="text-button" onClick={m.editDestination}>Change start or destination</button><label className="rank-directory-search"><span>Search taxi ranks</span><input type="search" placeholder="Search a rank or town" value={t.query} onChange={event=>t.setQuery(event.target.value)}/></label>{!t.origin&&<p role="status" className="rank-location-note">{locating?'Finding your current location…':'You can browse ranks now. Enable location for directions.'}</p>}<div className="rank-directory-cards">{t.ranks.map(rank=><button type="button" key={rank.id} className="rank-directory-card" onClick={()=>t.choose(rank)} aria-label={`View journey from ${rank.name}`}><span><strong>{rank.name}</strong><small>{rank.address}</small><small className="rank-serves">Taxis to {m.destinationPlace?.name||m.route.name}</small>{t.origin&&<small>{distanceKm(t.origin,rank).toFixed(1)} km from your start · approximate</small>}</span><span aria-hidden="true">→</span></button>)}</div>{!t.ranks.length&&<div className="trip-empty"><h3>No matching ranks</h3><p>{t.query?'Try another rank name or clear your search.':'No ranks with taxis to this destination are listed yet. Try another destination.'}</p><button className="text-button" type="button" onClick={()=>t.query?t.setQuery(''):m.editDestination()}>{t.query?'Show matching ranks':'Change destination'}</button></div>}</>}
 </div>{t.selected&&<footer className="trip-footer">{t.stage==='details'?<button type="button" className="trip-action" onClick={t.showDirections}>See departure taxi rank →</button>:maps?<a className="trip-action" href={maps} target="_blank" rel="noopener noreferrer">Open directions in Maps ↗</a>:<button type="button" className="trip-action" disabled={locating} onClick={requestLocation}>Use my current location</button>}</footer>}</section></div>;
}

function RankJourneyDetails({explorer:t,destination}:{explorer:ReturnType<typeof useRankExplorer>;destination:string}){
 const journey=t.journey;
 if(!journey)return <div className="trip-empty"><h2>Trip details unavailable</h2><p>Choose another rank to see journey information.</p></div>;
 const changes=journey.legs.length-1;
 return <><span className="eyebrow">YOUR LONG-DISTANCE JOURNEY</span><h2>To {destination}</h2><p>Departing from {t.selected?.name}</p>
 <dl className="trip-detail-rows rank-journey-summary"><div><dt>Ticket price · per person</dt><dd>R{journey.fare}</dd></div><div><dt>Estimated journey time</dt><dd>About {durationLabel(journey.minutes)}</dd></div><div><dt>Taxi changes</dt><dd>{changes?`${changes} change${changes===1?'':'s'}`:'Direct · stay in the same taxi'}</dd></div></dl>
 {!!changes&&<div className="rank-change-note" role="note"><strong>Change taxis at {journey.legs[0].to}</strong><p>The total price includes all {journey.legs.length} taxi legs. Allow about {journey.changeMinutes} min for the connection.</p></div>}
 <h3 className="rank-itinerary-title">Your route</h3><ol className="rank-itinerary">{journey.legs.map((leg,index)=><li key={`${leg.from}:${leg.to}`}><div className="rank-leg-heading"><span>{index+1}</span><strong>{leg.from} → {leg.to}</strong></div>{!!leg.via.length&&<p>Via {leg.via.join(' → ')}</p>}<div className="rank-leg-meta"><span>About {durationLabel(leg.minutes)}</span><strong>R{leg.fare} per person</strong></div>{index<journey.legs.length-1&&<div className="rank-transfer"><strong>Change taxi here</strong><span>At {leg.to}, board a taxi heading to {journey.legs[index+1].to}.</span></div>}</li>)}</ol>
 <p className="rank-journey-note">Confirm the fare and destination with the operator at the rank before boarding.</p></>;
}
