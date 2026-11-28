import { useMemo, useState } from 'react';
import { departureToDate, toDepartureValue } from './departure-time';
import { longDistanceRank, longDistanceTowns } from './long-distance-data';
import { distanceKm } from './local-places';
import type { ExploreModel, Panel } from './use-explore-state';
import type { TripMapPreview } from './trip-options';
import type { DevicePosition } from './location-types';
export const parcelRanks=longDistanceTowns.map(t=>({id:t.id,name:`${t.name} taxi rank`,address:`${t.name} town centre`,latitude:t.latitude!,longitude:t.longitude!}));
export const parcelStages=['Accepted at sending rank','Dispatched','In transit','Ready for collection','Collected'];
export type ParcelDirection='sending'|'receiving';
export type ParcelDraft={from:string;to:string;size:'small'|'medium'|'large';description:string;recipient:string;phone:string;date:string;time:string};
export type ParcelRecord={reference:string;code:string;draft:ParcelDraft;fare:number;arrival:string;stage:number;direction:ParcelDirection;updatedAt:string;pendingHandover?:boolean};
type View='hub'|'tracking'|'ranks'|'rank'|'instructions';
const storageKey='zilla.demo-parcels.v1';
function validDate(value:unknown){return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)&&Number.isFinite(departureToDate(value).getTime());}
function validDraft(d:ParcelDraft){return d&&parcelRanks.some(r=>r.id===d.from)&&parcelRanks.some(r=>r.id===d.to)&&d.from!==d.to&&['small','medium','large'].includes(d.size)&&[d.description,d.recipient,d.phone].every(v=>typeof v==='string'&&v.trim().length>0&&v.length<=200)&&validDate(`${d.date}T${d.time}`);}
function examples(now:Date):ParcelRecord[]{
 const sent=toDepartureValue(new Date(now.getTime()-90*60000));const received=toDepartureValue(new Date(now.getTime()-360*60000));
 return [{reference:'ZP-7F2A91C4',code:'384716',draft:{from:'ld-ermelo',to:'ld-durban',size:'medium',description:'Books and stationery',recipient:'Recipient',phone:'0000000000',date:sent.slice(0,10),time:sent.slice(11,16)},fare:150,arrival:toDepartureValue(new Date(now.getTime()+270*60000)),stage:2,direction:'sending',updatedAt:toDepartureValue(new Date(now.getTime()-15*60000))},{reference:'ZP-3D8B60E2',code:'629418',draft:{from:'ld-johannesburg',to:'ld-ermelo',size:'small',description:'Clothing parcel',recipient:'You',phone:'0000000000',date:received.slice(0,10),time:received.slice(11,16)},fare:90,arrival:toDepartureValue(new Date(now.getTime()-20*60000)),stage:3,direction:'receiving',updatedAt:toDepartureValue(new Date(now.getTime()-20*60000))}];
}
function readParcels():ParcelRecord[]{
 if(typeof window==='undefined')return[];
 try{const raw=localStorage.getItem(storageKey);if(raw===null)return examples(new Date());const items=JSON.parse(raw);if(!Array.isArray(items))return examples(new Date());return items.filter(p=>p&&/^ZP-[A-F0-9]{8}$/.test(p.reference)&&/^\d{6}$/.test(p.code)&&validDraft(p.draft)&&Number.isFinite(p.fare)&&p.fare>0&&validDate(p.arrival)&&Number.isInteger(p.stage)&&p.stage>=0&&p.stage<parcelStages.length).slice(0,20).map(p=>{const legacy=p.direction!=='sending'&&p.direction!=='receiving';return{...p,direction:legacy?'sending':p.direction,pendingHandover:legacy?p.stage===0:p.pendingHandover===true,stage:legacy&&p.stage===1?0:p.stage,updatedAt:validDate(p.updatedAt)?p.updatedAt:p.stage>=3?p.arrival:`${p.draft.date}T${p.draft.time}`};});}catch{return examples(new Date());}
}
export function parcelStatus(item:ParcelRecord){return item.pendingHandover?'Awaiting rank handover':parcelStages[item.stage];}
export function useParcel(m:ExploreModel,position:DevicePosition|null){
 const[directory]=useState(()=>examples(new Date()));
 const[parcels,setParcels]=useState(readParcels);const[record,setRecord]=useState<ParcelRecord|null>(null);const[step,setStep]=useState<View>('hub');const[direction,setDirection]=useState<ParcelDirection>('sending');const[trackingNumber,setTrackingNumber]=useState('');const[rankQuery,setRankQuery]=useState('');const[selectedRankId,setSelectedRankId]=useState('');const[history,setHistory]=useState<{step:View;panel:Panel}[]>([]);const[error,setError]=useState('');const[notice,setNotice]=useState('');const[warning,setWarning]=useState('');
 const active=m.panel==='parcel'||m.panel==='my-parcels';const list=m.panel==='my-parcels';const view:View=list?'hub':step;
 const effectiveView=active?view:'hub';
 const suggestedName=position?longDistanceRank(position).name:'Ermelo taxi rank';const nearest=parcelRanks.find(r=>r.name===suggestedName)||parcelRanks[0];
 const fromRank=(effectiveView==='rank'?parcelRanks.find(r=>r.id===selectedRankId):effectiveView==='tracking'&&record?parcelRanks.find(r=>r.id===record.draft.from):nearest)||nearest;
 const toRank=effectiveView==='tracking'&&record?parcelRanks.find(r=>r.id===record.draft.to):undefined;
 const visibleParcels=parcels.filter(item=>item.direction===direction);
 const ranks=parcelRanks.filter(r=>`${r.name} ${r.address}`.toLowerCase().includes(rankQuery.trim().toLowerCase())).sort((a,b)=>position?distanceKm(position,a)-distanceKm(position,b):Number(b.id===nearest.id)-Number(a.id===nearest.id));
 const map=useMemo<TripMapPreview|null>(()=>active&&(view==='tracking'||view==='rank')?{mode:'long-distance',rankName:fromRank.name,start:fromRank,pickup:fromRank,end:view==='tracking'&&toRank?toRank:null,stage:'overview',selectedId:'',plate:'',stop:'',walkMinutes:0,dropoff:null,terminus:null,finalDestination:toRank?.name||fromRank.name,arrivalWalkMetres:null,arrivalWalkMinutes:null}:null,[active,view,fromRank,toRank]);
 function persist(items:ParcelRecord[]){setParcels(items);try{localStorage.setItem(storageKey,JSON.stringify(items));setWarning('');}catch{setWarning('Browser storage is unavailable. Tracking details will only last until refresh.');}}
 function navigate(next:View){setHistory(items=>[...items,{step:active?view:'hub',panel:m.panel}]);setStep(next);setError('');setNotice('');m.setPanel('parcel');}
 function start(){setHistory([]);setStep('hub');setError('');setNotice('');m.setPanel('parcel');}
 function showParcels(){setHistory([]);setStep('hub');setError('');setNotice('');m.setPanel('my-parcels');}
 function open(item:ParcelRecord){setRecord(item);setDirection(item.direction);navigate('tracking');persist(parcels.some(saved=>saved.reference===item.reference)?parcels:[item,...parcels].slice(0,20));}
 function track(){const value=trackingNumber.trim().toUpperCase().replace(/\s+/g,'');if(!value){setError('Enter the tracking number on your rank receipt.');return;}if(/^\d{6}$/.test(value)){setError('Use your tracking number, not the collection code.');return;}const found=parcels.find(item=>item.reference===value)||directory.find(item=>item.reference===value);if(!found){setError(m.offline?'You’re offline. Only saved parcels are available.':'Parcel not found. Check the tracking number on your rank receipt.');return;}setTrackingNumber(value);open(found);}
 function refresh(){if(!record)return;const saved=parcels.find(p=>p.reference===record.reference);if(saved)setRecord(saved);setNotice(m.offline?'Showing saved tracking information.':'Tracking is up to date.');}
 function findRanks(){setRankQuery('');navigate('ranks');}
 function openRank(id:string){if(!parcelRanks.some(r=>r.id===id))return;setSelectedRankId(id);navigate('rank');}
 function howToSend(){navigate('instructions');}
 function goBack(){if(history.length){const previous=history[history.length-1];setHistory(items=>items.slice(0,-1));setStep(previous.step);setError('');setNotice('');m.setPanel(previous.panel);return;}if(list)m.setPanel('menu');else m.close();}
 return{active,list,view,map,fromRank,toRank,nearest,ranks,rankQuery,setRankQuery,parcels,visibleParcels,record,direction,setDirection,trackingNumber,setTrackingNumber,error,notice,warning,start,showParcels,open,track,refresh,findRanks,openRank,howToSend,goBack};
}
export type ParcelModel=ReturnType<typeof useParcel>;
