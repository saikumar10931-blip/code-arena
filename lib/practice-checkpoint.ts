import type {Question} from './missions';
import {practiceFormats, type PracticeFormat, type QuizGame} from './practice-formats';

export type QuizState = {
  index:number; attempt:number; picked?:number; review:boolean; notes:string[];
  earned:number; streak:number; count:number; choices:number;
};
export const emptyQuiz:QuizState={index:0,attempt:0,review:false,notes:[],earned:0,streak:0,count:0,choices:0};
export type PracticeCheckpoint={level:number;format:PracticeFormat;variant:number;elapsed:number;quiz:QuizState;deck?:Question[];sector?:string;runId?:string;updatedAt?:number};
export type SaveStatus='saved'|'unavailable'|'superseded';
const storageKey=(game:QuizGame)=>'codearena-practice-v1:'+game;
export function readPractice(game:QuizGame):PracticeCheckpoint|undefined{
  try{
    const raw=localStorage.getItem(storageKey(game));
    if(!raw)return;
    const value=JSON.parse(raw) as PracticeCheckpoint;
    const format=practiceFormats.find(item=>item.id===value.format&&item.id!=='quick');
    const state=value.quiz;
    if(format&&Number.isInteger(value.level)&&value.level>=0&&value.level<3&&
      Number.isInteger(value.variant)&&value.variant>=0&&Number.isFinite(value.elapsed)&&value.elapsed>=0&&value.elapsed<format.seconds&&
      state&&Number.isInteger(state.index)&&state.index>=0&&state.index<(Array.isArray(value.deck)&&value.deck.length?value.deck.length:format.count)&&
      typeof state.review==='boolean'&&Array.isArray(state.notes)&&state.notes.every(note=>typeof note==='string')&&
      [state.earned,state.streak,state.count,state.choices,state.attempt].every(n=>Number.isFinite(n)&&n>=0)){
      return value;
    }
  }catch{}
}
export function savePractice(game:QuizGame,checkpoint:PracticeCheckpoint,claim=false):SaveStatus{
  try{
    const key=storageKey(game);
    if(!claim){
      const raw=localStorage.getItem(key);
      if(!raw||JSON.parse(raw).runId!==checkpoint.runId)return 'superseded';
    }
    localStorage.setItem(key,JSON.stringify({...checkpoint,updatedAt:Date.now()}));
    return 'saved';
  }catch{return 'unavailable';}
}
export function clearPractice(game:QuizGame,runId:string){
  try{
    if(readPractice(game)?.runId===runId)localStorage.removeItem(storageKey(game));
  }catch{}
}




