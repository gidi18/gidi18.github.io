import { useEffect, useRef } from 'react';
import NavigationButton from './navigation-button';
import { departureLabel, departureToDate, toDepartureValue } from './departure-time';
import HireCalendar from './hire-calendar.web';
import { hireVehicleName, hireVehicles, weekDays, type HireModel } from './use-hire';
import type { ExploreModel } from './use-explore-state';
import './trip-experience.css';
import './hire-experience.css';

export default function HireExperience({ model:m, hire:h }:{model:ExploreModel;hire:HireModel}) {
  const scroll=useRef<HTMLDivElement>(null);
  useEffect(()=>{scroll.current?.scrollTo({top:0});},[h.step,h.list,h.quote?.reference]);
  useEffect(()=>{function key(e:KeyboardEvent){if(document.querySelector('.hire-calendar-backdrop'))return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();h.goBack();}}window.addEventListener('keydown',key,true);return()=>window.removeEventListener('keydown',key,true);},[h]);
  const d=h.draft;
  const q=h.quote;
  const recurring=d.type==='recurring';
  const review=h.step==='review';
  const display=review || (h.step!=='form' && q);
  const priceUnit=recurring?'per full week':'total for your trip';
  return <div className="web-trip hire-experience" data-testid="hire-experience"><NavigationButton model={{...m,goBack:h.goBack}}/><div className="trip-summary"><span className="trip-summary-start">Taxi with a driver</span><strong>{h.list?'My hires':'Zilla Hire'}</strong></div>
    <section className="trip-sheet hire-sheet" aria-label="Zilla Hire"><div className="trip-grip"/><div className="trip-scroll" ref={scroll}>
      <h2>{h.list?'My hires':h.step==='form'?'Edit trip details':review?'Your trip summary':h.step==='quote'?'Your hire quote':'Your hire arrangement'}</h2>
      {h.list ? <><p>Your accepted quotes, saved on this browser.</p>{h.hires.length?<div className="hire-list">{h.hires.map(item=><button type="button" className="hire-saved" key={item.reference} onClick={()=>h.open(item)}><small>{item.draft.type==='recurring'?'Recurring transport':'Once-off hire'}</small><strong>{item.draft.destination}</strong><span>{departureLabel(`${item.draft.start}T${item.draft.time}`)} SAST</span><span>R{item.price} {item.draft.type==='recurring'?'per full week':'total'}</span><small>{item.reference} · View arrangement →</small></button>)}</div>:<div className="trip-empty"><h3>No hires yet.</h3><p>Plan a trip and accept a quote to find it here.</p></div>}</> : h.step==='form' ? <>
      <p>Tell us what your group needs. Review a quote before agreeing to anything.</p>
      <form id="hire-request" className="hire-form" onSubmit={e=>{e.preventDefault();h.review();}}>
        <div className="hire-types" role="group" aria-label="Hire type"><button type="button" aria-pressed={!recurring} className={!recurring?'active':''} onClick={()=>h.update({type:'once'})}>Once-off trip</button><button type="button" aria-pressed={recurring} className={recurring?'active':''} onClick={()=>h.update({type:'recurring'})}>Recurring transport</button></div>
        <fieldset><legend>Pickup points</legend>{d.pickups.map((pickup,index)=><div className="hire-pickup" key={index}><label>Pickup {index+1}<input required maxLength={200} value={pickup} placeholder="Address or meeting point" onChange={e=>h.update({pickups:d.pickups.map((v,i)=>i===index?e.target.value:v)})}/></label>{d.pickups.length>1 && <button type="button" className="hire-remove" aria-label={`Remove pickup ${index+1}`} onClick={()=>h.update({pickups:d.pickups.filter((_,i)=>i!==index)})}>×</button>}</div>)}{d.pickups.length<6 && <button type="button" className="hire-link" onClick={()=>h.update({pickups:[...d.pickups,'']})}>+ Add pickup point</button>}</fieldset>
        <label>Destination<input required maxLength={200} value={d.destination} placeholder={recurring?'School, workplace or destination':'Where is your group going?'} onChange={e=>h.update({destination:e.target.value})}/></label>
        <HireCalendar hire={h}/>
        <label>Vehicle<select aria-label="Hire vehicle" value={d.vehicle||'minibus'} onChange={e=>h.update({vehicle:e.target.value as typeof d.vehicle,passengers:Math.min(d.passengers,hireVehicles.find(v=>v.id===e.target.value)!.seats)})}>{hireVehicles.map(v=><option key={v.id} value={v.id}>{v.name} · {v.seats} seats</option>)}</select></label><label>Number of passengers<input type="number" min="1" max={hireVehicles.find(v=>v.id===(d.vehicle||'minibus'))!.seats} required value={d.passengers} onChange={e=>h.update({passengers:Number(e.target.value)})}/><span className="hire-help">Choose a vehicle with room for your group.</span></label>
        <label className="hire-checkbox"><input type="checkbox" checked={d.returnTrip} onChange={e=>h.update({returnTrip:e.target.checked})}/>Include a return trip</label>
        {recurring && d.returnTrip && <label>Return pickup time · SAST<input type="time" required value={d.returnTime} onChange={e=>h.update({returnTime:e.target.value})}/></label>}
        {h.error && <p className="hire-error" role="alert">{h.error}</p>}
      </form></> : display && <>
        <div className={review?'hire-receipt':'hire-quote-content'}><div className={`hire-status ${h.step==='confirmed'?'accepted':''}`} role="status"><strong>{review?'Ready to request a quote?':h.step==='confirmed'?'Arrangement confirmed':'Your quote is ready'}</strong><p>{review?'Check your trip details below before requesting a price.':h.step==='confirmed'?(h.warning||'Find this arrangement in Menu → My hires.'):'Review the schedule, inclusions and total before accepting.'}</p></div>
        {!review&&q&&<div className="hire-price"><strong>R{q.price}</strong><span>{priceUnit}</span>{recurring&&<small>R{q.price*4} for four full weeks · R{q.price / d.days.length} per travel day</small>}</div>}
        <dl className="trip-detail-rows"><div><dt>Hire type</dt><dd>{recurring?'Recurring transport':'Once-off trip'}</dd></div><div><dt>Pickup points</dt><dd>{d.pickups.map((point,i)=><span className="hire-stop" key={i}>{i+1}. {point}</span>)}</dd></div><div><dt>Destination</dt><dd>{d.destination}</dd></div><div><dt>{recurring?'Starts':'Pickup'}</dt><dd>{departureLabel(`${d.start}T${d.time}`)} SAST</dd></div>{recurring?<><div><dt>Ends</dt><dd>{d.end}</dd></div><div><dt>Travel days</dt><dd>{d.days.map(day=>weekDays[day-1]).join(', ')}</dd></div></>:<div><dt>Agreed duration</dt><dd>{d.hours} hours · until {departureLabel(toDepartureValue(new Date(departureToDate(`${d.start}T${d.time}`).getTime()+d.hours*3600000)))} SAST</dd></div>}<div><dt>Passengers</dt><dd>{d.passengers} · {hireVehicleName(d)}</dd></div><div><dt>Return trip</dt><dd>{d.returnTrip?(recurring?`Included · pickup ${d.returnTime} SAST`:'Included within the hire duration'):'Not included'}</dd></div>{h.step==='confirmed'&&<div><dt>Reference</dt><dd>{q?.reference}</dd></div>}</dl>
        <h3 className="hire-subheading">{review?'Your trip includes':'Included in this quote'}</h3><ul className="hire-inclusions"><li>Vehicle and driver for your group</li><li>Fuel and the listed pickup points</li><li>{recurring?'The selected weekly schedule':'Travel and waiting within the agreed duration'}</li>{d.returnTrip&&<li>{recurring?'Return journeys on the selected days':'The agreed return journey'}</li>}</ul><p className="hire-help">Extra stops, extra time or route changes need a revised quote.</p>{review&&<button type="button" className="hire-link" onClick={h.edit}>Edit trip details</button>}</div>
      </>}
      {m.offline && <p className="hire-error" role="status">You’re offline. Saved arrangements remain available; reconnect to request or accept a quote.</p>}
    </div><div className="trip-footer">{h.list?<button key="new-hire" type="button" className="trip-action" onClick={()=>h.start()}>Plan a hire</button>:h.step==='form'?<button key="request-quote" type="submit" form="hire-request" className="trip-action" disabled={m.offline}>Confirm trip</button>:review?<button key="review-quote" type="button" className="trip-action" disabled={m.offline} onClick={h.requestQuote}>Request a quote</button>:h.step==='quote'?<button key="accept-quote" type="button" className="trip-action" disabled={m.offline} onClick={h.accept}>Accept quote</button>:<button key="view-hires" type="button" className="trip-action" onClick={h.showHires}>View my hires</button>}</div></section>
  </div>;
}
