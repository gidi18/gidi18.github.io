import { longDistanceTowns, sampleLongDuration, sampleLongFare } from './long-distance-data';
import { distanceKm, hasCoordinates, type PlacePoint } from './local-places';
import type { JourneyPlace } from './journey-places';

export type LongDistanceRank = PlacePoint & {id:string;name:string;address:string;destinations:string[]};
// Illustrative route availability, separate from rank locations. Replace with association service data later.
const services: Record<string,string[]> = {
 'ld-durban':['ld-johannesburg','ld-pretoria','ld-ermelo'],
 'ld-johannesburg':['ld-durban','ld-pretoria','ld-mbombela','ld-polokwane','ld-cape-town','ld-ermelo'],
 'ld-pretoria':['ld-durban','ld-johannesburg','ld-mbombela','ld-polokwane','ld-ermelo'],
 'ld-mbombela':['ld-johannesburg','ld-pretoria','ld-ermelo'],
 'ld-polokwane':['ld-johannesburg','ld-pretoria'],
 'ld-cape-town':['ld-johannesburg','ld-durban'],
 'ld-ermelo':['ld-durban','ld-johannesburg','ld-pretoria','ld-mbombela'],
};
export const longDistanceRanks:LongDistanceRank[]=longDistanceTowns.map(town=>({id:town.id,name:`${town.name} taxi rank`,address:`${town.name} town centre`,latitude:town.latitude!,longitude:town.longitude!,destinations:services[town.id]||[]}));
export function destinationTown(destination:JourneyPlace|null){
 if(!hasCoordinates(destination))return null;
 const town=[...longDistanceTowns].filter((town):town is JourneyPlace & PlacePoint=>hasCoordinates(town)).sort((a,b)=>distanceKm(destination,a)-distanceKm(destination,b))[0];
 return town&&distanceKm(destination,town)<=25?town:null;
}

export function ranksServing(destination:JourneyPlace|null){
 const town=destinationTown(destination);
 return town?longDistanceRanks.filter(rank=>rank.destinations.includes(town.id)):[];
}
export type JourneyLeg={from:string;to:string;via:string[];fare:number;minutes:number};
export type RankJourney={legs:JourneyLeg[];fare:number;minutes:number;changeMinutes:number};
// Example itineraries for presenting fares and connections, not verified operator schedules.
const itineraries:Record<string,JourneyLeg[]>={
 'ld-johannesburg:ld-ermelo':[{from:'Johannesburg taxi rank',to:'Ermelo taxi rank',via:['Springs','Bethal'],fare:220,minutes:180}],
 'ld-pretoria:ld-ermelo':[{from:'Pretoria taxi rank',to:'eMalahleni taxi rank',via:[],fare:120,minutes:95},{from:'eMalahleni taxi rank',to:'Ermelo taxi rank',via:['Bethal'],fare:140,minutes:125}],
 'ld-durban:ld-ermelo':[{from:'Durban taxi rank',to:'Ermelo taxi rank',via:['Newcastle','Volksrust'],fare:350,minutes:300}],
 'ld-mbombela:ld-ermelo':[{from:'Mbombela taxi rank',to:'Ermelo taxi rank',via:['Carolina'],fare:180,minutes:165}],
};
export function journeyFromRank(rank:LongDistanceRank|null,destination:JourneyPlace|null):RankJourney|null{
 const town=destinationTown(destination);
 if(!rank||!town||!rank.destinations.includes(town.id))return null;
 const legs=itineraries[`${rank.id}:${town.id}`]||[{from:rank.name,to:`${town.name} taxi rank`,via:[],fare:sampleLongFare(rank,town),minutes:sampleLongDuration(rank,town)}];
 const changeMinutes=(legs.length-1)*20;
 return{legs,fare:legs.reduce((total,leg)=>total+leg.fare,0),minutes:legs.reduce((total,leg)=>total+leg.minutes,0)+changeMinutes,changeMinutes};
}
