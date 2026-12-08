import Link from 'next/link';
import { CodeXml } from 'lucide-react';
export function Brand(){return <Link className="brand" href="/"><span className="brand-icon"><CodeXml size={21}/></span>Code<span>Arena</span></Link>}
export function Footer(){return <footer className="site-footer"><Brand/><small>CodeArena — A product by ZAVELO Technologies.</small><Link href="/arena/library">Game Library</Link></footer>}
