import {useState} from 'react';import {Navigate} from 'react-router-dom';import {Github,Zap} from 'lucide-react';import {supabase} from '../lib/supabase.js';import {useAuth} from '../lib/auth.jsx';
const F=({k,l,t='text',m,set})=><label className="block text-xs text-slate-400">{l}<input required type={t} className={`inp mt-1 ${m?'font-mono':''}`} onChange={set(k)}/></label>;
export default function Login(){const {user,demo}=useAuth();const [up,setUp]=useState(false),[f,setF]=useState({}),[err,setErr]=useState('');
 if(user)return <Navigate to="/profile" replace/>;const set=k=>e=>setF(p=>({...p,[k]:e.target.value}));
 const submit=async e=>{e.preventDefault();setErr('');if(!supabase)return setErr('Supabase is not configured. Use the demo login or set .env values.');
  if(up){const {data,error}=await supabase.auth.signUp({email:f.email,password:f.password});if(error)return setErr(error.message);
   if(data.user)await supabase.from('student_profiles').upsert({id:data.user.id,email:f.email,full_name:f.name,usn:f.usn,branch:f.branch,semester:f.sem})}
  else{const {error}=await supabase.auth.signInWithPassword({email:f.email,password:f.password});if(error)setErr(error.message)}};
 const oauth=p=>supabase?supabase.auth.signInWithOAuth({provider:p,options:{redirectTo:location.origin+'/profile'}}):setErr('Supabase is not configured.');
 return <div className="min-h-screen grid place-items-center p-4"><form onSubmit={submit} className="card w-full max-w-md space-y-3">
  <div className="flex items-center gap-3"><img src="/favicon.svg" alt="" className="w-12 h-12"/><span className="text-2xl font-bold tracking-wide">ELEVIQ</span></div><h1 className="text-xl font-semibold">{up?'Create your student account':'Sign in to your workspace'}</h1><p className="text-sm text-slate-400">Practice interviews and solve exam papers with AI.</p>
  {up&&<><F set={set} k="name" l="Full name"/><F set={set} k="usn" l="USN / Roll number" m/><div className="grid grid-cols-2 gap-2"><F set={set} k="branch" l="Branch"/><F set={set} k="sem" l="Semester"/></div></>}
  <F set={set} k="email" l="University email" t="email"/><F set={set} k="password" l="Password" t="password"/>
  {err&&<p role="alert" className="text-sm text-red-400">{err}</p>}<button className="btn w-full">{up?'Create account':'Sign in'}</button>
  <div className="grid grid-cols-1 gap-2"><button type="button" className="btn2" onClick={()=>oauth('github')}><Github size={16}/>GitHub</button></div>
  <button type="button" className="btn2 w-full border-ok text-ok" onClick={demo}><Zap size={16}/>1-Click Demo Student Login</button>
  <button type="button" className="text-sm text-indigo-300 underline" onClick={()=>setUp(!up)}>{up?'Have an account? Sign in':'New here? Create an account'}</button></form></div>}
