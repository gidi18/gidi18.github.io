import HireCalendar from './hire-calendar.web';
import { hireVehicles, type HireModel } from './use-hire';
import { type ParcelModel } from './use-parcel';
import { ParcelHub } from './parcel-experience.web';
import './service-landings.css';

function VehiclePicture({type}:{type:string}){return <div className={`vehicle-picture ${type}`} aria-hidden="true"><div className="vehicle-body"><span/><span/><span/></div><i/><i/></div>;}
export function HireLanding({hire:h}:{hire:HireModel}){
 const d=h.draft;
 function people(n:number){h.update({passengers:n,vehicle:n>15?'large':d.vehicle||'minibus'});}
 return <div className="service-landing"><header><h2>A taxi for your plans.</h2><p>Your group. Your schedule. One ride.</p></header><form className="hire-quick-form" onSubmit={e=>{e.preventDefault();h.review();}}>
 <div className="landing-toggle" role="group" aria-label="Hire frequency">{(['once','recurring'] as const).map(type=><button key={type} type="button" className={d.type===type?'selected':''} aria-pressed={d.type===type} onClick={()=>h.update({type,...(type==='recurring'&&d.type!=='recurring'?{days:[1,2,3,4,5,6,7]}:{})})}>{type==='once'?'Once-off':'Recurring'}</button>)}</div>
 <div className="landing-route-card"><label><span className="landing-route-dot"/>Pickup<input required maxLength={200} aria-label="Hire pickup" placeholder="Enter pickup location" value={d.pickups[0]} onChange={e=>{h.update({pickups:[e.target.value,...d.pickups.slice(1)]});}}/></label><label><span className="landing-route-dot end"/>Where to?<input required maxLength={200} aria-label="Hire destination" placeholder="Where to?" value={d.destination} onChange={e=>{h.update({destination:e.target.value});}}/></label></div>
 <HireCalendar hire={h}/>
 <div className="hire-centred-people"><span>How many passengers?</span><div><button type="button" disabled={d.passengers<=1} aria-label="Fewer passengers" onClick={()=>people(d.passengers-1)}>−</button><strong>{d.passengers}<small>{d.passengers===1?'passenger':'passengers'}</small></strong><button type="button" disabled={d.passengers>=21} aria-label="More passengers" onClick={()=>people(d.passengers+1)}>+</button></div></div>
 <div className="landing-vehicle-section"><h3>Choose your taxi</h3><div className="landing-vehicles hire-two-vehicles">{hireVehicles.map(vehicle=><button type="button" key={vehicle.id} aria-label={`${vehicle.seats}-seater taxi`} aria-pressed={(d.vehicle||'minibus')===vehicle.id} className={(d.vehicle||'minibus')===vehicle.id?'selected':''} disabled={d.passengers>vehicle.seats} onClick={()=>h.update({vehicle:vehicle.id})}><VehiclePicture type={vehicle.id}/><strong>{vehicle.name}</strong><small>from <b>R{vehicle.from}</b></small></button>)}</div></div>
 {h.error&&<p className="hire-error" role="alert">{h.error}</p>}<button className="landing-primary" type="submit">Confirm trip</button></form>
 <p className="landing-trust">Verified operators · price confirmed before you pay</p><button type="button" className="landing-quiet" onClick={h.showHires}>My hires{h.hires.length?` · ${h.hires.length} arrangements`:''}</button></div>;
}
export function ParcelLanding({parcel:p}:{parcel:ParcelModel}){
 return <div className="service-landing"><ParcelHub parcel={p} embedded/></div>;
}
