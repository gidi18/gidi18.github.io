import { departureLabel } from './departure-time';
import HireCalendar from './hire-calendar.web';
import { hireVehicles, type HireModel } from './use-hire';
import { parcelRanks, parcelStages, type ParcelModel } from './use-parcel';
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
 const d=p.draft;const active=p.parcels.filter(item=>item.stage===2).length;const latest=p.parcels[0];
 return <div className="service-landing"><header><h2>Send it with Zilla.</h2><p>From your rank to theirs.</p></header><ol className="parcel-how"><li><b>1</b><span>Drop off<br/>at a rank</span></li><li><b>2</b><span>Travels<br/>by taxi</span></li><li><b>3</b><span>Collect<br/>with a code</span></li></ol><form onSubmit={e=>{e.preventDefault();p.start();}}>
 <div className="landing-route-card"><label><span className="landing-route-dot"/>From<select aria-label="Parcel from rank" value={d.from} onChange={e=>p.update({from:e.target.value})}>{parcelRanks.map(rank=><option key={rank.id} value={rank.id}>{rank.name}</option>)}</select></label><label><span className="landing-route-dot end"/>To<select required aria-label="Parcel to rank" value={d.to} onChange={e=>p.update({to:e.target.value})}><option value="">Choose destination rank</option>{parcelRanks.filter(rank=>rank.id!==d.from).map(rank=><option key={rank.id} value={rank.id}>{rank.name}</option>)}</select></label></div>
 <p className="landing-next-departure">{p.toRank&&d.time?`Next departure · ${departureLabel(`${d.date}T${d.time}`)} SAST`:'Choose a destination to see the next departure.'}</p>
 <h3>Parcel size</h3><div className="landing-parcel-sizes">{([{id:'small',name:'Small',price:50},{id:'medium',name:'Medium',price:80},{id:'large',name:'Large',price:120}] as const).map(size=><button type="button" key={size.id} className={d.size===size.id?'selected':''} aria-pressed={d.size===size.id} onClick={()=>p.update({size:size.id})}><span className={`parcel-box ${size.id}`} aria-hidden="true"/><strong>{size.name}</strong><small>from <b>R{size.price}</b></small></button>)}</div><button type="submit" className="landing-primary">Send a parcel</button></form>
 <button type="button" className="landing-quiet" onClick={p.showParcels}>My parcels{active?` · ${active} in transit`:latest?` · ${parcelStages[latest.stage]}`:''}</button></div>;
}
