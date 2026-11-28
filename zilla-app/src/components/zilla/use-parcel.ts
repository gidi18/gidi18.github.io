import { useMemo, useState } from 'react';
import { departureLabel, departureToDate, toDepartureValue } from './departure-time';
import { departureSlots, longDistanceRank, longDistanceTowns, sampleLongDuration } from './long-distance-data';
import { distanceKm } from './local-places';
import type { ExploreModel } from './use-explore-state';
import type { TripMapPreview } from './trip-options';
import type { DevicePosition } from './location-types';
export const parcelRanks = longDistanceTowns.map(t=>({id:t.id,name:`${t.name} taxi rank`,address:`${t.name} town centre · demo point`,latitude:t.latitude!,longitude:t.longitude!}));
export const parcelStages=['Awaiting drop-off','At the rank','In transit','Ready for collection','Collected'];
export type ParcelDraft={from:string;to:string;size:'small'|'medium'|'large';description:string;recipient:string;phone:string;date:string;time:string};
export type ParcelRecord={reference:string;code:string;draft:ParcelDraft;fare:number;arrival:string;stage:number};
const storageKey='zilla.demo-parcels.v1';
function validDraft(d:ParcelDraft){return d && parcelRanks.some(r=>r.id===d.from) && parcelRanks.some(r=>r.id===d.to) && d.from!==d.to && ['small','medium','large'].includes(d.size) && [d.description,d.recipient,d.phone].every(v=>typeof v==='string' && v.trim().length>0 && v.length<=200) && /^\d{4}-\d{2}-\d{2}$/.test(d.date) && departureSlots.includes(d.time);}
function readParcels():ParcelRecord[]{if(typeof window==='undefined')return[];try{const items=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(items)?items.filter((p):p is ParcelRecord=>p && /^ZP-[A-F0-9]{8}$/.test(p.reference) && /^\d{6}$/.test(p.code) && validDraft(p.draft) && Number.isFinite(p.fare) && p.fare>0 && typeof p.arrival==='string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(p.arrival) && Number.isFinite(departureToDate(p.arrival).getTime()) && Number.isInteger(p.stage) && p.stage>=0 && p.stage<parcelStages.length).slice(0,20):[];}catch{return[];}}
export function useParcel(m:ExploreModel,position:DevicePosition|null){
  const [openedAt]=useState(()=>new Date());const today=toDepartureValue(openedAt).slice(0,10);const nowTime=toDepartureValue(openedAt).slice(11,16);
  const initialDate=departureSlots.some(t=>t>nowTime)?today:toDepartureValue(new Date(openedAt.getTime()+86400000)).slice(0,10);
  const [draft,setDraft]=useState<ParcelDraft>({from:'',to:'',size:'small',description:'',recipient:'',phone:'',date:initialDate,time:''});
  const [parcels,setParcels]=useState(readParcels);const [record,setRecord]=useState<ParcelRecord|null>(null);const [step,setStep]=useState<'form'|'review'|'tracking'>('form');const [error,setError]=useState('');const [warning,setWarning]=useState('');const [enteredCode,setEnteredCode]=useState('');
  const suggestedRank=position?longDistanceRank(position).name:'Ermelo taxi rank';const from=parcelRanks.find(r=>r.id===draft.from)||parcelRanks.find(r=>r.name===suggestedRank)||parcelRanks[0];
  const times=draft.date<today?[]:departureSlots.filter(t=>draft.date!==today||t>nowTime);const time=times.includes(draft.time)?draft.time:times[0]||'';
  const current=step==='tracking'&&record?record.draft:{...draft,from:from.id,time};
  const fromRank=parcelRanks.find(r=>r.id===current.from)!;const toRank=parcelRanks.find(r=>r.id===current.to);
  const active=m.panel==='parcel'||m.panel==='my-parcels';const list=m.panel==='my-parcels';
  const arrival=toRank&&current.time&&Number.isFinite(departureToDate(`${current.date}T${current.time}`).getTime())?toDepartureValue(new Date(departureToDate(`${current.date}T${current.time}`).getTime()+sampleLongDuration(fromRank,toRank)*60000)):'';
  const fare=toRank?Math.max(50,Math.round((distanceKm(fromRank,toRank)*.2+({small:40,medium:70,large:110}[current.size]))/10)*10):0;
  const map=useMemo<TripMapPreview|null>(()=>active&&!list&&toRank?{mode:'long-distance',rankName:fromRank.name,start:fromRank,pickup:fromRank,end:toRank,stage:'overview',selectedId:'',plate:'',stop:'',walkMinutes:0,dropoff:null,terminus:null,finalDestination:toRank.name,arrivalWalkMetres:null,arrivalWalkMinutes:null}:null,[active,list,fromRank,toRank]);
  function update(patch:Partial<ParcelDraft>){setDraft(d=>({...d,...patch}));setError('');}
  function start(){setRecord(null);setStep('form');setError('');setEnteredCode('');m.setPanel('parcel');}
  function review(){if(m.offline){setError('Reconnect to check departures.');return;}if(!validDraft(current)){setError('Choose different sending and collection ranks and complete the parcel details.');return;}if(!/^\d{7,15}$/.test(current.phone.replace(/\D/g,''))){setError('Enter a sample phone number with 7–15 digits.');return;}if(departureToDate(`${current.date}T${current.time}`).getTime()<=Date.now()){setError('Choose a future departure.');return;}setStep('review');setError('');}
  function save(next:ParcelRecord[]){setParcels(next);try{localStorage.setItem(storageKey,JSON.stringify(next));setWarning('');}catch{setWarning('Browser storage is unavailable. Parcel details will only last until refresh.');}}
  function confirm(){if(m.offline||!validDraft(current))return;if(departureToDate(`${current.date}T${current.time}`).getTime()<=Date.now()){setError('This departure has passed. Go back and choose another.');return;}const item:ParcelRecord={reference:`ZP-${crypto.randomUUID().slice(0,8).toUpperCase()}`,code:String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0'),draft:{...current,description:current.description.trim(),recipient:current.recipient.trim(),phone:current.phone.trim()},fare,arrival,stage:0};save([item,...parcels].slice(0,20));setRecord(item);setStep('tracking');}
  function showParcels(){m.setPanel('my-parcels');}
  function open(item:ParcelRecord){setRecord(item);setDraft(item.draft);setStep('tracking');setError('');setEnteredCode('');m.setPanel('parcel');}
  function advance(){if(!record||record.stage>=4)return;if(record.stage===3&&enteredCode!==record.code){setError('That collection code does not match this parcel.');return;}const next={...record,stage:record.stage+1};save(parcels.map(p=>p.reference===next.reference?next:p));setRecord(next);setError('');}
  function goBack(){if(list)m.setPanel('menu');else if(step==='tracking')showParcels();else if(step==='review')setStep('form');else m.close();}
  return{active,list,map,today,draft:current,times,fromRank,toRank,arrival:step==='tracking'&&record?record.arrival:arrival,fare:step==='tracking'&&record?record.fare:fare,parcels,record,step,error,warning,enteredCode,setEnteredCode,start,update,review,confirm,showParcels,open,advance,goBack,departureLabel};
}
export type ParcelModel=ReturnType<typeof useParcel>;
