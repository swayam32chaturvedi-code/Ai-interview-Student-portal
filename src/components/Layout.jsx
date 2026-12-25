import {Avatar} from '../lib/files.jsx';
import {NavLink,Outlet} from 'react-router-dom';import {UserRound,GraduationCap,Mic,LogOut,ListChecks,FolderOpen,Sparkles,Flame,Brain} from 'lucide-react';import {useAuth} from '../lib/auth.jsx';
const L=[['/profile','Profile',UserRound],['/exam-assistant','Exam assistant',GraduationCap],['/mock-interview','Mock interview',Mic],['/todo','To-do',ListChecks],['/notes','Notes',FolderOpen],['/summary','Notes summary',Sparkles],['/daily','Daily challenge',Flame],['/quiz','Core quiz',Brain]];
export default function Layout(){const {profile,signOut}=useAuth();return <div className="min-h-screen md:flex">
 <aside className="md:w-60 border-b md:border-b-0 md:border-r border-line bg-surface p-4 flex md:flex-col gap-2 overflow-x-auto"><div className="flex items-center gap-2 font-semibold mb-0 md:mb-6 whitespace-nowrap tracking-wide"><img src="favicon.svg" alt="" className="w-8 h-8"/>ELEVIQ</div>
 {L.map(([to,l,I])=><NavLink key={to} to={to} className={({isActive})=>`flex items-center gap-2 rounded-md px-3 py-2 text-sm whitespace-nowrap ${isActive?'bg-primary/15 text-indigo-300':'hover:bg-line'}`}><I size={16}/>{l}</NavLink>)}
 <div className="md:mt-auto text-xs text-slate-400 hidden md:block"><div>{profile?.full_name}</div><div className="font-mono">{profile?.usn}</div></div>
 <button onClick={signOut} className="btn2 md:mt-2 whitespace-nowrap"><LogOut size={14}/>Sign out</button></aside>
 <main className="flex-1 p-4 md:p-8 max-w-5xl"><Outlet/></main><NavLink to="/profile" aria-label="Your profile" className="fixed top-24 md:top-4 right-4 z-30"><Avatar size={44}/></NavLink></div>}
