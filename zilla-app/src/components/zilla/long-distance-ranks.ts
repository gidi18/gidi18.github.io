import { longDistanceTowns } from './long-distance-data';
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
export function ranksServing(destination:JourneyPlace|null){
 if(!hasCoordinates(destination))return [];
 const town=[...longDistanceTowns].filter((town):town is JourneyPlace & PlacePoint=>hasCoordinates(town)).sort((a,b)=>distanceKm(destination,a)-distanceKm(destination,b))[0];
 if(!town||distanceKm(destination,town)>25)return [];
 return longDistanceRanks.filter(rank=>rank.destinations.includes(town.id));
}
