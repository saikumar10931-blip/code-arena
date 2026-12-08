'use client';
import {useState} from 'react';
import Link from 'next/link';
import {ArrowRight, Terminal} from 'lucide-react';
export default function Preview(){
  const [answer,setAnswer]=useState<number>();
  return <div className="preview panel"><div className="terminal-bar"><Terminal size={15}/> trace.py <span className="badge">Python</span></div>
    <pre><code><i>values</i> = [2, 4, 6]{'\n'}<b>print</b>(values[-1] + values[0])</code></pre>
    <div className="preview-body"><h3>What does this code print?</h3><div className="option-row">{[6,8,10].map(n=><button key={n} className={'btn ghost '+(answer===n?'selected':'')} onClick={()=>setAnswer(n)} aria-pressed={answer===n}>{n}</button>)}</div>
    <p aria-live="polite" className={answer===undefined?'':answer===8?'feedback-success':'feedback-retry'}>{answer===undefined?'Choose an answer to run the trace.':answer===8?'Correct. Index −1 gives 6 and index 0 gives 2.':'Try again. A negative index counts from the end.'}</p><Link className="text-link" href="/play/output-predictor">Play Output Predictor <ArrowRight size={15}/></Link></div>
  </div>
}

