'use client';
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight, Bell, ChartNoAxesColumnIncreasing, ChevronLeft, Flame, Gamepad2, GraduationCap, LayoutGrid, Menu, Search, Settings, Shield, SlidersHorizontal, Swords, Target, Trophy, UserRound, Users, Zap} from 'lucide-react';
import {Brand,Footer} from './brand';
import {CommunityBoard,FriendsPanel} from './community';
import {usePublished} from '../lib/platform-client';
import {GameCard} from './game-card';
import {games,languages,paths,type Game} from '../lib/catalog';
import {dayKey,longestStreak,offsetDay,rank,streak,useLocalDate,useProgress} from '../lib/progress';
import {readPractice,type PracticeCheckpoint} from '../lib/practice-checkpoint';
const nav=[
  ['', 'Overview',LayoutGrid],['library','Game Library',Gamepad2],['paths','Learning Paths',GraduationCap],['daily','Daily Challenges',Target],['multiplayer','Multiplayer Arena',Swords],['leaderboards','Leaderboards',ChartNoAxesColumnIncreasing],['placement','Placement Zone',Shield],['achievements','Achievements',Trophy],['friends','Friends',Users],['profile','Profile',UserRound],['settings','Settings',Settings],
] as const;

const href=(id:string)=>'/arena'+(id?'/'+id:'');
const recordsPercent=(levels:number[]|undefined)=>Math.round((levels?.length??0)/3*100);
export default function Arena({section,initialQuery}:{section:string;initialQuery:string}){
  const progress=useProgress();const {profile,xp,records,activity}=progress;
  const published=usePublished();
  const [collapsed,setCollapsed]=useState(false);const [menu,setMenu]=useState(false);const [notices,setNotices]=useState(false);const [alternate,setAlternate]=useState(0);
  const menuButton=useRef<HTMLButtonElement>(null);
  const noticeButton=useRef<HTMLButtonElement>(null);
  const drawer=useRef<HTMLElement>(null);
  const notification=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(!menu&&!notices)return;
    function dismiss(event:KeyboardEvent){
      if(event.key!=='Escape')return;
      if(notices){setNotices(false);noticeButton.current?.focus();}
      else{setMenu(false);menuButton.current?.focus();}
    }
    function outside(event:PointerEvent){
      if(notices&&event.target instanceof Node&&!notification.current?.contains(event.target)&&!noticeButton.current?.contains(event.target))setNotices(false);
    }
    document.addEventListener('keydown',dismiss);
    document.addEventListener('pointerdown',outside);
    return ()=>{document.removeEventListener('keydown',dismiss);document.removeEventListener('pointerdown',outside);};
  },[menu,notices]);
  const localDate=useLocalDate();
  const schedule=published.daily.find(item=>item.date===localDate?.toISOString().slice(0,10));
  const daily=games.find(game=>game.id===schedule?.game)??games[localDate?Math.floor(localDate.getTime()/86400000)%games.length:0];
  const dailyDone=Boolean(localDate)&&activity.some(item=>item.id===daily.id&&item.day===dayKey());
  const last=games.find(game=>game.id===activity.at(-1)?.id);
  const [resume,setResume]=useState<{id:string;checkpoint:PracticeCheckpoint}>();
  useEffect(()=>{
    function refresh(){
      const rounds=(['bug-hunter','output-predictor'] as const).flatMap(id=>{
        const checkpoint=readPractice(id);
        return checkpoint?[{id,checkpoint}]:[];
      });
      setResume(rounds.sort((a,b)=>(b.checkpoint.updatedAt??0)-(a.checkpoint.updatedAt??0))[0]);
    }
    refresh();
    window.addEventListener('storage',refresh);
    window.addEventListener('focus',refresh);
    return ()=>{window.removeEventListener('storage',refresh);window.removeEventListener('focus',refresh);};
  },[section]);
  const savedGame=games.find(game=>game.id===resume?.id);
  const recommended=[...games].sort((a,b)=>Number((b.languages as readonly string[]).includes(profile?.language??'never'))-Number((a.languages as readonly string[]).includes(profile?.language??'never')) || Math.abs(a.semester-Number(profile?.semester||1))-Math.abs(b.semester-Number(profile?.semester||1)));
  const card=(game:Game)=><GameCard key={game.id} game={game} heading={section?'h2':'h3'} progress={recordsPercent(records[game.id]?.levels)}/>;
  const title=nav.find(row=>row[0]===section)?.[1];
  const selected=games[alternate];
  const pathYear=Number(profile?.year)||Math.ceil(Number(profile?.semester||1)/2);
  const metrics={xp,games:Object.keys(records).length,score:Math.max(0,...Object.values(records).map(record=>record.score)),streak:longestStreak(progress)};
  const badges=published.achievements.map(achievement=>({...achievement,earned:metrics[achievement.rule]>=achievement.threshold}));
  return <div className={'shell '+(collapsed?'collapsed':'')}>
    {menu&&<div className="drawer-backdrop" aria-hidden="true" onClick={()=>{setMenu(false);menuButton.current?.focus();}}/>}
    <aside id="arena-sidebar" ref={drawer} onBlur={event=>{if(menu&&event.relatedTarget&&!event.currentTarget.contains(event.relatedTarget))setMenu(false);}} className={'sidebar '+(menu?'menu-open':'')}><div className="side-top"><Brand/><button className="icon-btn sidebar-toggle" aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={()=>setCollapsed(!collapsed)}><ChevronLeft size={17}/></button></div><nav aria-label="Arena navigation">{nav.map(([id,label,Icon])=><Link href={href(id)} key={label} title={label} className={section===id?'active':''} aria-label={label} aria-current={section===id?'page':undefined} onClick={()=>{if(menu){setMenu(false);requestAnimationFrame(()=>document.getElementById('main')?.focus());}}}><Icon size={18}/><span>{label}</span></Link>)}</nav><div className="side-bottom"><span className="status-dot"/> <span>Local demo</span></div></aside>
    <div className="arena-main"><header className="arena-top"><button ref={menuButton} className="icon-btn mobile-menu" aria-label="Toggle arena navigation" aria-controls="arena-sidebar" aria-expanded={menu} onClick={()=>{setMenu(!menu);if(!menu)requestAnimationFrame(()=>(drawer.current?.querySelector<HTMLElement>('nav a[aria-current]')??drawer.current?.querySelector<HTMLElement>('nav a'))?.focus());}}> <Menu size={22}/></button><form className="global-search" action="/arena/library" role="search"><button className="icon-btn search-submit" type="submit" aria-label="Submit game search"><Search size={17}/></button><input type="search" name="q" aria-label="Search games" placeholder="Search…"/></form><div className="top-stats"><span><Zap size={17}/>{xp} XP</span><span className="top-level">Level {Math.floor(xp/250)+1}</span><span aria-label={streak(progress)+' day streak'}><Flame size={17} aria-hidden="true"/>{streak(progress)}<span className="streak-label"> day streak</span></span><button ref={noticeButton} className="icon-btn" aria-label="Notifications" aria-controls="arena-notifications" aria-expanded={notices} onClick={()=>{setMenu(false);setNotices(!notices);if(!notices)requestAnimationFrame(()=>notification.current?.querySelector('a')?.focus());}}><Bell size={18}/></button><Link className="avatar" href="/arena/profile" aria-label="Profile">{profile?.name.slice(0,1).toUpperCase()??'G'}</Link></div>{notices&&<div ref={notification} id="arena-notifications" className="notification panel"><h3>Notifications</h3><p>{dailyDone?'Daily challenge completed.':'Your daily challenge is ready.'}</p><Link href="/arena/daily" onClick={()=>setNotices(false)}>View daily challenge</Link></div>}</header>
    <main id="main" tabIndex={-1} className="arena-content">
    {section===''?<><div className="section-head"><div><h1>Welcome{profile?', '+profile.name:' to the arena'}.</h1><p>{profile?.goals?'Focus for this session: '+profile.goals+'.':'Build your skills one mission at a time.'}</p></div><Link className="btn ghost" href="/arena/library">Game Library <ArrowRight size={15}/></Link></div>
      <div className={'featured '+selected.tone} style={{backgroundImage:'linear-gradient(90deg,#100e1c 2%,#100e1cef 29%,#100e1c25 100%),url(/art/'+selected.id+'.webp)'}}><div key={selected.id}><span className="eyebrow">FEATURED GAME</span><h2>{selected.title}</h2><p>{selected.description}</p><p className="info-line">{selected.difficulty} · {selected.time} min · <strong>+{selected.xp} XP</strong></p><Link className="btn primary" href={'/play/'+selected.id}>Play Now <ArrowRight size={16}/></Link></div><div className="carousel" aria-label="Featured games">{games.map((game,i)=><button key={game.id} aria-label={'Feature '+game.title} aria-pressed={alternate===i} onClick={()=>setAlternate(i)}/>)}</div></div>
      <div className="dashboard-panels"><article className="panel feature"><Target/><h3>Daily mission</h3><p>{dailyDone?'Completed · ':''}{schedule?.title??daily.title}</p><Link className="text-link" href="/arena/daily">View challenge <ArrowRight size={14}/></Link></article><article className="panel feature"><Gamepad2/><h3>{savedGame?'Continue playing':'Recent practice'}</h3><p>{savedGame?savedGame.title+' · Question '+((resume?.checkpoint.quiz.index??0)+1):last?.title??'Your latest game will appear here.'}</p><Link className="text-link" href={savedGame?'/play/'+savedGame.id:last?'/play/'+last.id:'/arena/library'}>{savedGame?'Open saved round':last?'Play again':'Browse games'} <ArrowRight size={14}/></Link></article><article className="panel feature"><GraduationCap/><h3>Current learning path</h3><p>{paths.find(path=>path.year===pathYear)?.title??paths[0].title}</p><Link className="text-link" href="/arena/paths">View path <ArrowRight size={14}/></Link></article></div>
      <h2>Recommended games</h2><div className="game-grid">{recommended.slice(0,3).map(card)}</div><div className="dashboard-panels"><Activity activity={activity}/><article className="panel feature"><h3>Skill progression</h3>{['Programming','Algorithms'].map(subject=>{const matching=games.filter(game=>game.subject===subject);return <label key={subject}>{subject}<progress value={matching.reduce((sum,game)=>sum+(records[game.id]?.levels.length??0),0)} max={matching.length*3}/></label>})}</article><article className="panel feature"><h3>Achievements & records</h3><p>{badges.filter(b=>b.earned).length} badges earned</p><Link className="text-link" href="/arena/leaderboards">Personal records <ArrowRight size={14}/></Link></article></div>
    </>:<><div className="section-head"><div><h1>{title}</h1></div></div>
    {section==='library'&&<Library card={card} initialQuery={initialQuery}/>}
    {section==='paths'&&<div className="dashboard-panels">{paths.map(path=>{const completed=path.missions.filter(id=>records[id]?.levels.length===3).length;return <article id={'year-'+path.year} className="panel feature path-detail" key={path.year}><span className="badge">Year {path.year}</span><h2>{path.title}</h2><p>Prerequisites · {path.prerequisites}</p>{path.missions.length?<><progress max={path.missions.length} value={completed} aria-label="Path mastery"/><p>{Math.round(100*completed/path.missions.length)}% mastery · {completed}/{path.missions.length} games mastered</p>{path.missions.map(id=><Link key={id} className="text-link" href={'/play/'+id}>{games.find(game=>game.id===id)?.title} <ArrowRight size={14}/></Link>)}</>:<p>Systems missions are planned for Phase 3.</p>}</article>})}</div>}
    {section==='daily'&&<>{schedule&&<article className="panel feature daily-published"><h2>{schedule.title}</h2><p>{schedule.description}</p></article>}<p className="description">{dailyDone?'You completed today’s challenge. Play again to improve your record.':'Complete any level in today’s game to finish the daily challenge.'}</p><div className="game-grid">{card(daily)}</div></>}
    {section==='placement'&&<><p className="description">Practice with modules selected for technical assessments.</p>{published.placement.length?<div className="game-grid">{published.placement.map(module=>{const game=games.find(item=>item.id===module.game);return game&&<div className="placement-module" key={module.id}><article className="panel feature"><h2>{module.title}</h2><p>{module.description}</p></article>{card(game)}</div>;})}</div>:<article className="panel feature"><p>No placement modules are published yet.</p></article>}</>}
    {section==='leaderboards'&&<div className="platform-stack"><CommunityBoard/><article className="panel feature"><h2>Personal bests</h2><p>These solo records stay in your browser.</p>{games.map(game=><div className="record-row" key={game.id}><Link href={'/play/'+game.id}>{game.title}</Link><strong>{records[game.id]?.score??'—'}</strong></div>)}</article></div>}
    {section==='achievements'&&<div className="dashboard-panels">{badges.map(b=><article className="panel feature" key={b.id}><Trophy/><span className="badge">{b.earned?'Earned':'Locked'}</span><h2>{b.title}</h2><p>{b.description}</p></article>)}</div>}
    {section==='profile'&&<><article className="panel feature"><span className="avatar">{profile?.name[0]??'G'}</span><h2>{profile?.name??'Guest player'}</h2><p>{rank(xp)} · Level {Math.floor(xp/250)+1} · {xp} XP · {Object.values(records).filter(record=>record.levels.length===3).length} games mastered</p>{profile?.college&&<p>{profile.college}</p>}<Link className="btn ghost" href={profile?'/onboarding':'/sign-up'}>{profile?'Edit preferences':'Create demo profile'}</Link></article><Activity activity={activity}/></>}
    {section==='settings'&&<article className="panel feature"><h2>Local profile</h2><p>Profile details and game progress are saved in this browser.</p><div className="actions"><Link className="btn ghost" href={profile?'/onboarding':'/sign-up'}>{profile?'Edit preferences':'Create demo profile'}</Link><Link className="btn ghost" href="/admin">Admin Portal</Link></div></article>}
    {section==='friends'&&<FriendsPanel/>}
    {section==='multiplayer'&&<article className="panel feature"><Swords/><h2>The online arena is planned.</h2><p>Real-time matches are planned. Add friends now or practice any of the five games solo.</p><div className="actions"><Link className="btn primary" href="/arena/library">Play solo <ArrowRight size={15}/></Link><Link className="btn ghost" href="/arena/friends">Find friends</Link></div></article>}
    </>}</main><Footer/></div></div>;
}
function Activity({activity}: {activity:{id:string;day:string;xp:number}[]}){
  const localDate=useLocalDate();
  const weekday=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const days=Array.from({length:7},(_,i)=>({
    name:localDate?weekday[(localDate.getUTCDay()+i+1)%7]:'',
    count:localDate?activity.filter(item=>item.day===offsetDay(i-6)).length:0,
  }));
  const peak=Math.max(1,...days.map(day=>day.count));
  return <article className="panel feature"><h3>Weekly activity</h3><div className="chart">{days.map((day,index)=><div key={index}><span title={day.count+' games'} role="img" aria-label={day.name+': '+day.count+' completed games'} style={{height:Math.max(3,day.count/peak*60)}}/><small>{day.name}</small></div>)}</div></article>;
}
function Library({card,initialQuery}:{card:(game:Game)=>React.ReactNode;initialQuery:string}){
  const [query,setQuery]=useState(initialQuery);
  const [filters,setFilters]=useState<Record<string,string>>({});
  const [filtersOpen,setFiltersOpen]=useState(false);
  const options={Subject:['Programming','Algorithms'],Language:[...languages],Semester:['1','2','3'],Difficulty:['Beginner','Intermediate'],Duration:['Up to 3 min','4 min or more'],Type:['Typing','Debugging','Puzzle','Quiz'],Sort:['Title','Shortest','Highest XP']};
  const list=games.filter(game=>
    [game.title,game.subject,game.description,...game.skills,...game.languages].join(' ').toLowerCase().includes(query.trim().toLowerCase())&&
    (!filters.Subject||game.subject===filters.Subject)&&(!filters.Language||(game.languages as readonly string[]).includes(filters.Language))&&
    (!filters.Semester||game.semester===Number(filters.Semester))&&(!filters.Difficulty||game.difficulty===filters.Difficulty)&&
    (!filters.Duration||(filters.Duration==='Up to 3 min'?game.time<=3:game.time>=4))&&(!filters.Type||game.type===filters.Type)
  ).sort((a,b)=>filters.Sort==='Title'?a.title.localeCompare(b.title):filters.Sort==='Shortest'?a.time-b.time:filters.Sort==='Highest XP'?b.xp-a.xp:0);
  const count=Object.entries(filters).filter(([key,value])=>key!=='Sort'&&value).length;
  function filter(key:string,values:string[]){
    return <label key={key}>{key}<select aria-label={key} value={filters[key]??''} onChange={e=>setFilters({...filters,[key]:e.target.value})}>
      <option value="">{key==='Sort'?'Featured':'All'}</option>
      {values.map(value=><option key={value}>{value}</option>)}
    </select></label>;
  }
  return <><div className="filter-bar panel">
    <label className="library-search">Search games<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Title, concept, language…"/></label>
    <button className="btn ghost library-filter-toggle" type="button" aria-controls="library-filters" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(!filtersOpen)}>
      <SlidersHorizontal size={15}/> Filters{count>0?' ('+count+')':''}
    </button>
    <div className={'library-filters '+(filtersOpen?'is-open':'')} id="library-filters">
      {Object.entries(options).filter(([key])=>key!=='Sort').map(([key,values])=>filter(key,values))}
    </div>
    <div className="library-sort">{filter('Sort',options.Sort)}</div>
  </div><p className="result-count"><span role="status">{list.length} {list.length===1?'game':'games'}</span> <button className="plain" onClick={()=>{setFilters({});setQuery('');window.history.replaceState(null,'','/arena/library');}}>Clear filters</button></p>{list.length?<div className="game-grid">{list.map(card)}</div>:<p className="panel feature">No games match these filters. Try a different search.</p>}</>;
}













