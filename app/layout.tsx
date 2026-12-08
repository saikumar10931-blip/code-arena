import type { Metadata } from 'next';
import '@fontsource-variable/geist';
import '@fontsource-variable/space-grotesk';
import '@fontsource-variable/jetbrains-mono';
import './theme.css';
export const metadata: Metadata = {
  title: {default:'CodeArena — Play. Learn. Level Up.',template:'%s | CodeArena'},
  description:'Master coding, conquer algorithms, and build real engineering skills through interactive games.',
  openGraph:{title:'CodeArena — Play. Learn. Level Up.',description:'Five playable programming games for engineering students.',type:'website'},
};
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body><a className="skip" href="#main">Skip to content</a>{children}</body></html>;
}


