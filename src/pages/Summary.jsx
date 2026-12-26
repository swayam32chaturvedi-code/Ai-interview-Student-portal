import {useState,useEffect} from 'react';import {Sparkles,Upload,Save,Trash2,Download,Loader2,X} from 'lucide-react';import {useAuth} from '../lib/auth.jsx';import {gemini,fileToPart} from '../lib/gemini.js';import Md from '../components/Md.jsx';
const uid=()=>Math.random().toString(36).slice(2,9);
const STYLES={short:['Short summary','Summarise in 5-8 bullet points.'],detailed:['Detailed notes','Write structured study notes with headings, definitions, key points and examples.'],exam:['Exam revision','Write exam-revision notes: key definitions, formulas, important points, a short list of likely exam questions with one-line answers, and a 5-point last-minute checklist.']};
const BASE='You are a study assistant. Summarise the student\'s notes faithfully; do not invent facts that are not supported by the notes. If the image or PDF is unclear, say which part is unreadable. Use Markdown, and LaTeX ($..$) for formulas. ';
export default function Summary(){
 const {user}=useAuth();const key='summaries_'+user.id;
 const [saved,setSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return[]}});
 const [file,setFile]=useState(null),[txt,setTxt]=useState(''),[st,setSt]=useState('exam'),[busy,setBusy]=useState(false),[err,setErr]=useState(''),[cur,setCur]=useState(null),[open,setOpen]=useState(null);
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(saved))}catch{}},[saved]);
 const run=async()=>{if(!file&&!txt.trim()){setErr('Upload a PDF or photo, or paste some notes first.');return}
  setErr('');setBusy(true);setCur(null);
  try{const parts=[];if(file)parts.push(await fileToPart(file));parts.push({text:(txt.trim()?'Student notes:\n'+txt+'\n\n':'')+'Summarise these notes.'});
   const out=await gemini({system:BASE+STYLES[st][1],parts});
   setCur({id:uid(),title:file?file.name.replace(/\.[^.]+$/,''):(txt.trim().split('\n')[0].slice(0,40)||'My notes'),style:STYLES[st][0],summary:out,mine:'',date:Date.now()})}
  catch(e){setErr(e.message)}setBusy(false)};
 const save=()=>{setSaved(s=>[cur,...s]);setOpen(cur.id);setCur(null)};
 const upd=(id,p)=>setSaved(s=>s.map(x=>x.id===id?{...x,...p}:x));
 const del=x=>{if(confirm(`Delete "${x.title}"?`)){setSaved(s=>s.filter(y=>y.id!==x.id));setOpen(null)}};
 const dl=x=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([`# ${x.title}\n\n${x.summary}\n\n## My notes\n\n${x.mine}`],{type:'text/markdown'}));a.download=x.title.replace(/[^\w-]+/g,'_')+'.md';a.click()};
 const Mine=({v,on})=><div><div className="text-xs text-slate-400 mb-1">My own notes (added by me)</div><textarea className="inp h-28 resize-y" value={v} onChange={e=>on(e.target.value)} placeholder="Add your own points, doubts or reminders…"/></div>;
 return <div className="space-y-5 max-w-3xl"><div><h1 className="text-2xl font-semibold">AI summary</h1><p className="text-sm text-slate-400">Upload a PDF or a photo of your notes, or paste them, and get a summary to study from.</p></div>
 <div className="card space-y-3">
  <label onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();setFile(e.dataTransfer.files[0])}} className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-400/50 p-5 cursor-pointer text-sm text-slate-400 hover:bg-white/50"><Upload size={20}/>{file?<span className="flex items-center gap-2 text-slate-200">{file.name}<button type="button" aria-label="Remove file" onClick={e=>{e.preventDefault();setFile(null)}}><X size={14}/></button></span>:'Drop a PDF or photo of your notes, or click to browse'}<input hidden type="file" accept=".pdf,.png,.jpg,.jpeg,.webp" onChange={e=>setFile(e.target.files[0]||null)}/></label>
  <textarea className="inp h-32 resize-y" value={txt} onChange={e=>setTxt(e.target.value)} placeholder="…or paste / type your own notes here (you can also add them alongside an upload)"/>
  <div className="flex flex-wrap gap-2 items-center">{Object.entries(STYLES).map(([k,[l]])=><button key={k} onClick={()=>setSt(k)} className={`rounded-full px-3 py-1.5 text-sm border ${st===k?'bg-primary text-white border-primary':'bg-white/60 border-white'}`}>{l}</button>)}
   <button className="btn ml-auto" onClick={run} disabled={busy}>{busy?<Loader2 size={15} className="animate-spin"/>:<Sparkles size={15}/>}{busy?'Summarising…':'Summarise'}</button></div>
  {err&&<p role="alert" className="text-sm text-red-400">{err}</p>}</div>
 {cur&&<div className="card space-y-3"><div className="flex gap-2"><input className="inp font-semibold" value={cur.title} onChange={e=>setCur({...cur,title:e.target.value})} aria-label="Summary title"/><button className="btn" onClick={save}><Save size={15}/>Save</button></div>
  <div className="rounded-2xl bg-white/60 p-4"><Md>{cur.summary}</Md></div><Mine v={cur.mine} on={v=>setCur({...cur,mine:v})}/></div>}
 <div className="space-y-2"><h2 className="font-semibold">Saved summaries ({saved.length})</h2>
  {saved.length===0&&<p className="text-sm text-slate-400">Nothing saved yet. Summarise something and click Save.</p>}
  {saved.map(x=><div key={x.id} className="card !p-4"><button className="w-full text-left flex items-center gap-3" onClick={()=>setOpen(open===x.id?null:x.id)}><span className="flex-1 font-medium truncate">{x.title}</span><span className="text-xs text-slate-400">{x.style} · {new Date(x.date).toLocaleDateString()}</span></button>
   {open===x.id&&<div className="mt-3 space-y-3"><div className="rounded-2xl bg-white/60 p-4"><Md>{x.summary}</Md></div><Mine v={x.mine} on={v=>upd(x.id,{mine:v})}/><div className="flex gap-2"><button className="btn2" onClick={()=>dl(x)}><Download size={14}/>Download</button><button className="btn2" onClick={()=>del(x)}><Trash2 size={14}/>Delete</button></div></div>}</div>)}</div>
 <p className="text-xs text-slate-400">Saved summaries stay in this browser on this computer. Check important facts against your original notes.</p></div>}
