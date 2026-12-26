import {useState,useEffect} from 'react';import {Brain,Loader2,Check,X,Search,ArrowLeft} from 'lucide-react';import {useAuth} from '../lib/auth.jsx';import {supabase} from '../lib/supabase.js';import {gemini} from '../lib/gemini.js';
const FB=[
{subject:'Operating Systems',q:'Which condition is NOT required for a deadlock?',options:['Mutual exclusion','Hold and wait','Preemption','Circular wait'],answer:2,explain:'Deadlock needs NO preemption. Being able to preempt resources prevents it.'},
{subject:'DBMS',q:'Which normal form removes transitive dependencies?',options:['1NF','2NF','3NF','None of these'],answer:2,explain:'3NF removes transitive dependencies of non-key attributes on the key.'},
{subject:'Computer Networks',q:'Which protocol maps an IP address to a MAC address?',options:['DNS','ARP','DHCP','ICMP'],answer:1,explain:'ARP resolves IP addresses to MAC addresses on a local network.'},
{subject:'OOP',q:'Which concept lets a subclass give its own version of a parent method?',options:['Encapsulation','Overloading','Overriding','Abstraction'],answer:2,explain:'Method overriding redefines an inherited method in the subclass.'},
{subject:'SQL',q:'Which clause filters groups after GROUP BY?',options:['WHERE','HAVING','ORDER BY','LIMIT'],answer:1,explain:'HAVING filters aggregated groups. WHERE filters rows before grouping.'}];
const SUG=['Operating Systems','DBMS','Computer Networks','Data Structures','Java','Python','System Design','Aptitude'];
const SYS='You write accurate technical-interview and exam MCQs for CS students. Reply with ONLY a JSON array, no markdown. Each item: {"subject":"","q":"","options":["","","",""],"answer":0,"explain":"one or two sentences"} where answer is the index (0-3) of the single correct option.';
const shuf=q=>{const o=q.options.map((t,i)=>[t,i]).sort(()=>Math.random()-.5);return{...q,options:o.map(x=>x[0]),answer:o.findIndex(x=>x[1]===q.answer)}};
const ask=async prompt=>{const t=await gemini({system:SYS,parts:[{text:prompt}]});const a=JSON.parse(t.replace(/```json|```/g,'').trim());
 if(!Array.isArray(a)||a.length<5||a.some(x=>!x.q||x.options?.length!==4||!(x.answer>=0&&x.answer<4)))throw new Error('unexpected format');return a.slice(0,5).map(shuf)};
