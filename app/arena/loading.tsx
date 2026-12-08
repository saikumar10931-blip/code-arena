import {Brand} from '../../components/brand';

export default function ArenaLoading(){
  return <div className="shell arena-loading">
    <aside className="sidebar" aria-hidden="true"><div className="loading-nav-mark"/>{Array.from({length:7},(_,index)=><div key={index} className="loading-side-row skeleton"/>)}</aside>
    <main id="main" tabIndex={-1} className="arena-main" aria-busy="true">
      <header className="arena-top"><Brand/></header>
      <div className="arena-content">
        <p className="loading-label" role="status"><span className="status-dot"/> Loading the arena…</p>
        <div className="loading-arena-grid" aria-hidden="true">{Array.from({length:3},(_,index)=><div key={index} className="skeleton"/>)}</div>
      </div>
    </main>
  </div>;
}
