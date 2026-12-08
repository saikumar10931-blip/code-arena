import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import Arena from '../../../components/arena';
import {sections} from '../../../lib/navigation';
const pageTitles:Record<string,string>={library:'Game Library',paths:'Learning Paths',daily:'Daily Challenges',multiplayer:'Multiplayer Arena',leaderboards:'Leaderboards',placement:'Placement Zone',achievements:'Achievements',friends:'Friends',profile:'Profile',settings:'Settings'};
export async function generateMetadata({params}:{params:Promise<{section?:string[]}>}):Promise<Metadata>{
  const {section=[]}=await params;
  return {title:pageTitles[section[0]]??'Arena'};
}
export default async function Page({params,searchParams}:{params:Promise<{section?:string[]}>;searchParams:Promise<{q?:string|string[]}>}){
  const {section=[]}=await params;
  if(section.length>1 || !sections.includes(section[0]??''))notFound();
  const {q}=await searchParams;
  const query=typeof q==='string'?q:'';
  return <Arena key={query} section={section[0]??''} initialQuery={query}/>;
}


