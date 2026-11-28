import { useEffect, useRef, useState } from 'react';
import { driverAssignment, driverRoutePoint } from './driver-assignment';
import { useDeviceLocation } from './use-device-location.web';

type DriverSession={assignmentId:string;phase:'ready'|'live'|'completed';elapsedSeconds:number;startedAt:string|null;completedAt:string|null;useGPS:boolean};
const storageKey='zilla.driver-session.v1';
function initialSession():DriverSession{return{assignmentId:driverAssignment.id,phase:'ready',elapsedSeconds:0,startedAt:null,completedAt:null,useGPS:false};}
function readSession():DriverSession{try{const value=JSON.parse(localStorage.getItem(storageKey)||'null');if(value?.assignmentId===driverAssignment.id&&['ready','live','completed'].includes(value.phase)&&Number.isInteger(value.elapsedSeconds)&&value.elapsedSeconds>=0&&value.elapsedSeconds<=259200&&typeof value.useGPS==='boolean'&&[value.startedAt,value.completedAt].every(date=>date===null||(typeof date==='string'&&Number.isFinite(Date.parse(date)))))return value;}catch{}return initialSession();}
export function useDriverSession(){
 const[session,setSession]=useState<DriverSession|null>(null);const[online,setOnline]=useState(true);const[storageWarning,setStorageWarning]=useState('');const attempt=useRef(0);const location=useDeviceLocation();
 useEffect(()=>{const timer=setTimeout(()=>setSession(readSession()),0);return()=>clearTimeout(timer);},[]);
 useEffect(()=>{const update=()=>setOnline(navigator.onLine);const timer=setTimeout(update,0);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{clearTimeout(timer);window.removeEventListener('online',update);window.removeEventListener('offline',update);};},[]);
 useEffect(()=>{if(!session)return;try{localStorage.setItem(storageKey,JSON.stringify(session));}catch{const timer=setTimeout(()=>setStorageWarning('This browser cannot save the trip after refresh.'),0);return()=>clearTimeout(timer);}},[session]);
 const phase=session?.phase||'loading';const useGPS=session?.useGPS||false;const sharing=phase==='live'&&online&&(!useGPS||!!location.position);
 useEffect(()=>{if(!sharing)return;const timer=setInterval(()=>{if(document.hidden)return;setSession(previous=>previous?.phase==='live'?{...previous,elapsedSeconds:Math.min(259200,previous.elapsedSeconds+1)}:previous);},1000);return()=>clearInterval(timer);},[sharing]);
 function setGPS(value:boolean){attempt.current++;location.stop();setSession(previous=>previous?.phase==='ready'?{...previous,useGPS:value}:previous);}
 function begin(){if(!session||session.phase!=='ready'||!navigator.onLine)return;const token=++attempt.current;const start=()=>{if(attempt.current!==token||!navigator.onLine)return;setSession(previous=>previous?.phase==='ready'?{...previous,phase:'live',startedAt:previous.startedAt||new Date().toISOString(),completedAt:null}:previous);};if(session.useGPS&&!location.position)location.request(start);else start();}
 function resumeGPS(){if(phase==='live'&&useGPS&&online)location.request();}
 function stopSharing(){attempt.current++;location.stop();setSession(previous=>previous?.phase==='live'?{...previous,phase:'ready'}:previous);}
 function complete(){attempt.current++;location.stop();setSession(previous=>previous?.phase==='live'?{...previous,phase:'completed',completedAt:new Date().toISOString()}:previous);}
 const progress=Math.min(1,(session?.elapsedSeconds||0)/(driverAssignment.estimatedMinutes*60));
 const point=phase==='live'&&useGPS&&location.position?location.position:driverRoutePoint(phase==='completed'?1:progress);
 return{session,phase,online,useGPS,sharing,location,progress,point,storageWarning,setGPS,begin,resumeGPS,stopSharing,complete};
}
export type DriverModel=ReturnType<typeof useDriverSession>;
