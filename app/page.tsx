import Link from 'next/link';
import {ArrowRight, ChevronDown, Gamepad2, GraduationCap, MoveUpRight, Play, Target, Trophy, Zap} from 'lucide-react';
import {Brand,Footer} from '../components/brand';
import {GameCard} from '../components/game-card';
import Preview from '../components/preview';
import {games,languages,paths} from '../lib/catalog';
export default function Home(){
  return <><header className="public-header"><div className="wrap public-nav"><Brand/><nav aria-label="Main navigation"><a href="#games">Explore Games</a><a href="#paths">Learning Paths</a><Link href="/arena/leaderboards">Leaderboard</Link><a href="#how">How It Works</a><a href="#pricing">Pricing</a></nav><div className="actions"><Link className="signin" href="/sign-in">Sign In</Link><Link className="btn primary" href="/arena">Start Playing <ArrowRight size={15}/></Link></div></div></header>
  <main id="main" tabIndex={-1}>
    <nav className="mobile-public-nav" aria-label="Explore CodeArena"><div className="wrap"><a href="#games">Games</a><a href="#paths">Paths</a><Link href="/arena/leaderboards">Leaderboard</Link><a href="#how">How to play</a><a href="#pricing">Pricing</a></div></nav>
    <section className="wrap hero"><div className="hero-art" aria-hidden="true"/><div className="hero-copy"><span className="badge hero-badge"><span className="status-dot"/> PLAY. LEARN. LEVEL UP.</span>
    <h1>Your Degree.<br/>Your Game.<br/><em>Your Rules.</em></h1><p>Master coding, conquer algorithms, and build real engineering skills through interactive games.</p><div className="actions"><Link className="btn primary large" href="/arena"><Play size={17} fill="currentColor"/>Start Playing Free</Link><a className="btn ghost large" href="#games">Explore Games <ArrowRight size={16}/></a></div></div>
    <div className="hero-hud" aria-hidden="true"><span><Zap size={15}/> +100 XP</span><code> &gt; build.success</code></div>
    <a className="scroll-hint" href="#games" aria-label="Scroll to featured games"><ChevronDown size={22}/></a></section>
    <div className="language-band"><div className="wrap"><span>Practice in</span>{languages.map(language=><strong key={language}>{language}</strong>)}</div></div>
    <section className="wrap section" id="games"><div className="section-head"><div><h2>Featured games</h2><p>Practice typing, debugging, and sorting.</p></div><Link className="btn ghost" href="/arena/library">View all games <ArrowRight size={15}/></Link></div><div className="game-grid">{games.slice(0,3).map(game=><GameCard key={game.id} game={game}/>)}</div></section>
    <section className="wrap section split" id="how"><div><h2>Try a code challenge</h2><p>Pick a mission, practice a concept, and get feedback you can use on your next attempt. Finish a level to earn XP and record your personal best.</p><div className="step-list"><span><Gamepad2/>Choose a game</span><span><Target/>Learn by doing</span><span><Trophy/>Build your record</span></div></div><Preview/></section>
    <section className="wrap section" id="paths"><div className="section-head"><div><h2>Learning paths</h2><p>Start with the path that fits your coursework or placement goals.</p></div></div><div className="path-grid">{paths.map(path=><Link key={path.year} href={'/arena/paths#year-'+path.year} className="panel path-card"><GraduationCap/><small>Year {path.year}</small><h3>{path.title}</h3><MoveUpRight size={17}/></Link>)}</div></section>
    <section className="wrap section split"><article className="panel feature"><Trophy/><h2>Competition</h2><p>Set personal records and browse published community results. Real-time matches are planned.</p><Link className="text-link" href="/arena/leaderboards">View rankings <ArrowRight size={15}/></Link></article><article className="panel feature"><Target/><h2>Placement Zone</h2><p>Practice code tracing, debugging, and sorting before technical assessments.</p><Link className="text-link" href="/arena/placement">Explore practice <ArrowRight size={15}/></Link></article></section>
    <section className="wrap section" id="pricing"><div className="section-head"><div><h2>Plans</h2></div></div><div className="game-grid">{[{name:'Free',price:'₹0',note:'Five games, local progress, daily practice and solo play.'},{name:'Pro',price:'₹99 / month',note:'Proposed pricing for advanced paths, analytics and placement prep.'},{name:'College',price:'Planned',note:'Institutional reports, custom paths and college competitions.'}].map(plan=><article key={plan.name} className="panel feature"><h3>{plan.name}</h3><p className="plan-price">{plan.price}</p><p>{plan.note}</p>{plan.name==='Free'?<Link className="btn primary" href="/arena">Start playing</Link>:<span className="badge">Planned</span>}</article>)}</div></section>
    <section className="wrap section faq"><h2>Frequently asked questions</h2>{[['Do I need an account?','You can launch all five games as a guest. A demo profile lets you personalize the arena on this device.'],['Where is my progress saved?','Your XP and records are saved in this browser. Clearing site data resets the demo.'],['Can I play with friends?','Phase 1 is solo. Multiplayer requires the live backend planned for a later phase.'],['Is this tied to my university syllabus?','The learning paths give you a suggested order. Your university may teach the same topics in a different semester.']].map(([q,a])=><details key={q}><summary>{q}<ChevronDown size={17}/></summary><p>{a}</p></details>)}</section>
  </main><div className="wrap"><Footer/></div></>;
}





