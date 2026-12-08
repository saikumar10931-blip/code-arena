'use client';
import {useSyncExternalStore} from 'react';
export type Profile = {name:string;email:string;college?:string;branch?:string;year?:string;semester?:string;experience?:string;language?:string;goals?:string};
export type Record = {score:number;xp:number;levels:number[];plays:number};
type Attempt = {id:string;day:string;xp:number};
export type Progress = {profile?:Profile;xp:number;records:{[id:string]:Record};activity:Attempt[]};
const empty:Progress = {xp:0,records:{},activity:[]};
const key = 'codearena-local-v1';
let cachedRaw:string|null|undefined;
let cached = empty;
function snapshot(){
  try {
    const raw = localStorage.getItem(key);
    if(raw!==cachedRaw){
      cachedRaw=raw;
      cached=empty;
      if(raw){
        const parsed=JSON.parse(raw);
        if(parsed&&typeof parsed.xp==='number'&&parsed.records&&Array.isArray(parsed.activity))cached=parsed;
      }
    }
    return cached;
  } catch {return cached;}
}
function subscribe(callback:()=>void){
  window.addEventListener('storage',callback);
  window.addEventListener('arena-progress',callback);
  return ()=>{window.removeEventListener('storage',callback);window.removeEventListener('arena-progress',callback);};
}
function save(next:Progress){
  try{
    const raw=JSON.stringify(next);
    localStorage.setItem(key,raw);
    cachedRaw=raw;
  }catch{}
  cached=next;
  window.dispatchEvent(new Event('arena-progress'));
}
export function useProgress(){return useSyncExternalStore(subscribe,snapshot,()=>empty);}
export function saveProfile(profile?:Profile){save({...snapshot(),profile});}
export function dayKey(date=new Date()){return [date.getFullYear(),date.getMonth()+1,date.getDate()].join('-');}
const utcDay=(date:Date)=>Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000);
function subscribeToDate(callback:()=>void){
  const interval=window.setInterval(callback,15000);
  window.addEventListener('focus',callback);
  return ()=>{window.clearInterval(interval);window.removeEventListener('focus',callback);};
}
export function useLocalDate(){
  const serial=useSyncExternalStore(subscribeToDate,()=>utcDay(new Date()),()=>null);
  return serial===null?null:new Date(serial*86400000);
}
export function offsetDay(offset:number){const date=new Date();date.setDate(date.getDate()+offset);return dayKey(date);}
export function streak(progress:Progress){
  const days=new Set(progress.activity.map(item=>item.day));
  let offset=days.has(dayKey())?0:-1;
  let count=0;
  while(days.has(offsetDay(offset))){count++;offset--;}
  return count;
}
export function longestStreak(progress:Progress){
  const serials=new Set(progress.activity.map(({day})=>{
    const [year,month,date]=day.split('-').map(Number);
    return Date.UTC(year,month-1,date)/86400000;
  }));
  let longest=0;
  let current=0;
  let previous=-Infinity;
  for(const day of [...serials].sort((a,b)=>a-b)){
    current=day===previous+1?current+1:1;
    longest=Math.max(longest,current);
    previous=day;
  }
  return longest;
}
export function rank(xp:number){return ['Rookie','Debugger','Developer','Code Warrior','Algorithm Master','Architect','Elite Engineer','Code Legend'][Math.min(7,Math.floor(xp/500))];}
export function finish(id:string,level:number,score:number,reward:number){
  const data=snapshot();
  const before=data.records[id]??{score:0,xp:0,levels:[],plays:0};
  const first=!before.levels.includes(level);
  const xp=first?reward:0;
  const record={score:Math.max(score,before.score),xp:before.xp+xp,levels:first?[...before.levels,level]:before.levels,plays:before.plays+1};
  save({...data,xp:data.xp+xp,records:{...data.records,[id]:record},activity:[...data.activity,{id,day:dayKey(),xp}]});
  return {xp,best:record.score};
}




