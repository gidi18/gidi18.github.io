import { distanceKm, type PlacePoint } from './local-places';

export type DriverAssignment={id:string;routeCode:string;association:string;driver:string;plate:string;vehicle:string;estimatedMinutes:number;origin:string;destination:string;stops:(PlacePoint & {name:string})[]};
export const driverAssignment:DriverAssignment={
 id:'ER-014',routeCode:'ER01',association:'Zilla Transport Association',driver:'Gideon',plate:'ZLA 241 MP',vehicle:'15-seater taxi',estimatedMinutes:22,
 origin:'Ermelo taxi rank',destination:'Wesselton taxi rank',
 stops:[{name:'Ermelo taxi rank',latitude:-26.5333,longitude:29.9833},{name:'Town centre stop',latitude:-26.529,longitude:29.9855},{name:'Northern stop',latitude:-26.5106,longitude:29.9802},{name:'Wesselton taxi rank',latitude:-26.4932,longitude:29.9700}],
};
export function routeKm(assignment:DriverAssignment){return assignment.stops.slice(1).reduce((total,point,index)=>total+distanceKm(assignment.stops[index],point),0);}
export const driverRouteKm=routeKm(driverAssignment);
export function driverRoutePoint(progress:number,assignment:DriverAssignment=driverAssignment):PlacePoint{
 const target=Math.max(0,Math.min(1,progress))*routeKm(assignment);let remaining=target;
 for(let i=1;i<assignment.stops.length;i++){const a=assignment.stops[i-1],b=assignment.stops[i];const length=distanceKm(a,b);if(remaining<=length){const t=length?remaining/length:0;return{latitude:a.latitude+(b.latitude-a.latitude)*t,longitude:a.longitude+(b.longitude-a.longitude)*t};}remaining-=length;}
 return assignment.stops[assignment.stops.length-1];
}
