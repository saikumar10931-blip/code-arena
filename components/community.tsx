'use client';
import {useCallback,useEffect,useRef,useState,type FormEvent} from 'react';
import {RefreshCw,UserRoundPlus,Users} from 'lucide-react';
import {platform} from '../lib/platform-client';
import type {Board,Community,Entry,Friend} from '../lib/platform-data';

export function FriendsPanel(){
  const [data,setData]=useState<Community>();
  const [register,setRegister]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [failed,setFailed]=useState(false);
  const requestVersion=useRef(0);
  const mutating=useRef(false);
  const refresh=useCallback(async()=>{
    if(mutating.current)return;
    const version=++requestVersion.current;
    try{
      const result=await platform<Community>('view=community');
      if(version===requestVersion.current){setData(result);setFailed(false);}
    }catch{if(version===requestVersion.current)setFailed(true);}
  },[]);
  useEffect(()=>{
    void refresh();
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void refresh();},15000);
    window.addEventListener('focus',refresh);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);};
  },[refresh]);
  async function send(action:string,fields:Record<string,unknown>,success:string){
    if(mutating.current)return false;
    mutating.current=true;
    requestVersion.current++;
    setBusy(true);setError('');setMessage('');
    try{
      const result=await platform<Community|{ok:true}>('',{action,...fields});
      setData('identity'in result?result:await platform<Community>('view=community'));
      setFailed(false);
      setMessage(success);
      return true;
    }catch(reason){setError((reason as Error).message);return false;}
    finally{mutating.current=false;setBusy(false);}
  }
  async function setRanked(ranked:boolean){
    if(!data?.identity)return;
    const previous=data;
    setData({...data,identity:{...data.identity,ranked}});
    if(!await send('player-privacy',{ranked},'Ranking visibility updated.'))setData(previous);
  }
  function auth(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    void send(register?'player-register':'player-login',Object.fromEntries(new FormData(event.currentTarget)),register?'Community account created.':'Signed in.');
  }
  const groups=[
    {key:'incoming',title:'Incoming requests',empty:'No requests waiting for you.'},
    {key:'outgoing',title:'Sent requests',empty:'No pending requests.'},
    {key:'accepted',title:'Your friends',empty:'Accepted friends will appear here.'},
  ] as const;
  function actions(friend:Friend){
    if(friend.direction==='incoming')return <><button className="btn primary" disabled={busy} onClick={()=>void send('friend-accept',{id:friend.id},'Friend request accepted.')}>Accept</button><button className="btn ghost" disabled={busy} onClick={()=>void send('friend-decline',{id:friend.id},'Request declined.')}>Decline</button></>;
    if(friend.direction==='outgoing')return <button className="btn ghost" disabled={busy} onClick={()=>void send('friend-cancel',{id:friend.id},'Request cancelled.')}>Cancel request</button>;
    return <button className="btn ghost" disabled={busy} onClick={()=>{if(window.confirm('Remove @'+friend.handle+' from your friends?'))void send('friend-remove',{id:friend.id},'Friend removed.');}}>Remove friend</button>;
  }
  return <div className="platform-stack">
    {error&&<p className="platform-message error" role="alert">{error}</p>}
    {message&&<p className="platform-message" role="status">{message}</p>}
    {failed&&<p className="platform-message error" role="alert">Community connection unavailable. <button className="plain" onClick={()=>void refresh()}>Retry</button></p>}
    {!data&&!failed&&<p role="status">Loading friends…</p>}
    {data&&!data.identity&&<section className="panel feature community-auth">
      <Users aria-hidden="true"/><h2>{register?'Create a community account':'Sign in to the community'}</h2>
      <p>Use a handle to connect with classmates. Your solo progress stays in this browser.</p>
      <form key={String(register)} className="platform-form" onSubmit={auth}>
        {register&&<label>Display name<input name="name" required maxLength={40} autoComplete="nickname"/></label>}
        <label>Handle<input name="handle" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" autoCapitalize="none" autoComplete="username"/>{register&&<small>3–24 letters, numbers, or underscores.</small>}</label>
        <label>Password<input type="password" name="password" required minLength={register?8:1} maxLength={128} autoComplete={register?'new-password':'current-password'}/></label>
        <button className="btn primary" type="submit" disabled={busy}>{register?'Create community account':'Sign in to community'}</button>
      </form>
      <button className="plain" disabled={busy} onClick={()=>{setRegister(!register);setError('');setMessage('');}}>{register?'Already have an account? Sign in':'Create a community account'}</button>
    </section>}
    {data?.identity&&<>
      <section className="panel feature">
        <div className="community-heading"><div><h2>{data.identity.name}</h2><p>Share your handle <strong>@{data.identity.handle}</strong> with classmates.</p></div><div className="actions"><button className="btn ghost" onClick={()=>void refresh()}><RefreshCw size={15}/> Refresh</button><button className="btn ghost" disabled={busy} onClick={()=>void send('player-logout',{},'Signed out of the community.')}>Sign out</button></div></div>
        <form className="platform-form" onSubmit={async event=>{event.preventDefault();const form=event.currentTarget;if(await send('friend-request',{handle:new FormData(form).get('handle')},'Friend request sent.'))form.reset();}}>
          <div className="community-request"><label>Friend’s handle<input name="handle" required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" autoCapitalize="none" placeholder="classmate_handle"/></label><button className="btn primary" type="submit" disabled={busy}><UserRoundPlus size={16}/> Send request</button></div>
        </form>
        <label className="inline-check"><input type="checkbox" checked={data.identity.ranked} disabled={busy} onChange={event=>void setRanked(event.target.checked)}/> Show my verified results on community leaderboards</label>
      </section>
      <div className="community-groups">{groups.map(group=>{
        const items=data.friends.filter(friend=>friend.direction===group.key);
        return <section key={group.key} className="panel feature"><h2>{group.title} <small>{items.length}</small></h2>{items.length?items.map(friend=><div className="platform-row" key={friend.id}><div><strong>{friend.name}</strong><small>@{friend.handle}</small></div><div className="actions">{actions(friend)}</div></div>):<p>{group.empty}</p>}</section>;
      })}</div>
    </>}
  </div>;
}

