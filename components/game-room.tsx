'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Check,Clock3,HelpCircle,Maximize,Pause,Play,RotateCcw,Trophy,Volume2,VolumeX,Zap} from 'lucide-react';
import {languages,type Game} from '../lib/catalog';
import {algorithms,builders,levels,racers,sortComplexity,sortingPlan,type Question} from '../lib/missions';
import {finish,useProgress} from '../lib/progress';
import {usePublished} from '../lib/platform-client';
import {sectors} from '../lib/platform-data';
import {questionBank,roundQuestions} from '../lib/question-bank';
import {isQuizGame,practiceFormats,type PracticeFormat,type QuizGame} from '../lib/practice-formats';
import {clearPractice,emptyQuiz,readPractice,savePractice,type PracticeCheckpoint,type QuizState,type SaveStatus} from '../lib/practice-checkpoint';
type Result={accuracy:number;score:number;notes:string[];success:boolean;questionSummary?:string};
type Summary=Result&{xp:number;best:number;time:number};
const duration=(game:string,level:number)=>game==='code-racer'?[60,75,90][level]:game==='output-predictor'?60:game==='bug-hunter'?120:0;
function timeLabel(seconds:number,long:boolean){
  if(!long)return seconds+'s';
  const hours=Math.floor(seconds/3600);
  const minutes=Math.floor(seconds%3600/60);
  const remainder=String(seconds%60).padStart(2,'0');
  return hours?hours+':'+String(minutes).padStart(2,'0')+':'+remainder:minutes+':'+remainder;
}
const instructions={
  'code-racer':'Type the snippet exactly, including newlines and spaces. Pasting is disabled for typing practice.',
  'bug-hunter':'Choose the repair that matches the mission. You get two attempts per bug. Review the explanation before moving on.',
  'sorting-master':'Follow the highlighted pair. Swap it by dropping one tile onto the other or using Swap. Use Keep order for comparisons that leave both tiles in place.',
  'output-predictor':'Select the exact output. Consecutive correct answers earn bonus points. Complete the round before the timer expires.',
  'code-builder':'Drag a block onto a new position or use its up/down buttons. Submit when the lines are in execution order.',
};
export default function GameRoom({game}:{game:Game}){
  const router=useRouter();
  const ref=useRef<HTMLElement>(null);
  const dialog=useRef<HTMLDialogElement>(null);
  const dialogTrigger=useRef<HTMLElement|null>(null);
  const returningFocus=useRef(false);
  const pendingLevel=useRef<number|undefined>(undefined);
  const resultHeading=useRef<HTMLHeadingElement>(null);
  const setupHeading=useRef<HTMLHeadingElement>(null);
  const settled=useRef(false);
  const wasPaused=useRef(false);
  const clock=useRef({ms:0});
  const [reading,setReading]=useState(false);
  const [dialogAction,setDialogAction]=useState<'exit'|'restart'|'replace'>('exit');
  const [runId,setRunId]=useState('');
  const [saveStatus,setSaveStatus]=useState<SaveStatus>();
  const progress=useProgress();
  const [level,setLevel]=useState(0);const [language,setLanguage]=useState<typeof languages[number]>('Python');const [algorithm,setAlgorithm]=useState<typeof algorithms[number]>('Bubble sort');
  const [mode,setMode]=useState<'ready'|'playing'|'result'>('ready');const [paused,setPaused]=useState(false);const [sound,setSound]=useState(false);const [hint,setHint]=useState(false);const [help,setHelp]=useState(false);
  const [elapsed,setElapsed]=useState(0);const [meter,setMeter]=useState(0);const [score,setScore]=useState(0);const [run,setRun]=useState(0);const [summary,setSummary]=useState<Summary>();const [fullscreenError,setFullscreenError]=useState('');
  const [format,setFormat]=useState<PracticeFormat>('quick');
  const [variant,setVariant]=useState(0);
  const [initialQuiz,setInitialQuiz]=useState<QuizState>();
  const [saved,setSaved]=useState<PracticeCheckpoint>();
  const [sector,setSector]=useState('all');
  const [activeDeck,setActiveDeck]=useState<Question[]>();
  const published=usePublished();
  const authored=published.questions.filter(item=>item.game===game.id&&item.level===level);
  const sectorOptions=sectors.filter(item=>authored.some(question=>question.sector===item));
  const selectedSector=sector==='all'||sector==='published'||sectorOptions.some(item=>item===sector)?sector:'all';
  const selectedAuthored=authored.filter(item=>selectedSector==='all'||selectedSector==='published'||item.sector===selectedSector);
  const quizId=isQuizGame(game.id)?game.id:undefined;
  const round=practiceFormats.find(item=>item.id===format)!;
  const extended=Boolean(quizId&&format!=='quick');
  const limit=extended?round.seconds:duration(game.id,level);
  useEffect(()=>{
    if(mode==='ready'&&quizId)setSaved(readPractice(quizId));
  },[mode,quizId]);
  const active=mode==='playing'&&!paused&&!reading;
  function openDialog(action:typeof dialogAction){
    dialogTrigger.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
    wasPaused.current=paused;
    setDialogAction(action);
    setPaused(true);
    dialog.current?.showModal();
  }
  function closeExit(){
    dialog.current?.close();
    returningFocus.current=mode==='playing'&&!wasPaused.current;
    setPaused(wasPaused.current);
    dialogTrigger.current?.focus();
  }
  useEffect(()=>{
    if(mode==='result')resultHeading.current?.focus();
    if(mode==='ready'&&run>0)setupHeading.current?.focus();
  },[mode,run]);
  useEffect(()=>{
    if(mode!=='playing'||paused)return;
    if(returningFocus.current){returningFocus.current=false;return;}
    const target=ref.current?.querySelector<HTMLElement>('.game-fieldset textarea, .game-fieldset h2');
    const typing=ref.current?.querySelector<HTMLElement>('.game-fieldset textarea');
    (typing??target)?.focus({preventScroll:true});
  },[mode,paused,run]);
  function start(checkpoint?:PracticeCheckpoint,newLevel?:number){
    const seconds=checkpoint?.elapsed??0;
    const quiz=checkpoint?.quiz;
    const selectedFormat=checkpoint?.format??format;
    const selectedLevel=checkpoint?.level??newLevel??level;
    const nextRunId=globalThis.crypto?.randomUUID?.()??Math.random().toString(36).slice(2);
    const seed=checkpoint?.variant??Math.floor(Math.random()*60);
    let deck=checkpoint?.deck;
    if(!deck&&quizId){
      const original=roundQuestions(quizId,selectedLevel,selectedFormat,seed);
      const source=published.questions.filter(item=>item.game===quizId&&item.level===selectedLevel);
      const limit=practiceFormats.find(item=>item.id===selectedFormat)!.count;
      const relevant=source.filter(item=>selectedSector==='all'||selectedSector==='published'||item.sector===selectedSector);
      if(checkpoint)deck=original;
      else if(selectedSector==='all'||!relevant.length)deck=[...relevant,...original].slice(0,limit);
      else deck=relevant.slice(0,limit);
    }
    setActiveDeck(deck);
    setRunId(nextRunId);
    setSaveStatus(quizId&&selectedFormat!=='quick'?savePractice(quizId,{level:selectedLevel,format:selectedFormat,variant:seed,elapsed:seconds,quiz:quiz??emptyQuiz,deck,sector:checkpoint?.sector??selectedSector,runId:nextRunId},true):undefined);
    clock.current={ms:seconds*1000};
    settled.current=false;
    setLevel(selectedLevel);
    if(checkpoint){setFormat(checkpoint.format);setSector(checkpoint.sector??'all');}
    setInitialQuiz(quiz);
    setVariant(seed);
    setReading(quiz?.review??false);
    setMode('playing');
    setPaused(false);
    setElapsed(seconds);
    setHint(false);
    setMeter(0);
    setScore(0);
    setRun(value=>value+1);
  }
  function play(){start();}
  function requestPlay(newLevel?:number){
    pendingLevel.current=newLevel;
    if(extended&&quizId&&readPractice(quizId))openDialog('replace');
    else start(undefined,newLevel);
  }
  function done(result:Result){
    if(settled.current)return;
    settled.current=true;
    if(extended&&quizId)clearPractice(quizId,runId);
    const best=progress.records[game.id]?.score??0;
    const reward=result.success?finish(game.id,level,result.score,game.xp):{xp:0,best};
    setSummary({...result,...reward,time:elapsed});
    setScore(result.score);setMode('result');setPaused(false);
    if(sound&&result.success){
      try{const ctx=new AudioContext();const oscillator=ctx.createOscillator();const gain=ctx.createGain();gain.gain.value=.08;oscillator.frequency.value=660;oscillator.connect(gain);gain.connect(ctx.destination);oscillator.onended=()=>{void ctx.close();};oscillator.start();oscillator.stop(ctx.currentTime+.15);}catch{}
    }
  }
  useEffect(()=>{
    if(!active)return;
    const attemptClock=clock.current;
    const started=performance.now();
    const tick=()=>setElapsed(Math.floor((attemptClock.ms+performance.now()-started)/1000));
    const timer=setInterval(tick,125);
    return ()=>{
      clearInterval(timer);
      attemptClock.ms+=performance.now()-started;
    };
  },[active,run]);
  useEffect(()=>{
    function keyboard(event:KeyboardEvent){
      if(event.key==='Escape'&&mode==='playing'&&!dialog.current?.open&&!document.fullscreenElement)setPaused(value=>!value);
    }
    window.addEventListener('keydown',keyboard);
    return ()=>window.removeEventListener('keydown',keyboard);
  },[mode]);
  async function fullscreen(){
    try{if(document.fullscreenElement)await document.exitFullscreen();else await ref.current?.requestFullscreen();setFullscreenError('');}
    catch{setFullscreenError('Fullscreen is unavailable on this device.');}
  }
  return <main ref={ref} id="main" tabIndex={-1} className={'game-room '+game.tone}><div className="play-wrap">
    <header className="game-top"><button className="btn ghost" onClick={()=>{if(mode==='playing'){openDialog('exit');}else router.push('/arena/library');}}><ArrowLeft size={17}/> Library</button><div className="game-tools">
    <button className="icon-btn" title="Instructions" aria-label="Instructions" aria-expanded={help} onClick={()=>setHelp(!help)}><HelpCircle size={19}/></button>
    <button className="icon-btn" title={sound?'Mute sound':'Enable sound'} aria-label={sound?'Mute sound':'Enable sound'} aria-pressed={sound} onClick={()=>setSound(!sound)}>{sound?<Volume2 size={19}/>:<VolumeX size={19}/>}</button>
    <button className="icon-btn" title="Fullscreen" aria-label="Toggle fullscreen" onClick={fullscreen}><Maximize size={18}/></button></div></header>
    {fullscreenError&&<p role="status">{fullscreenError}</p>}
    <div className="play-title"><span className="eyebrow">{game.subject} / {game.type}</span><h1>{game.title}</h1><p>{game.description}</p></div>
    {mode!=='ready'&&<><div className="scorebar panel"><span><Trophy size={17}/> Score <strong>{score}</strong></span><span><Zap size={17}/> <strong>{progress.xp} XP</strong></span><span><Clock3 size={17}/> <strong>{timeLabel(limit?Math.max(0,limit-elapsed):elapsed,extended)}</strong><small>{reading&&mode==='playing'?'timer paused':limit?'left':'elapsed'}</small></span><span>Level <strong>{level+1}/3</strong></span></div>
    <progress className="game-progress" value={meter} max={100} aria-label="Mission progress"/></>}
    {(help||mode==='ready')&&<p className="instructions">{instructions[game.id]} {mode==='playing'&&'Press Escape to pause or resume.'}</p>}
    {mode==='ready'&&saved&&<section className="panel saved-round">
      <span className="saved-icon"><Clock3 size={22} aria-hidden="true"/></span>
      <div><h2>Saved round</h2><p>{levels[saved.level]} · {practiceFormats.find(item=>item.id===saved.format)?.label}</p><small>Question {saved.quiz.index+1} · {timeLabel((practiceFormats.find(item=>item.id===saved.format)?.seconds??0)-saved.elapsed,true)} left</small></div>
      <button className="btn primary" onClick={()=>{
        const latest=quizId?readPractice(quizId):undefined;
        if(latest)start(latest);else setSaved(undefined);
      }}><Play size={16}/> Resume saved round</button>
    </section>}
    {mode==='ready'&&<section className="panel play-panel"><h2 ref={setupHeading} tabIndex={-1}>Mission setup</h2><div className="setup"><label>Difficulty<select value={level} onChange={e=>setLevel(Number(e.target.value))}>{levels.map((item,i)=><option value={i} key={item}>{item}</option>)}</select></label>{quizId&&authored.length>0&&<label>Question sector<select aria-label="Question sector" value={selectedSector} onChange={event=>setSector(event.target.value)}><option value="all">All topics</option><option value="published">Published questions only</option>{sectorOptions.map(item=><option key={item}>{item}</option>)}</select></label>}{quizId&&<label>Round length<select aria-label="Round length" value={format} onChange={e=>setFormat(e.target.value as PracticeFormat)}>{practiceFormats.map(item=><option key={item.id} value={item.id}>{item.label} · {item.count} questions</option>)}</select></label>}{game.id==='code-racer'&&<label>Language<select value={language} onChange={e=>setLanguage(e.target.value as typeof language)}>{languages.map(item=><option key={item}>{item}</option>)}</select></label>}{game.id==='sorting-master'&&<label>Algorithm<select value={algorithm} onChange={e=>setAlgorithm(e.target.value as typeof algorithm)}>{algorithms.map(item=><option key={item}>{item}</option>)}</select></label>}</div>{quizId&&<p>{selectedSector==='all'?questionBank(quizId,level).length+authored.length:selectedAuthored.length} questions at this difficulty. Each game keeps one longer round in this browser. Solve at least half the questions to clear it.</p>}<p>Personal best · {progress.records[game.id]?.score??'—'}</p><div className="actions"><button className={'btn '+(saved?'ghost':'primary')} onClick={()=>requestPlay()}><Play size={17}/> {extended&&saved?'Start new mission':'Start mission'}</button></div></section>}
    {mode==='playing'&&<><div className="game-actions"><button className="btn ghost" onClick={()=>setPaused(!paused)}>{paused?<Play size={16}/>:<Pause size={16}/>} {paused?'Resume':'Pause'}</button><button className="btn ghost" onClick={()=>extended?openDialog('restart'):play()}><RotateCcw size={16}/> Restart</button><button className="btn ghost" disabled={paused} aria-pressed={hint} onClick={()=>setHint(!hint)}>Hint</button></div>
    {paused&&<div className="panel play-panel" role="status"><h2>Paused</h2><p>{extended&&saveStatus==='saved'?'Your place is saved in this browser.':'Resume when you’re ready.'}</p></div>}
    {extended&&saveStatus&&saveStatus!=='saved'&&<p className="save-warning" role="status">{saveStatus==='superseded'?'Another tab took over this saved round. You can finish here, but this tab cannot save it.':'This browser could not save your round. Keep this tab open to continue.'}</p>}
    <fieldset className="game-fieldset" disabled={paused} hidden={paused}><Mission key={run} id={game.id} level={level} format={format} variant={variant} initialQuiz={initialQuiz} deck={activeDeck} sector={sector} runId={runId} setSaveStatus={setSaveStatus} language={language} algorithm={algorithm} hint={hint} elapsed={elapsed} limit={limit} setMeter={setMeter} setScore={setScore} setReading={setReading} done={done}/></fieldset></>}
    {mode==='result'&&summary&&<section className={'panel play-panel result '+(summary.success?'result-success':'')}><span className="result-emblem"><Trophy size={26}/></span><h2 ref={resultHeading} tabIndex={-1}>{summary.success?'Mission complete.':'Mission ended.'}</h2><div className="result-stats">{[['Score',summary.score],['XP earned','+'+summary.xp],['Accuracy',summary.accuracy+'%'],['Time',timeLabel(summary.time,extended)],['Personal best',summary.best]].map(([label,value])=><div key={label}><strong>{value}</strong><small>{label}</small></div>)}</div><p>Concepts practiced · {game.skills.join(', ')}</p>{summary.questionSummary&&<p>{summary.questionSummary}</p>}{extended?<details className="practice-review"><summary>Review answers and explanations</summary><ul>{summary.notes.map((note,index)=><li key={index}>{note}</li>)}</ul></details>:<ul>{summary.notes.map((note,index)=><li key={index}>{note}</li>)}</ul>}<div className="actions"><button className="btn ghost" onClick={()=>requestPlay()}><RotateCcw size={16}/> Retry</button>{summary.success&&level<2&&<button className="btn primary" onClick={()=>requestPlay(level+1)}>Next level <ArrowRight size={16}/></button>}<button className="btn ghost" onClick={()=>setMode('ready')}>Mission setup</button><Link className="text-link" href="/arena/library">Back to library</Link></div></section>}
    <dialog ref={dialog} aria-labelledby="exit-title" onCancel={event=>{event.preventDefault();closeExit();}} className="panel play-panel"><h2 id="exit-title">{dialogAction==='restart'?'Restart this round?':dialogAction==='replace'?'Replace your saved round?':'Leave this mission?'}</h2>
    <p>{dialogAction!=='exit'?'Your current saved answers and time will be replaced.':extended&&saveStatus==='saved'?'Resume this round from the Game Library.':'This attempt will be cleared.'}</p>
    <div className="actions">
      <button className="btn ghost" autoFocus onClick={closeExit}>{dialogAction==='replace'?'Cancel':'Keep playing'}</button>
      {dialogAction==='exit'?<Link className="btn primary" href="/arena/library">Leave mission</Link>:<button className="btn primary" onClick={()=>{dialog.current?.close();start(undefined,dialogAction==='replace'?pendingLevel.current:undefined);}}>{dialogAction==='restart'?'Restart round':'Replace saved round'}</button>}
    </div></dialog>
  </div></main>;
}
type MissionProps={id:Game['id'];level:number;format:PracticeFormat;variant:number;initialQuiz?:QuizState;deck?:Question[];sector:string;runId:string;setSaveStatus:(status:SaveStatus)=>void;language:typeof languages[number];algorithm:typeof algorithms[number];hint:boolean;elapsed:number;limit:number;setMeter:(n:number)=>void;setScore:(n:number)=>void;setReading:(reading:boolean)=>void;done:(result:Result)=>void};
function Mission(props:MissionProps){
  if(props.id==='code-racer')return <Racer {...props}/>;
  if(props.id==='code-builder')return <Builder {...props}/>;
  if(props.id==='sorting-master')return <Sorter {...props}/>;
  if(isQuizGame(props.id))return <Quiz {...props} id={props.id}/>;
  return null;
}
function Tokens({code}:{code:string}){
  return code.split(/(\b(?:const|let|def|for|if|in|return|int|static|void|while|print)\b|\b\d+\b|"[^"]*")/g).map((token,i)=><span key={i} className={i%2===1?'syntax':''}>{token}</span>);
}
function Racer({level,language,hint,elapsed,limit,setMeter,setScore,done}:MissionProps){
  const text=racers[language][level];const [typed,setTyped]=useState('');const [keys,setKeys]=useState(0);const [correct,setCorrect]=useState(0);
  const accuracy=keys?Math.round(correct/keys*100):100;
  const matched=[...typed].filter((character,index)=>character===text[index]).length;
  const wpm=elapsed?Math.round((matched/5)/elapsed*60):0;
  useEffect(()=>{if(elapsed>=limit)done({score:Math.round(accuracy*10*matched/text.length),accuracy,notes:['The countdown ended. Copy the entire snippet before time runs out.'],success:false});},[elapsed,limit,accuracy,matched,text.length,done]);
  function change(value:string){
    const next=value.slice(0,text.length);let start=0;
    while(start<typed.length&&start<next.length&&typed[start]===next[start])start++;
    let tail=0;
    while(tail<typed.length-start&&tail<next.length-start&&typed[typed.length-1-tail]===next[next.length-1-tail])tail++;
    const inserted=next.slice(start,next.length-tail);
    const added=inserted.length;
    const matches=[...inserted].filter((c,i)=>text[start+i]===c).length;
    const newAccuracy=keys+added?Math.round((correct+matches)/(keys+added)*100):accuracy;
    setKeys(keys+added);setCorrect(correct+matches);setTyped(next);
    const prefix=[...next].filter((char,i)=>char===text[i]).length;
    setMeter(prefix/text.length*100);setScore(Math.round(newAccuracy*10*prefix/text.length));
    if(next===text)done({score:newAccuracy*10,accuracy:newAccuracy,notes:[language+' syntax repeated successfully.',newAccuracy===100?'Every keystroke matched.':'Review highlighted errors during a retry.'],success:true});
  }
  return <section className="panel play-panel"><h2 tabIndex={-1}>Type the snippet</h2><p>{language} · {accuracy}% accuracy · {wpm} WPM</p>
    <pre className="code-area"><code><Tokens code={text}/></code></pre><pre className="code-area race-trace" aria-hidden="true">{[...text].map((c,i)=><span key={i} className={i<typed.length?(c===typed[i]?'correct':'incorrect'):i===typed.length?'current':''}>{c==='\n'&&i<typed.length&&typed[i]!=='\n'?'↵\n':c}</span>)}</pre>
    <label>Your code<textarea aria-describedby={hint?'typing-hint':undefined} spellCheck={false} autoCapitalize="off" onPaste={e=>e.preventDefault()} value={typed} onChange={e=>change(e.target.value)} onKeyDown={e=>{if(e.key==='Tab'&&!e.shiftKey&&e.currentTarget.selectionStart===typed.length&&text.slice(typed.length,typed.length+4)==='    '){e.preventDefault();change(typed+'    ');}}} rows={5}/></label>
    {hint&&<p className="hint" id="typing-hint">Copy indentation exactly. You can use four spaces or Tab at a four-space indentation point. Shift+Tab moves focus back.</p>}</section>;
}
function Quiz({id,level,format,variant,initialQuiz,deck,sector,runId,setSaveStatus,hint,elapsed,limit,setMeter,setScore,setReading,done}:MissionProps&{id:QuizGame}){
  const questions=deck??roundQuestions(id,level,format,variant);
  const extended=format!=='quick';
  const [state,setState]=useState(initialQuiz??emptyQuiz);
  const {index,attempt,picked,review,notes,earned,streak,count,choices}=state;
  const item=questions[index];
  const questionHeading=useRef<HTMLHeadingElement>(null);
  const nextButton=useRef<HTMLButtonElement>(null);
  const optionButtons=useRef<Array<HTMLButtonElement|null>>([]);
  const scoreFor=(points:number)=>extended?Math.round(1000*points/(105*questions.length-5)):Math.min(1000,points);
  const score=scoreFor(earned);
  const accuracy=Math.round(count/Math.max(1,choices)*100);
  const answered=index+Number(review);

  useEffect(()=>{if(review)nextButton.current?.focus();else if(index>0)questionHeading.current?.focus();},[index,review]);
  useEffect(()=>{
    setScore(score);
    setMeter(answered/questions.length*100);
  },[score,answered,questions.length,setScore,setMeter]);
  useEffect(()=>{
    if(extended&&elapsed<limit)setSaveStatus(savePractice(id,{level,format,variant,elapsed,quiz:state,deck:questions,sector,runId}));
  },[extended,id,level,format,variant,elapsed,limit,state,runId,setSaveStatus,deck,sector]);
  useEffect(()=>{
    if(limit&&elapsed>=limit&&!review)done({accuracy,score,notes:[...notes,'Time expired. '+item.why],success:false,questionSummary:extended?count+' of '+questions.length+' solved before time expired.':undefined});
  },[elapsed,limit,accuracy,score,notes,done,item.why,review,extended,count,questions.length]);

  function choose(i:number){
    if(review||i===picked)return;
    const right=i===item.answer;
    if(!right&&id==='bug-hunter'&&attempt===0){
      setState({...state,picked:i,choices:choices+1,attempt:1,streak:0});
      optionButtons.current.find((_,index)=>index!==i)?.focus();
      return;
    }
    const nextStreak=right?streak+1:0;
    const bonus=extended?Math.min(1,Math.max(0,nextStreak-1))*5:Math.max(0,nextStreak-1)*50;
    const base=extended?(attempt?65:100):(attempt?280:430)+Math.min(60,Math.max(0,limit-elapsed));
    const points=right?base+bonus:0;
    const note=extended?'Question '+(index+1)+' · '+(right?'Correct. ':'Correct answer: '+item.choices[item.answer]+'. ')+item.why:item.why;
    setState({...state,review:true,picked:i,choices:choices+1,streak:nextStreak,count:count+Number(right),notes:[...notes,note],earned:earned+points});
    setReading(true);
  }
  function next(){
    if(index+1===questions.length){
      const success=extended?count>=Math.ceil(questions.length/2):count>0;
      const questionSummary=extended?count+' of '+questions.length+' questions solved.'+(success?'':' Solve at least half to clear the round.'):undefined;
      done({score,accuracy,notes,success,questionSummary});
      return;
    }
    setReading(false);
    setState({...state,index:index+1,attempt:0,picked:undefined,review:false});
  }

  return <section className="panel play-panel"><span className="badge">{extended?'Question':'Mission'} {index+1} of {questions.length}</span><h2 ref={questionHeading} tabIndex={-1}>{item.prompt}</h2><pre className="code-area"><code><Tokens code={item.code}/></code></pre>
    <div className="choices">{item.choices.map((choice,i)=><button key={choice} ref={node=>{optionButtons.current[i]=node;}} disabled={review||picked===i} className={'btn ghost '+(review&&i===item.answer?'right':picked===i?'wrong':'')} onClick={()=>choose(i)}>{choice}{review&&i===item.answer&&<span className="answer-label"><Check size={15} aria-hidden="true"/> Correct answer</span>}</button>)}</div>
    {hint&&<p className="hint">{item.hint}</p>}
    <p aria-live="polite">{review?<><strong>{picked===item.answer?'Correct. ':'Incorrect. '}</strong>{item.why}</>:picked!==undefined?'That change does not solve the bug. One attempt left.':id==='bug-hunter'?'Two attempts available.':streak>0?'Current answer streak · '+streak:'Select one answer.'}</p>
    {review&&<button className="btn primary" ref={nextButton} onClick={next}>{index+1===questions.length?'Finish mission':'Next question'} <ArrowRight size={16}/></button>}</section>;
}

function Builder({level,hint,setMeter,setScore,done,elapsed}:MissionProps){
  const item=builders[level];const [order,setOrder]=useState(item.order);const [attempt,setAttempt]=useState(0);const [message,setMessage]=useState('');
  function move(from:number,to:number){
    if(from===to||from<0||to<0||from>=order.length||to>=order.length)return;
    const next=[...order];const [value]=next.splice(from,1);next.splice(to,0,value);setOrder(next);
    setMessage('Moved line '+(from+1)+' to position '+(to+1)+'.');
  }
  function verify(){
    const nextAttempt=attempt+1;setAttempt(nextAttempt);
    if(item.valid.includes(order.join(','))){setMeter(100);done({score:Math.max(100,1000-attempt*100-Math.floor(elapsed/10)*5),accuracy:Math.round(100/nextAttempt),notes:[item.why,...(attempt?[attempt+' earlier submission(s) had the lines in a different order.']:[])],success:true});return;}
    const best=Math.max(...item.valid.map(valid=>valid.split(',').filter((value,index)=>Number(value)===order[index]).length));
    setMeter(best/order.length*100);setScore(Math.round(best/order.length*350));setMessage(best+' of '+order.length+' lines are in their correct positions. Try another order.');
  }
  return <section className="panel play-panel"><h2 tabIndex={-1}>{item.goal}</h2><ol className="block-list">{order.map((id,index)=><li key={id} draggable onDragStart={e=>e.dataTransfer.setData('text/plain',String(index))} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const source=e.dataTransfer.getData('text/plain');if(/^\d+$/.test(source))move(Number(source),index);}}><span>{index+1}</span><code><Tokens code={item.lines[id]}/></code><button className="icon-btn" aria-label={'Move line '+(index+1)+' up'} disabled={index===0} onClick={()=>move(index,index-1)}><ArrowUp size={16}/></button><button className="icon-btn" aria-label={'Move line '+(index+1)+' down'} disabled={index===order.length-1} onClick={()=>move(index,index+1)}><ArrowDown size={16}/></button></li>)}</ol><p aria-live="polite">{message}</p>{hint&&<p className="hint">{item.hint}</p>}<button className="btn primary" onClick={verify}>Check order <ArrowRight size={16}/></button></section>;
}
const sequences=[[4,1,3,2],[6,2,5,1,4,3],[8,3,7,1,5,2,6,4]];
function Sorter({level,algorithm,hint,setMeter,setScore,done}:MissionProps){
  const initial=sequences[level];const steps=sortingPlan(initial,algorithm);const [list,setList]=useState(initial);const [index,setIndex]=useState(0);const [errors,setErrors]=useState(0);const [moves,setMoves]=useState(0);const [comparisons,setComparisons]=useState(0);const [message,setMessage]=useState('');
  const current=steps[index];
  function act(move:boolean){
    if(move!==current.move){setErrors(errors+1);setMessage('That operation does not match this step. Check the instruction and try again.');return;}
    if(move){const next=[...list];[next[current.a],next[current.b]]=[next[current.b],next[current.a]];setList(next);setMoves(moves+1);}
    if(!move||algorithm==='Bubble sort'||algorithm==='Insertion sort')setComparisons(comparisons+1);
    const score=Math.round(1000*(index+1)/steps.length*steps.length/(steps.length+errors));
    setMeter((index+1)/steps.length*100);setScore(score);setMessage(move?'Tiles swapped.':'Order kept.');
    if(index+1===steps.length){done({score,accuracy:Math.round(100*steps.length/(steps.length+errors)),notes:[algorithm+' produced ascending order.',sortComplexity[algorithm],errors+' incorrect operations.'],success:true});return;}
    setIndex(index+1);
  }
  return <section className="panel play-panel"><h2 tabIndex={-1}>{algorithm}</h2><p aria-live="polite">{current.note} Highlighted values: {list[current.a]} and {list[current.b]}.</p><p>Step {index+1}/{steps.length} · {comparisons} comparisons · {moves} swaps</p>
    <div className="tiles">{list.map((value,i)=><div key={value} className={'tile '+([current.a,current.b].includes(i)?'lit':'')} style={{'--tile-h':(50+value*9)+'px'} as React.CSSProperties} draggable={[current.a,current.b].includes(i)} onDragStart={e=>e.dataTransfer.setData('text/plain',String(i))} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const source=e.dataTransfer.getData('text/plain');if(/^\d+$/.test(source)&&Number(source)!==i&&[current.a,current.b].includes(i)&&[current.a,current.b].includes(Number(source)))act(true);}}>{value}</div>)}</div>
    <div className="actions"><button className="btn primary" onClick={()=>act(true)}>Swap {list[current.a]} and {list[current.b]}</button><button className="btn ghost" onClick={()=>act(false)}>Keep order</button></div><p aria-live="polite">{message}</p>{hint&&<p className="hint">{current.move?'Swap these two highlighted values.':'This step is a comparison. Keep the current order.'} {sortComplexity[algorithm]}</p>}</section>;
}














