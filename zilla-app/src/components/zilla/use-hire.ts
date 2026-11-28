import { useState } from 'react';
import { departureToDate, toDepartureValue } from './departure-time';
import type { ExploreModel } from './use-explore-state';
export const hireVehicles = [{id:'sedan',name:'Sedan',seats:4,from:350},{id:'minibus',name:'Minibus',seats:15,from:650},{id:'large',name:'Large',seats:22,from:950}] as const;
export type HireDraft = { vehicle?: 'sedan' | 'minibus' | 'large'; type: 'once' | 'recurring'; pickups: string[]; destination: string; start: string; time: string; end: string; days: number[]; passengers: number; hours: number; returnTrip: boolean; returnTime: string };
export type HireQuote = { reference: string; draft: HireDraft; price: number; accepted: boolean };
const storageKey = 'zilla.demo-hires.v1';
export const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
function validDraft(d: HireDraft) {
  return d && (!d.vehicle || hireVehicles.some(v=>v.id===d.vehicle)) && ['once', 'recurring'].includes(d.type) && Array.isArray(d.pickups) && d.pickups.length >= 1 && d.pickups.length <= 6 && d.pickups.every(p => typeof p === 'string' && p.trim().length > 0 && p.length <= 200) && typeof d.destination === 'string' && d.destination.trim().length > 0 && d.destination.length <= 200 && [d.start,d.end].every(v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) && [d.time,d.returnTime].every(v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)) && Array.isArray(d.days) && d.days.length <= 7 && d.days.every(n => Number.isInteger(n) && n >= 1 && n <= 7) && Number.isInteger(d.passengers) && d.passengers >= 1 && d.passengers <= (hireVehicles.find(v=>v.id===(d.vehicle||'minibus'))?.seats||15) && Number.isInteger(d.hours) && d.hours >= 1 && d.hours <= 72 && typeof d.returnTrip === 'boolean';
}
function readHires(): HireQuote[] {
  if (typeof window === 'undefined') return [];
  try { const items = JSON.parse(localStorage.getItem(storageKey) || '[]'); return Array.isArray(items) ? items.filter((q): q is HireQuote => q && /^ZH-[A-F0-9]{8}$/.test(q.reference) && q.accepted === true && Number.isFinite(q.price) && q.price > 0 && validDraft(q.draft)).slice(0,20) : []; } catch { return []; }
}
export function useHire(m: ExploreModel) {
  const [today] = useState(() => toDepartureValue(new Date()).slice(0,10));
  const [draft, setDraft] = useState<HireDraft>(() => ({ type:'once', pickups:[''], destination:'', start:today, time:'14:00', end:today, days:[1,2,3,4,5], passengers:8, vehicle:'minibus', hours:4, returnTrip:true, returnTime:'15:00' }));
  const [hires,setHires] = useState(readHires);
  const [quote,setQuote] = useState<HireQuote | null>(null);
  const [step,setStep] = useState<'form'|'quote'|'confirmed'>('form');
  const [error,setError] = useState('');
  const [warning,setWarning] = useState('');
  const active = m.panel === 'hire' || m.panel === 'my-hires';
  const list = m.panel === 'my-hires';
  function start(type: HireDraft['type'] = 'once') { setDraft(d=>({...d,type}));setQuote(null);setStep('form');setError('');m.setPanel('hire'); }
  function update(patch: Partial<HireDraft>) { setDraft(d=>({...d,...patch}));setError(''); }
  function requestQuote() {
    if(m.offline) { setError('Reconnect to request a quote.');return; }
    if (!validDraft(draft)) { setError('Complete all pickup points and trip details.');return; }
    if(departureToDate(`${draft.start}T${draft.time}`).getTime() <= Date.now()) { setError('Choose a pickup date and time in the future.');return; }
    if(draft.type==='recurring') {
      if(draft.end < draft.start || !draft.days.length) {setError('Choose an end date after the start date and at least one travel day.');return;}
      const startDate=departureToDate(`${draft.start}T12:00`);const endDate=departureToDate(`${draft.end}T12:00`);
      const span=Math.round((endDate.getTime()-startDate.getTime())/86400000);
      const hasDay=Array.from({length:Math.min(7,span+1)},(_,i)=>(startDate.getUTCDay()+i+6)%7+1).some(day=>draft.days.includes(day));
      if(!hasDay) {setError('Choose travel days that fall within your date range.');return;}
      if(draft.returnTrip && draft.returnTime<=draft.time) {setError('Choose a return time after the morning pickup.');return;}
    }
    const daily=650+(draft.pickups.length-1)*60+(draft.returnTrip?450:0);
    const vehicleFactor=({sedan:.7,minibus:1,large:1.4})[draft.vehicle||'minibus'];
    const basePrice=draft.type==='recurring'?daily*draft.days.length:450+draft.hours*180+(draft.pickups.length-1)*120+(draft.returnTrip?250:0);
    const price=Math.round(basePrice*vehicleFactor/10)*10;
    setQuote({reference:`ZH-${crypto.randomUUID().slice(0,8).toUpperCase()}`,draft:{...draft,pickups:draft.pickups.map(s=>s.trim()),destination:draft.destination.trim(),days:[...draft.days].sort((a,b)=>a-b)},price,accepted:false});setStep('quote');setError('');
  }
  function accept() {
    if(!quote || quote.accepted || m.offline) return;
    const accepted={...quote,accepted:true};const next=[accepted,...hires].slice(0,20);setHires(next);setQuote(accepted);setStep('confirmed');
    try {localStorage.setItem(storageKey,JSON.stringify(next));setWarning('');}catch{setWarning('Browser storage is unavailable. This hire will only last until you refresh.');}
  }
  function showHires() {m.setPanel('my-hires');}
  function open(item:HireQuote) {setQuote(item);setDraft(item.draft);setStep('confirmed');m.setPanel('hire');}
  function goBack() {if(list){m.setPanel('menu');}else if(step==='confirmed'){showHires();}else if(step==='quote'){setStep('form');}else{m.close();}}
  return {active,list,today,draft,hires,quote,step,error,warning,start,update,requestQuote,accept,showHires,open,goBack};
}
export type HireModel=ReturnType<typeof useHire>;
