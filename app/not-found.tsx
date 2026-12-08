import Link from 'next/link';
import {ArrowLeft, Gamepad2} from 'lucide-react';
import {Brand} from '../components/brand';
export default function NotFound(){
  return <main id="main" tabIndex={-1} className="wrap route-state"><Brand/><section className="panel play-panel"><Gamepad2 aria-hidden="true"/><h1>Page unavailable</h1><p>Choose a game or return to the CodeArena home page.</p><div className="actions"><Link className="btn primary" href="/arena/library">Game Library</Link><Link className="btn ghost" href="/"><ArrowLeft size={16}/> Home</Link></div></section></main>;
}
