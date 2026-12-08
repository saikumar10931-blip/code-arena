import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import {games} from '../../../lib/catalog';
import GameRoom from '../../../components/game-room';
export async function generateMetadata({params}:{params:Promise<{id:string}>}):Promise<Metadata>{
  const {id}=await params;
  const game=games.find(item=>item.id===id);
  return game?{title:game.title,description:game.description}:{title:'Game unavailable'};
}
export function generateStaticParams(){return games.map(game=>({id:game.id}));}
export default async function Page({params}:{params:Promise<{id:string}>}) {
  const {id}=await params;
  const selected=games.find(game=>game.id===id);
  if(!selected)notFound();
  return <GameRoom game={selected}/>;
}

