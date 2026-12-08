'use client';
import Link from 'next/link';
import {useEffect,useState,type FormEvent} from 'react';
import {ArrowLeft,ShieldCheck} from 'lucide-react';
import {Brand} from './brand';
import {games} from '../lib/catalog';
import {levels} from '../lib/missions';
import {rules,sectors,type Admin,type Achievement,type Daily,type Placement,type PublishedQuestion} from '../lib/platform-data';
import {platform} from '../lib/platform-client';

const tabs=['Questions','Daily challenges','Placement Zone','Achievements','Leaderboard'] as const;
type Tab=typeof tabs[number];
type Item=PublishedQuestion|Placement|Achievement|Daily;
const localToday=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
export default function AdminPortal(){
  const [data,setData]=useState<Admin>();
  const [tab,setTab]=useState<Tab>('Questions');
  const [editing,setEditing]=useState<Item>();
  const [version,setVersion]=useState(0);
  const [query,setQuery]=useState('');
  const [sectorFilter,setSectorFilter]=useState('');
  const [page,setPage]=useState(0);
  const [message,setMessage]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [loadError,setLoadError]=useState(false);
  async function refresh(){
    setLoadError(false);
    try{setData(await platform<Admin>('view=admin'));}catch(reason){setLoadError(true);setError((reason as Error).message);}
  }
  useEffect(()=>{void refresh();},[]);
  async function send(action:string,fields:Record<string,unknown>,success:string){
    setBusy(true);setError('');setMessage('');
    try{
      const result=await platform<Partial<Admin>>('',{action,...fields});
      if(result.content){setData({signedIn:true,setup:null,...result});}
      else await refresh();
      setMessage(success);
      return true;
    }catch(reason){setError((reason as Error).message);return false;}
    finally{setBusy(false);}
  }
  function select(next:Tab){setTab(next);setPage(0);setEditing(undefined);setVersion(value=>value+1);setError('');setMessage('');}
  function edit(item?:Item){
    setEditing(item);setVersion(value=>value+1);setMessage('');setError('');
    requestAnimationFrame(()=>document.getElementById('admin-editor-title')?.focus());
  }
  async function auth(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    await send(data?.setup?'admin-setup':'admin-login',Object.fromEntries(new FormData(event.currentTarget)),data?.setup?'Admin account created.':'Signed in.');
  }
  async function save(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const inputs=new FormData(event.currentTarget);
    const fields:Record<string,unknown>=Object.fromEntries(inputs);
    if(editing&&'id'in editing)fields.id=editing.id;
    if(tab!=='Daily challenges')fields.enabled=inputs.has('enabled');
    let action='';
    if(tab==='Questions'){
      action='question-save';
      fields.choices=[fields.choice1,fields.choice2,fields.choice3];
      fields.level=Number(fields.level);fields.answer=Number(fields.answer);
    }else if(tab==='Daily challenges')action='daily-save';
    else if(tab==='Placement Zone')action='placement-save';
    else if(tab==='Achievements'){action='achievement-save';fields.threshold=Number(fields.threshold);}
    else action='board-save';
    if(await send(action,fields,fields.enabled===false?'Draft saved.':'Changes published.')){
      setEditing(undefined);
      setVersion(value=>value+1);
    }
  }
  async function remove(item:Item){
    const label='prompt'in item?item.prompt:item.title;
    if(!window.confirm('Delete “'+label+'”?'))return;
    const action='prompt'in item?'question-delete':'date'in item?'daily-delete':'rule'in item?'achievement-delete':'placement-delete';
    if(await send(action,'id'in item?{id:item.id}:{date:item.date},'Item deleted.')){
      if(editing===item||editing&&'id'in editing&&'id'in item&&editing.id===item.id){setEditing(undefined);setVersion(value=>value+1);}
    }
  }
  const value=data?.content;
  const question=editing&&'prompt'in editing?editing:undefined;
  const scheduled=editing&&'date'in editing?editing:undefined;
  const award=editing&&'rule'in editing?editing:undefined;
  const general=editing&&'title'in editing?editing:undefined;
  const rows=tab==='Questions'?value?.questions.filter(q=>(!sectorFilter||q.sector===sectorFilter)&&[q.prompt,q.sector,q.game].join(' ').toLowerCase().includes(query.toLowerCase())):tab==='Daily challenges'?[...(value?.daily??[])].sort((a,b)=>b.date.localeCompare(a.date)):tab==='Placement Zone'?value?.placement:value?.achievements;
  const pageCount=Math.max(1,Math.ceil((rows?.length??0)/20));
  const currentPage=Math.min(page,pageCount-1);
  return <main id="main" tabIndex={-1} className="wrap admin-page">
    <header className="admin-top"><Brand/><Link className="text-link" href="/arena"><ArrowLeft size={16}/> Arena</Link>{data?.signedIn&&<button className="btn ghost" disabled={busy} onClick={()=>void send('admin-logout',{},'Signed out.')}>Sign out</button>}</header>
    <div className="section-head"><div><span className="eyebrow"><ShieldCheck size={14}/> ADMINISTRATION</span><h1>Admin Portal</h1><p>Publish learning content and manage shared rankings.</p></div></div>
    {error&&<p className="platform-message error" role="alert">{error}</p>}
    {message&&<p className="platform-message" role="status">{message}</p>}
    {!data?<section className="panel feature">{loadError?<button className="btn ghost" onClick={()=>void refresh()}>Try again</button>:<p role="status">Loading administration…</p>}</section>:!data.signedIn?<section className="panel feature admin-auth">
      <h2>{data.setup?'Set up the admin account':'Admin sign-in'}</h2>
      <p>{data.setup?'Choose a password of at least 12 characters. Setup is only available until the admin account is created.':'Sign in with the admin password. Community accounts use a separate sign-in.'}</p>
      <form className="platform-form" onSubmit={auth}>
        {data.setup==='key'&&<label>Setup key<input name="key" type="password" required maxLength={256} autoComplete="off"/></label>}
        <label>Admin password<input name="password" type="password" required minLength={data.setup?12:1} maxLength={128} autoComplete={data.setup?'new-password':'current-password'}/></label>
        <button type="submit" className="btn primary" disabled={busy}>{data.setup?'Create admin account':'Sign in as admin'}</button>
      </form>
    </section>:value&&<>
      <nav className="platform-tabs" aria-label="Admin sections">{tabs.map(item=><button className="btn ghost" key={item} aria-pressed={tab===item} onClick={()=>select(item)}>{item}</button>)}</nav>
      <div className="admin-grid">
        <section className="panel feature admin-editor">
          <h2 id="admin-editor-title" tabIndex={-1}>{tab==='Leaderboard'?'Board settings':editing?'Edit '+(tab==='Questions'?'question':'item'):'Add '+(tab==='Questions'?'a question':tab==='Daily challenges'?'a daily challenge':tab==='Placement Zone'?'a practice module':'an achievement')}</h2>
          <form className="platform-form" key={tab+version} onSubmit={save}>
            {tab==='Questions'?<>
              <div className="platform-fields">
                <label>Sector<select name="sector" defaultValue={question?.sector}>{sectors.map(item=><option key={item}>{item}</option>)}</select></label>
                <label>Quiz game<select name="game" defaultValue={question?.game??'output-predictor'}><option value="output-predictor">Output Predictor</option><option value="bug-hunter">Bug Hunter</option></select></label>
                <label>Difficulty<select name="level" defaultValue={question?.level??0}>{levels.map((item,index)=><option key={item} value={index}>{item}</option>)}</select></label>
              </div>
              <label>Question prompt<input name="prompt" required maxLength={240} defaultValue={question?.prompt}/></label>
              <label>Code or context <small>Optional</small><textarea name="code" rows={4} maxLength={2400} defaultValue={question?.code}/></label>
              {[0,1,2].map(index=><label key={index}>Choice {index+1}<input name={'choice'+(index+1)} required maxLength={350} defaultValue={question?.choices[index]}/></label>)}
              <label>Correct choice<select name="answer" defaultValue={question?.answer??0}>{[0,1,2].map(index=><option key={index} value={index}>Choice {index+1}</option>)}</select></label>
              <label>Hint<input name="hint" required maxLength={500} defaultValue={question?.hint}/></label>
              <label>Answer explanation<textarea name="why" required maxLength={900} rows={3} defaultValue={question?.why}/></label>
            </>:<>
              {tab==='Daily challenges'&&<label>Date<input name="date" type="date" readOnly={Boolean(scheduled)} required defaultValue={scheduled?.date??localToday()}/></label>}
              <label>Title<input name="title" required maxLength={80} defaultValue={tab==='Leaderboard'?value.board.title:general?.title}/></label>
              <label>{tab==='Daily challenges'?'Instructions':'Description'}<textarea name="description" required maxLength={450} rows={3} defaultValue={tab==='Leaderboard'?value.board.description:general?.description}/></label>
              {(tab==='Daily challenges'||tab==='Placement Zone')&&<label>Game<select name="game" defaultValue={editing&&'game'in editing?editing.game:undefined}>{games.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
              {tab==='Achievements'&&<div className="platform-fields"><label>Rule<select name="rule" defaultValue={award?.rule}>{rules.map(rule=><option value={rule.id} key={rule.id}>{rule.label}</option>)}</select></label><label>Target<input name="threshold" type="number" min={1} max={1000000} defaultValue={award?.threshold??1} required/></label></div>}
            </>}
            {tab!=='Daily challenges'&&<label className="inline-check"><input type="checkbox" name="enabled" defaultChecked={tab==='Leaderboard'?value.board.enabled:editing&&'enabled'in editing?editing.enabled:true}/> {tab==='Leaderboard'?'Show community rankings':'Publish to players'}</label>}
            <div className="actions"><button className="btn primary" type="submit" disabled={busy}>{busy?'Saving…':'Save changes'}</button>{editing&&<button className="btn ghost" type="button" onClick={()=>edit()}>Cancel edit</button>}</div>
          </form>
        </section>
        <section className="panel feature">
          <h2>{tab==='Leaderboard'?'Published results':tab}</h2>
          {tab==='Questions'&&<><p>Built-in questions stay available. These are the questions you have added.</p><div className="platform-fields"><label>Search questions<input value={query} onChange={event=>{setQuery(event.target.value);setPage(0);}}/></label><label>Filter by sector<select value={sectorFilter} onChange={event=>{setSectorFilter(event.target.value);setPage(0);}}><option value="">All sectors</option>{sectors.map(item=><option key={item}>{item}</option>)}</select></label></div></>}
          {tab==='Leaderboard'?<>
            <p>Publish verified event results for registered handles. Players choose whether their result appears publicly.</p>
            <form className="platform-form" onSubmit={async event=>{event.preventDefault();const form=event.currentTarget;const fields=new FormData(form);if(await send('board-entry',{handle:fields.get('handle'),score:Number(fields.get('score'))},'Result saved.'))form.reset();}}>
              <div className="platform-fields"><label>Player handle<input name="handle" required maxLength={24}/></label><label>Score<input type="number" name="score" required min={0} max={1000000}/></label></div>
              <button className="btn primary" type="submit" disabled={busy}>Save result</button>
            </form>
            {data.entries?.map(entry=><div className="platform-row" key={entry.handle}><div><strong>{entry.name}</strong><small>@{entry.handle} · {entry.score} points</small></div><button className="btn ghost" disabled={busy} onClick={()=>{if(window.confirm('Remove this published result?'))void send('board-delete',{handle:entry.handle},'Result removed.');}}>Remove</button></div>)}
            {!data.entries?.length&&<p>No results have been published.</p>}
          </>:<>
            {!rows?.length&&<p>No matching items.</p>}
            {rows?.slice(currentPage*20,(currentPage+1)*20).map(item=><div className="platform-row" key={'id'in item?item.id:item.date}><div><strong>{'prompt'in item?item.prompt:item.title}</strong><small>{'date'in item?item.date:'prompt'in item?item.sector+' · '+levels[item.level]+' · '+(item.enabled?'Published':'Draft'):item.enabled?'Published':'Draft'}</small></div><div className="actions"><button className="btn ghost" disabled={busy} onClick={()=>edit(item)}>Edit</button><button className="btn ghost" disabled={busy} onClick={()=>void remove(item)}>Delete</button></div></div>)}
            {pageCount>1&&<div className="actions"><button className="btn ghost" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</button><span>Page {currentPage+1} of {pageCount}</span><button className="btn ghost" disabled={currentPage+1>=pageCount} onClick={()=>setPage(currentPage+1)}>Next</button></div>}
          </>}
        </section>
      </div>
    </>}
  </main>;
}


