import { useEffect, useMemo, useRef } from 'react';
import { createDriverMapDocument } from './driver-map-document';
import type { DriverModel } from './use-driver-session';
export default function DriverMap({driver,recenter}:{driver:DriverModel;recenter:number}){
 const frame=useRef<HTMLIFrameElement>(null);const html=useMemo(()=>createDriverMapDocument(driver.assignment),[driver.assignment]);const latitude=driver.point.latitude,longitude=driver.point.longitude,sharing=driver.sharing;
 useEffect(()=>{const send=()=>frame.current?.contentWindow?.postMessage({type:'driver-state',state:{point:{latitude,longitude},sharing}},window.location.origin);function ready(event:MessageEvent){if(event.source===frame.current?.contentWindow&&event.data?.zillaDriverMap&&event.data.type==='ready')send();}window.addEventListener('message',ready);send();return()=>window.removeEventListener('message',ready);},[latitude,longitude,sharing]);
 useEffect(()=>{if(recenter)frame.current?.contentWindow?.postMessage({type:'driver-recenter'},window.location.origin);},[recenter]);
 return <iframe ref={frame} srcDoc={html} className="driver-map" title="Your association-assigned route"/>;
}
