'use client';
import Link from 'next/link';
import {RotateCcw} from 'lucide-react';
export default function Error({reset}:{reset:()=>void}){
  return <main id="main" tabIndex={-1} className="wrap route-state"><section className="panel play-panel"><h1>This page couldn’t load</h1><p>Retry the page or return to the Game Library.</p><div className="actions"><button className="btn primary" onClick={reset}><RotateCcw size={16}/> Retry</button><Link className="btn ghost" href="/arena/library">Game Library</Link></div></section></main>;
}
