'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useState,useEffect,useRef,type FormEvent} from 'react';
import {ArrowLeft,ArrowRight,ShieldCheck} from 'lucide-react';
import {Brand} from './brand';
import {saveProfile,useProgress,type Profile} from '../lib/progress';
const fields = [
  [{key:'college',label:'College or university'},{key:'branch',label:'Engineering branch'},{key:'year',label:'Academic year',choices:['1','2','3','4']},{key:'semester',label:'Semester',choices:['1','2','3','4','5','6','7','8']}],
  [{key:'experience',label:'Programming experience',choices:['New to coding','Know the basics','Comfortable writing programs']},{key:'language',label:'Preferred language',choices:['Python','JavaScript','C','C++','Java']},{key:'goals',label:'Learning goals',choices:['Coursework','Placement preparation','Build coding fluency','Practice algorithms']}],
] as const;
export default function Auth({mode}:{mode:'sign-in'|'sign-up'|'recovery'|'onboarding'}){
  const {profile}=useProgress();const router=useRouter();const [step,setStep]=useState(0);const [error,setError]=useState('');const [draft,setDraft]=useState<Partial<Profile>>({});
  const heading=useRef<HTMLHeadingElement>(null);
  const hasChangedStep=useRef(false);
  useEffect(()=>{if(hasChangedStep.current)heading.current?.focus();},[step]);
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    setError('');
    const data=Object.fromEntries(new FormData(e.currentTarget)) as Partial<Profile>;
    if(data.email)data.email=data.email.trim();
    if(mode==='sign-in'){
      if(profile?.email?.toLowerCase()===data.email?.toLowerCase()){router.push('/arena');return;}
      setError('Create a local profile for this email first.');return;
    }
    if(mode==='sign-up' && data.name?.trim() && data.email){saveProfile({name:data.name.trim(),email:data.email.trim()});router.push('/onboarding');return;}
    if(mode==='onboarding' && profile){
      const next={...profile,...draft,...data};
      setDraft(next);
      if(step===0){hasChangedStep.current=true;setStep(1);}
      else {saveProfile(next);router.push('/arena');}
      return;
    }
    setError('Enter a display name to continue.');
  }
  return <main id="main" tabIndex={-1} className="auth-page"><div className="auth-scene"><Brand/><div><span className="eyebrow">CODEARENA</span><p className="auth-tagline" aria-hidden="true">Play. Learn.<br/><em>Level Up.</em></p></div></div><div className="auth-side"><Link className="text-link" href="/"><ArrowLeft size={15}/>Home</Link>
    <section className="auth-box"><div className="badge"><ShieldCheck size={15}/> Local demo</div><h1 ref={heading} tabIndex={-1}>{mode==='sign-in'?'Welcome back.':mode==='sign-up'?'Create your profile.':mode==='recovery'?'Reset your password.':step===0?'Your education.':'Your interests.'}</h1>
    <p>{mode==='onboarding'?'Step '+(step+1)+' of 2. All questions are optional.':'Demo profiles are stored in this browser. Live authentication is planned for Phase 2.'}</p>
    {mode==='recovery'?<><p>Password recovery requires a connected authentication service. You can resume a local profile by email.</p><Link className="btn primary" href="/sign-in">Back to sign in</Link></>:mode==='onboarding'&&!profile?<Link className="btn primary" href="/sign-up">Create a profile first</Link>:<form key={step} onSubmit={submit} onChange={event=>{
      if(error)setError('');
      if(mode==='onboarding')setDraft({...draft,...Object.fromEntries(new FormData(event.currentTarget))});
    }}>
    {mode==='sign-up'&&<label>Display name<input required maxLength={40} name="name" autoComplete="nickname" placeholder="Alex"/></label>}
    {mode!=='onboarding'&&<label>Email address<input required name="email" type="email" maxLength={254} autoComplete="email" placeholder="you@example.com"/></label>}
    {mode==='onboarding'&&fields[step].map(field=><label key={field.key}>{field.label}{'choices'in field?<select name={field.key} defaultValue={draft[field.key]??profile?.[field.key]??''}><option value="">Select an option</option>{field.choices.map(choice=><option key={choice}>{choice}</option>)}</select>:<input name={field.key} defaultValue={draft[field.key]??profile?.[field.key]} maxLength={100}/>}</label>)}
    {error&&<p role="alert" className="error">{error}</p>}
    <button className="btn primary" type="submit">{mode==='sign-in'?'Open local profile':mode==='sign-up'?'Create demo profile':step===0?'Continue':'Enter the arena'}<ArrowRight size={16}/></button>
    </form>}
    {mode==='sign-in'&&<div className="auth-links"><Link href="/sign-up">Create a demo profile</Link><Link href="/forgot-password">Forgot password?</Link></div>}
    {mode==='sign-up'&&<div className="auth-links"><Link href="/sign-in">Already have a local profile?</Link></div>}
    {mode==='onboarding'&&<div className="auth-links">{step===1&&<button className="plain" onClick={()=>setStep(0)}>Back</button>}<Link href="/arena" onClick={()=>{if(profile)saveProfile({...profile,...draft});}}>Skip onboarding</Link></div>}
    <Link className="text-link" href="/arena">Continue as guest <ArrowRight size={15}/></Link>
    </section></div></main>;
}




