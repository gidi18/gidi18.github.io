import { useEffect, useState } from 'react';
import { driverAssignment, type DriverAssignment } from './driver-assignment';

export type RegisteredDriver={id:string;name:string;phone:string;plate:string;vehicle:string};
export type AssociationRoute={id:string;code:string;origin:string;destination:string;estimatedMinutes:number;stops:DriverAssignment['stops']};
export type Allocation={id:string;driverId:string;routeId:string;allocatedAt:string;assignment:DriverAssignment};
export type Workspace={version:1;drivers:RegisteredDriver[];routes:AssociationRoute[];allocations:Allocation[]};
export type TripSession={assignmentId:string;phase:'ready'|'live'|'completed';elapsedSeconds:number;startedAt:string|null;completedAt:string|null;useGPS:boolean};
const storeKey='zilla.association.v1';const changed='zilla-association-change';
export const defaultDriverId='driver-gideon';
export function sessionKey(assignmentId:string){return `zilla.driver-trip.${assignmentId}`;}
export const rankOptions=[
 {name:'Ermelo taxi rank',latitude:-26.5333,longitude:29.9833},
 {name:'Wesselton taxi rank',latitude:-26.4932,longitude:29.9700},
 {name:'Breyten taxi rank',latitude:-26.3018,longitude:29.9867},
 {name:'Carolina taxi rank',latitude:-26.0701,longitude:30.1149},
 {name:'Bethal taxi rank',latitude:-26.4557,longitude:29.4656},
];
function seed():Workspace{return{version:1,drivers:[{id:defaultDriverId,name:'Gideon',phone:'',plate:driverAssignment.plate,vehicle:driverAssignment.vehicle}],routes:[{id:'route-er01',code:driverAssignment.routeCode,origin:driverAssignment.origin,destination:driverAssignment.destination,estimatedMinutes:driverAssignment.estimatedMinutes,stops:driverAssignment.stops}],allocations:[{id:driverAssignment.id,driverId:defaultDriverId,routeId:'route-er01',allocatedAt:'2026-11-28T06:00:00.000Z',assignment:driverAssignment}]};}
export function readWorkspace():Workspace{try{const value=JSON.parse(localStorage.getItem(storeKey)||'null');if(value?.version===1&&Array.isArray(value.drivers)&&Array.isArray(value.routes)&&Array.isArray(value.allocations))return value;}catch{}return seed();}
export function readTrip(assignmentId:string):TripSession|null{try{const value=JSON.parse(localStorage.getItem(sessionKey(assignmentId))||(assignmentId===driverAssignment.id?localStorage.getItem('zilla.driver-session.v1'):null)||'null');if(value?.assignmentId===assignmentId&&['ready','live','completed'].includes(value.phase)&&Number.isInteger(value.elapsedSeconds)&&value.elapsedSeconds>=0&&value.elapsedSeconds<=259200&&typeof value.useGPS==='boolean'&&[value.startedAt,value.completedAt].every(date=>date===null||(typeof date==='string'&&Number.isFinite(Date.parse(date)))))return value;}catch{}return null;}
export function notifyWorkspace(){window.dispatchEvent(new Event(changed));}
export function latestAllocation(workspace:Workspace,driverId:string){return [...workspace.allocations].reverse().find(item=>item.driverId===driverId);}
function save(update:(current:Workspace)=>Workspace){const value=update(readWorkspace());localStorage.setItem(storeKey,JSON.stringify(value));notifyWorkspace();}
export function registerDriver(input:Omit<RegisteredDriver,'id'>){const id=crypto.randomUUID();save(current=>{if(current.drivers.some(driver=>driver.plate.replace(/\s/g,'').toLowerCase()===input.plate.replace(/\s/g,'').toLowerCase()))throw new Error('That vehicle plate is already registered.');return{...current,drivers:[...current.drivers,{...input,id}]};});return id;}
export function createAssociationRoute(input:Omit<AssociationRoute,'id'>){const id=crypto.randomUUID();save(current=>{if(current.routes.some(route=>route.code.toLowerCase()===input.code.toLowerCase()))throw new Error('That route code already exists.');return{...current,routes:[...current.routes,{...input,id}]};});return id;}
export function allocateRoute(driverId:string,routeId:string){save(current=>{const driver=current.drivers.find(item=>item.id===driverId),route=current.routes.find(item=>item.id===routeId);if(!driver||!route)throw new Error('Choose a registered driver and route.');const previous=latestAllocation(current,driverId);if(previous&&readTrip(previous.id)?.phase==='live')throw new Error('End the active trip before allocating another route.');const id=crypto.randomUUID();const allocation:Allocation={id,driverId,routeId,allocatedAt:new Date().toISOString(),assignment:{id,routeCode:route.code,association:'Zilla Transport Association',driver:driver.name,plate:driver.plate,vehicle:driver.vehicle,estimatedMinutes:route.estimatedMinutes,origin:route.origin,destination:route.destination,stops:route.stops}};return{...current,allocations:[...current.allocations,allocation]};});}
export function useAssociationWorkspace(){const[workspace,setWorkspace]=useState<Workspace|null>(null);const[revision,setRevision]=useState(0);useEffect(()=>{const refresh=()=>{setWorkspace(readWorkspace());setRevision(value=>value+1);};const timer=setTimeout(refresh,0);window.addEventListener('storage',refresh);window.addEventListener(changed,refresh);return()=>{clearTimeout(timer);window.removeEventListener('storage',refresh);window.removeEventListener(changed,refresh);};},[]);return{workspace,revision};}
