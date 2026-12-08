import type {Question} from './missions';
import type {QuizGame} from './practice-formats';

export const sectors=['Programming','Data Structures','Algorithms','Database Management','Computer Networks','Operating Systems','Software Engineering','Cybersecurity','Aptitude','Placement Preparation'] as const;
export const rules=[
  {id:'xp',label:'Lifetime XP'},
  {id:'games',label:'Different games played'},
  {id:'score',label:'Personal best score'},
  {id:'streak',label:'Longest streak in days'},
] as const;
export type Rule=typeof rules[number]['id'];
export type PublishedQuestion=Question&{id:string;game:QuizGame;sector:string;level:number;enabled:boolean};
export type Daily={date:string;game:string;title:string;description:string};
export type Placement={id:string;title:string;description:string;game:string;enabled:boolean};
export type Achievement={id:string;title:string;description:string;rule:Rule;threshold:number;enabled:boolean};
export type Board={title:string;description:string;enabled:boolean};
export type Entry={handle:string;name:string;score:number};
export type Content={questions:PublishedQuestion[];daily:Daily[];placement:Placement[];achievements:Achievement[];board:Board};
export const defaults:Content={
  questions:[],daily:[],
  placement:[
    {id:'trace',title:'Code tracing',description:'Read snippets and predict the output.',game:'output-predictor',enabled:true},
    {id:'debug',title:'Debugging practice',description:'Find and fix common programming errors.',game:'bug-hunter',enabled:true},
    {id:'sort',title:'Sorting fundamentals',description:'Practice comparisons, swaps and algorithm complexity.',game:'sorting-master',enabled:true},
  ],
  achievements:[
    {id:'first',title:'First clear',description:'Complete your first level',rule:'xp',threshold:1,enabled:true},
    {id:'variety',title:'Variety pack',description:'Complete a level in three games',rule:'games',threshold:3,enabled:true},
    {id:'perfect',title:'Perfect practice',description:'Earn a score of 1,000',rule:'score',threshold:1000,enabled:true},
    {id:'streak',title:'Three-day streak',description:'Complete a game on three consecutive days',rule:'streak',threshold:3,enabled:true},
  ],
  board:{title:'Community rankings',description:'Published results from verified community events.',enabled:true},
};
export type Identity={handle:string;name:string;ranked:boolean};
export type Friend={id:number;handle:string;name:string;direction:'incoming'|'outgoing'|'accepted'};
export type Community={identity:Identity|null;friends:Friend[]};
export type Admin={signedIn:boolean;setup:'local'|'key'|null;content?:Content;entries?:Entry[]};