export default function Quiz(){
 const {user}=useAuth();const lk='quiz_'+user.id,cloud=supabase&&user.id!=='demo';
 const today=new Date().toLocaleDateString('en-CA');
 const [rows,setRows]=useState([]),[cur,setCur]=useState(null),[ans,setAns]=useState({}),[done,setDone]=useState(false),[busy,setBusy]=useState(''),[err,setErr]=useState(''),[search,setSearch]=useState('');
 useEffect(()=>{(async()=>{try{let r=[];if(cloud){const {data}=await supabase.from('daily_quiz').select('*').order('day',{ascending:false});r=data||[]}else r=JSON.parse(localStorage.getItem(lk)||'[]');setRows(r);const t=r.find(x=>x.day===today);if(t){setCur({mode:'daily',qs:t.questions});setAns(t.answers||{});setDone(true)}}catch{}})()},[]);
 const startDaily=async()=>{setBusy('daily');setErr('');
  try{let qs=null;const DAILY=`Date ${today}. Write 5 multiple-choice questions, exactly one each for: Operating Systems, DBMS, Computer Networks, OOP, SQL. Mix easy and medium, the kind asked in campus placement interviews.`;
   if(cloud){const g=async()=>{const {data}=await supabase.from('daily_quiz_set').select('questions').eq('day',today).maybeSingle();return data?.questions||null};
    qs=await g();if(!qs){const mine=await ask(DAILY);await supabase.from('daily_quiz_set').insert({day:today,questions:mine});qs=(await g())||mine}}
   else{const c=localStorage.getItem('qset_'+today);qs=c?JSON.parse(c):await ask(DAILY);localStorage.setItem('qset_'+today,JSON.stringify(qs))}
   setCur({mode:'daily',qs});setAns({});setDone(false)}
  catch(e){setErr("Could not prepare today's questions ("+e.message+"). Try again, or use the offline set.")}setBusy('')};
 const practice=async t=>{t=(t||search).trim().slice(0,60);if(t.length<2){setErr('Type a subject or topic to search.');return}
  setSearch(t);setBusy('practice');setErr('');
  try{const qs=await ask(`Write 5 multiple-choice questions on "${t}" for technical interviews and exams. Mix easy and medium, cover different sub-topics, and set "subject" to "${t}".`);setCur({mode:'practice',topic:t,qs});setAns({});setDone(false)}
  catch(e){setErr('Could not create questions for that topic ('+e.message+'). Try again or a different wording.')}setBusy('')};
 const back=()=>{setErr('');const t=rows.find(r=>r.day===today);if(t){setCur({mode:'daily',qs:t.questions});setAns(t.answers||{});setDone(true)}else{setCur(null);setAns({});setDone(false)}};
 const submit=async()=>{if(cur.mode==='practice'){setDone(true);return}
  const score=cur.qs.filter((x,i)=>ans[i]===x.answer).length;const row={day:today,score,total:cur.qs.length,questions:cur.qs,answers:ans};
  try{if(cloud){const {error}=await supabase.from('daily_quiz').upsert({...row,user_id:user.id},{onConflict:'user_id,day'});if(error)throw error}
   const next=[row,...rows.filter(r=>r.day!==today)];if(!cloud)localStorage.setItem(lk,JSON.stringify(next));setRows(next);setDone(true)}catch(e){setErr(e.message)}};
 const days=new Set(rows.map(r=>r.day));let streak=0;const d=new Date();if(!days.has(d.toLocaleDateString('en-CA')))d.setDate(d.getDate()-1);while(days.has(d.toLocaleDateString('en-CA'))){streak++;d.setDate(d.getDate()-1)}
 const tot=rows.reduce((s,r)=>s+(r.total||0),0),sc=rows.reduce((s,r)=>s+(r.score||0),0);
 const by={};rows.forEach(r=>r.questions?.forEach((q,i)=>{const s=by[q.subject]||(by[q.subject]={c:0,t:0});s.t++;if(r.answers?.[i]===q.answer)s.c++}));
 const todayRow=rows.find(r=>r.day===today);const score=cur?cur.qs.filter((x,i)=>ans[i]===x.answer).length:0;
 return <div className="space-y-5 max-w-3xl"><div><h1 className="text-2xl font-semibold">Core subject quiz</h1><p className="text-sm text-slate-400">A daily set for everyone, or search any subject for 5 practice questions.</p></div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[['Streak',streak+' 🔥'],['Daily quizzes',rows.length],['Average',tot?Math.round(sc/tot*100)+'%':'–'],['Today',todayRow?`${todayRow.score}/${todayRow.total}`:'Open']].map(([l,v])=><div key={l} className="card !p-4"><div className="font-mono text-xl">{v}</div><div className="text-xs text-slate-400">{l}</div></div>)}</div>
 <div className="card space-y-3"><div className="flex gap-2"><div className="relative flex-1"><Search size={15} className="absolute left-3 top-3 text-slate-400"/><input className="inp !pl-9" value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter'&&practice()} placeholder="Search a subject, e.g. Operating Systems, Java, Aptitude"/></div>
  <button className="btn" onClick={()=>practice()} disabled={!!busy}>{busy==='practice'?<Loader2 size={15} className="animate-spin"/>:<Search size={15}/>}Practice</button></div>
  <div className="flex flex-wrap gap-1.5">{SUG.map(s=><button key={s} className="btn2 !py-1 !px-3 text-xs" disabled={!!busy} onClick={()=>practice(s)}>{s}</button>)}</div>
  <p className="text-xs text-slate-400">Practice quizzes are for learning and do not count towards your streak.</p></div>
 {Object.keys(by).length>0&&<div className="card space-y-2"><h2 className="font-semibold text-sm">Daily quiz accuracy by subject</h2>{Object.entries(by).map(([k,v])=>{const p=Math.round(v.c/v.t*100);return <div key={k}><div className="flex justify-between text-xs"><span>{k}</span><span className="font-mono">{p}% ({v.c}/{v.t})</span></div><div className="h-2 rounded-full bg-white/70 overflow-hidden"><div className="h-full bg-primary" style={{width:p+'%'}}/></div></div>})}</div>}
 {err&&<p role="alert" className="text-sm text-red-400">{err}</p>}
 {!cur&&<div className="card space-y-3 text-center"><Brain className="mx-auto" size={28}/><p className="text-sm">Today's quiz is the same 5 questions for every student: OS, DBMS, Networks, OOP and SQL.</p>
  <div className="flex gap-2 justify-center flex-wrap"><button className="btn" onClick={startDaily} disabled={!!busy}>{busy==='daily'&&<Loader2 size={15} className="animate-spin"/>}{busy==='daily'?'Preparing questions…':"Start today's quiz"}</button>{err&&<button className="btn2" onClick={()=>{setCur({mode:'daily',qs:FB.map(shuf)});setAns({});setDone(false);setErr('')}}>Use offline questions</button>}</div></div>}
 {cur&&<div className="space-y-4"><div className="flex items-center gap-2"><h2 className="font-semibold flex-1">{cur.mode==='practice'?`Practice: ${cur.topic}`:"Today's quiz"}</h2>{(cur.mode==='practice'||!todayRow)&&<button className="btn2" onClick={back}><ArrowLeft size={14}/>{cur.mode==='practice'?"Back to today's quiz":'Close'}</button>}</div>
  {cur.qs.map((q,i)=><div key={i} className="card space-y-3"><div className="flex items-center gap-2"><span className="text-xs rounded-full bg-white/70 px-3 py-1">{q.subject}</span><span className="font-mono text-xs text-slate-400">Q{i+1}/{cur.qs.length}</span></div><p className="text-sm font-medium">{q.q}</p>
  <div className="space-y-2">{q.options.map((o,j)=>{const sel=ans[i]===j,right=j===q.answer;return <button key={j} disabled={done} onClick={()=>setAns({...ans,[i]:j})} className={`w-full text-left rounded-2xl border px-4 py-2 text-sm flex gap-3 items-center ${done?(right?'border-ok bg-white/80':sel?'border-red-400 bg-white/80':'border-white bg-white/50'):sel?'border-primary bg-white/90':'border-white bg-white/50 hover:bg-white/80'}`}><span className="font-mono text-slate-400">{'ABCD'[j]}</span><span className="flex-1">{o}</span>{done&&right&&<Check size={15} className="text-ok"/>}{done&&sel&&!right&&<X size={15} className="text-red-400"/>}</button>})}</div>
  {done&&<p className="text-sm rounded-2xl bg-white/60 p-3"><b>{ans[i]===q.answer?'Correct. ':'Not quite. '}</b>{q.explain}</p>}</div>)}
  {!done&&<button className="btn w-full" onClick={submit} disabled={Object.keys(ans).length<cur.qs.length}>Submit quiz ({Object.keys(ans).length}/{cur.qs.length} answered)</button>}
  {done&&<div className="card text-center"><div className="font-mono text-3xl">{score}/{cur.qs.length}</div><p className="text-sm text-slate-400">{cur.mode==='practice'?'Search another subject above for more practice.':'Come back tomorrow for a new set.'}</p></div>}</div>}
 <p className="text-xs text-slate-400">Questions are written by AI and can contain mistakes. Check anything surprising in your textbook.</p></div>}
