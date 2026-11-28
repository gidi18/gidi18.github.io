import { useEffect, useRef, useState } from 'react';
import { type DriverAssignment, driverRoutePoint } from './driver-assignment';
import { notifyWorkspace, readTrip, sessionKey, type TripSession as DriverSession } from './association-store';
import { useDeviceLocation } from './use-device-location.web';

function initialSession(assignmentId:string):DriverSession{return{assignmentId,phase:'ready',elapsedSeconds:0,startedAt:null,completedAt:null,useGPS:false};}
export function useDriverSession(assignment:DriverAssignment){
 const storageKey=sessionKey(assignment.id);
 const[session,setSession]=useState<DriverSession|null>(null);const[online,setOnline]=useState(true);const[storageWarning,setStorageWarning]=useState('');const attempt=useRef(0);const location=useDeviceLocation();
 useEffect(()=>{const timer=setTimeout(()=>setSession(readTrip(assignment.id)||initialSession(assignment.id)),0);return()=>clearTimeout(timer);},[assignment.id]);
 useEffect(()=>{const update=()=>setOnline(navigator.onLine);const timer=setTimeout(update,0);window.addEventListener('online',update);window.addEventListener('offline',update);return()=>{clearTimeout(timer);window.removeEventListener('online',update);window.removeEventListener('offline',update);};},[]);
 useEffect(()=>{if(!session)return;try{localStorage.setItem(storageKey,JSON.stringify(session));notifyWorkspace();}catch{const timer=setTimeout(()=>setStorageWarning('This browser cannot save the trip after refresh.'),0);return()=>clearTimeout(timer);}},[session,storageKey]);
 const phase=session?.phase||'loading';const useGPS=session?.useGPS||false;const sharing=phase==='live'&&online&&(!useGPS||!!location.position);
 useEffect(()=>{if(!sharing)return;const timer=setInterval(()=>{if(document.hidden)return;setSession(previous=>previous?.phase==='live'?{...previous,elapsedSeconds:Math.min(259200,previous.elapsedSeconds+1)}:previous);},1000);return()=>clearInterval(timer);},[sharing]);
 function setGPS(value:boolean){attempt.current++;location.stop();setSession(previous=>previous?.phase==='ready'?{...previous,useGPS:value}:previous);}
 function begin(){if(!session||session.phase!=='ready'||!navigator.onLine)return;const token=++attempt.current;const start=()=>{if(attempt.current!==token||!navigator.onLine)return;setSession(previous=>previous?.phase==='ready'?{...previous,phase:'live',startedAt:previous.startedAt||new Date().toISOString(),completedAt:null}:previous);};if(session.useGPS&&!location.position)location.request(start);else start();}
 function resumeGPS(){if(phase==='live'&&useGPS&&online)location.request();}
 function stopSharing(){attempt.current++;location.stop();setSession(previous=>previous?.phase==='live'?{...previous,phase:'ready'}:previous);}
 function complete(){attempt.current++;location.stop();setSession(previous=>previous?.phase==='live'?{...previous,phase:'completed',completedAt:new Date().toISOString()}:previous);}
 const progress=Math.min(1,(session?.elapsedSeconds||0)/(assignment.estimatedMinutes*60));
 const point=phase==='live'&&useGPS&&location.position?location.position:driverRoutePoint(phase==='completed'?1:progress,assignment);
 return{assignment,session,phase,online,useGPS,sharing,location,progress,point,storageWarning,setGPS,begin,resumeGPS,stopSharing,complete};
}
export type DriverModel=ReturnType<typeof useDriverSession>;
