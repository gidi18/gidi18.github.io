import { useState } from 'react';
import { toDepartureValue } from './departure-time';
type Progress={week:string;days:number[];goal:number;notified:boolean;browserAlerts:boolean};
const storageKey='zilla.demo-steps.v1';
export const stepDayLabels=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
function weekInfo(now:Date){const date=toDepartureValue(now).slice(0,10);const noon=new Date(`${date}T12:00:00+02:00`);const day=(noon.getUTCDay()+6)%7;return{day,week:toDepartureValue(new Date(noon.getTime()-day*86400000)).slice(0,10)};}
function sampleProgress(week:string,day:number):Progress{const sample=[600,1100,500,1600,1177,900,0];return{week,days:sample.map((n,i)=>i>day?0:i===day?4023:n),goal:12000,notified:false,browserAlerts:false};}
function load(now:Date){const{week,day}=weekInfo(now);try{const p=typeof window==='undefined'?null:JSON.parse(localStorage.getItem(storageKey)||'null');if(p?.week===week&&Array.isArray(p.days)&&p.days.length===7&&p.days.every((n:unknown)=>typeof n==='number'&&Number.isInteger(n)&&n>=0&&n<=200000)&&[9000,12000,15000,20000].includes(p.goal)&&typeof p.notified==='boolean'&&typeof p.browserAlerts==='boolean')return p as Progress;}catch{}return sampleProgress(week,day);}
export function useStepTracker(onNotice:(message:string)=>void){
  const [progress,setProgress]=useState<Progress>(()=>load(new Date()));const [message,setMessage]=useState('');
  const total=progress.days.reduce((a,b)=>a+b,0);const distance=(total*.00075).toFixed(1);const percent=Math.min(100,Math.round(total/progress.goal*100));
  function save(p:Progress){setProgress(p);try{localStorage.setItem(storageKey,JSON.stringify(p));}catch{setMessage('Progress is available until refresh because browser storage is unavailable.');}}
  function apply(next:Progress){const sum=next.days.reduce((a,b)=>a+b,0);if(sum>=next.goal&&!next.notified){next={...next,notified:true};const text=`Weekly goal reached! ${sum.toLocaleString()} steps — keep moving with Zilla.`;onNotice(text);if(next.browserAlerts&&typeof Notification!=='undefined'&&Notification.permission==='granted'){try{new Notification('Zilla · Weekly goal reached',{body:text,tag:`zilla-steps-${next.week}`});}catch{setMessage('Your goal celebration is shown in Zilla. Browser alerts are unavailable here.');}}}save(next);}
  function current(){const now=new Date();const{week,day}=weekInfo(now);return{day,p:week===progress.week?progress:sampleProgress(week,day)};}
  function demoWalk(){const{day,p}=current();apply({...p,days:p.days.map((n,i)=>i===day?Math.min(200000,n+500):n)});}
  function setGoal(goal:number){if(![9000,12000,15000,20000].includes(goal))return;const{p}=current();apply({...p,goal});}
  function refreshWeek(){const{p}=current();if(p.week!==progress.week)save(p);}
  function reset(){const{week,day}=weekInfo(new Date());save({...sampleProgress(week,day),browserAlerts:progress.browserAlerts});setMessage('Sample progress reset.');}
  async function enableAlerts(){if(typeof Notification==='undefined'){setMessage('Browser alerts are unavailable here. Goal celebrations will still appear in Zilla.');return;}try{const permission=await Notification.requestPermission();if(permission==='granted'){save({...current().p,browserAlerts:true});setMessage('Browser goal alerts enabled while Zilla is open.');}else{setMessage('Browser alerts were not enabled. You’ll still see goal celebrations in Zilla.');}}catch{setMessage('Browser alerts are unavailable here. Goal celebrations will still appear in Zilla.');}}
  function disableAlerts(){save({...current().p,browserAlerts:false});setMessage('Browser alerts turned off. In-app celebrations stay on.');}
  return{progress,total,distance,percent,message,demoWalk,setGoal,refreshWeek,reset,enableAlerts,disableAlerts};
}