type BoardData={board:Board;entries:Entry[];signedIn:boolean};
export function CommunityBoard(){
  const [group,setGroup]=useState<'all'|'friends'>('all');
  const [state,setState]=useState<{group:string;data?:BoardData;error?:boolean}>();
  const [retry,setRetry]=useState(0);
  const current=state?.group===group?state:undefined;
  useEffect(()=>{
    let active=true;
    function refresh(){
      void platform<BoardData>('view=board&group='+group).then(data=>{if(active)setState({group,data});}).catch(()=>{if(active)setState({group,error:true});});
    }
    refresh();
    window.addEventListener('focus',refresh);
    return ()=>{active=false;window.removeEventListener('focus',refresh);};
  },[group,retry]);
  const data=current?.data;
  return <section className="panel feature community-board">
    <h2>{data?.board.title??'Community rankings'}</h2>
    {data&&<p>{data.board.description}</p>}
    <div className="actions" aria-label="Ranking groups">
      <button className="btn ghost" aria-pressed={group==='all'} onClick={()=>setGroup('all')}>Everyone</button>
      <button className="btn ghost" aria-pressed={group==='friends'} onClick={()=>setGroup('friends')}>Friends</button>
      <button className="btn ghost" onClick={()=>setRetry(value=>value+1)}><RefreshCw size={15}/> Refresh rankings</button>
    </div>
    {current?.error?<p role="alert">Rankings could not load. Try refreshing.</p>:!data?<p role="status">Loading rankings…</p>:!data.board.enabled?<p>Community rankings are currently paused.</p>:group==='friends'&&!data.signedIn?<p>Sign in on the Friends tab to view friend rankings.</p>:!data.entries.length?<p>No public results have been published for this group.</p>:<ol className="ranking-list">{data.entries.map((item,index)=><li className="platform-row" key={item.handle}><span className="badge">#{index+1}</span><div><strong>{item.name}</strong><small>@{item.handle}</small></div><span className="ranking-score">{item.score.toLocaleString()} points</span></li>)}</ol>}
  </section>;
}


