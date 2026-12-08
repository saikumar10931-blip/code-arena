import Link from 'next/link';
import { ArrowUpRight, Clock3, Zap } from 'lucide-react';
import {isQuizGame} from '../lib/practice-formats';
import type {Game} from '../lib/catalog';
export function GameCard({game,progress,heading='h3'}: {game:Game;progress?:number;heading?:'h2'|'h3'}){
  const Heading=heading;
  return <article className={'game-card '+game.tone}>
    <div className="card-art">
      <img src={'/art/'+game.id+'.webp'} alt="" width={780} height={420} loading="lazy" decoding="async"/>
      <span className="badge">{game.difficulty}</span><ArrowUpRight className="card-arrow" size={18}/>
    </div>
    <div className="card-body"><div className="card-kind">{game.subject} · {game.type}</div><Heading>{game.title}</Heading>
      <p>{game.description}</p><p className="skills">{game.skills.join(' · ')}</p>
      {progress!==undefined&&<div className="card-progress"><progress max="100" value={progress} aria-label={game.title+' completion'}/><small>{progress}%</small></div>}
      <div className="card-meta"><span><Clock3 size={14}/>{game.time} min{isQuizGame(game.id)?' quick':''}</span><span className="xp"><Zap size={14}/>+{game.xp} XP</span><Link href={'/play/'+game.id} className="card-play" aria-label={'Play '+game.title}>Play <ArrowUpRight size={13}/></Link></div>
    </div>
  </article>
}





