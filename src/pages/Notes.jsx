import {useState,useEffect} from 'react';import {FolderPlus,Folder,FilePlus,Trash2,Pencil,Search,Download} from 'lucide-react';import {useAuth} from '../lib/auth.jsx';
const uid=()=>Math.random().toString(36).slice(2,9);
const SUG=['DBMS','Operating Systems','DAA','Computer Networks','Maths'];
export default function Notes(){
 const {user}=useAuth();const key='notes_'+user.id;
 const [d,setD]=useState(()=>{try{return JSON.parse(localStorage.getItem(key))||{folders:[],notes:[]}}catch{return{folders:[],notes:[]}}});
 const [fid,setFid]=useState(null),[nid,setNid]=useState(null),[name,setName]=useState(''),[q,setQ]=useState('');
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(d))}catch{}},[d]);
 const addFolder=n=>{n=(n||'').trim();if(!n)return;const f={id:uid(),name:n};setD(x=>({...x,folders:[...x.folders,f]}));setFid(f.id);setNid(null);setName('')};
 const renameFolder=f=>{const n=prompt('Rename folder',f.name);if(n&&n.trim())setD(x=>({...x,folders:x.folders.map(y=>y.id===f.id?{...y,name:n.trim()}:y)}))};
 const delFolder=f=>{if(!confirm(`Delete "${f.name}" and all its notes?`))return;setD(x=>({folders:x.folders.filter(y=>y.id!==f.id),notes:x.notes.filter(n=>n.folderId!==f.id)}));setFid(null);setNid(null)};
 const addNote=()=>{const n={id:uid(),folderId:fid,title:'Untitled note',body:'',updated:Date.now()};setD(x=>({...x,notes:[n,...x.notes]}));setNid(n.id)};
 const upd=(id,p)=>setD(x=>({...x,notes:x.notes.map(n=>n.id===id?{...n,...p,updated:Date.now()}:n)}));
 const delNote=n=>{if(!confirm(`Delete "${n.title}"?`))return;setD(x=>({...x,notes:x.notes.filter(y=>y.id!==n.id)}));setNid(null)};
 const folder=d.folders.find(f=>f.id===fid),note=d.notes.find(n=>n.id===nid);
 const notes=d.notes.filter(n=>n.folderId===fid&&(n.title+n.body).toLowerCase().includes(q.toLowerCase()));
 const save=n=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([n.title+'\n\n'+n.body],{type:'text/plain'}));a.download=n.title.replace(/[^\w-]+/g,'_')+'.txt';a.click()};
 return <div className="space-y-5"><div><h1 className="text-2xl font-semibold">Notes</h1><p className="text-sm text-slate-400">One folder per subject. Notes save automatically.</p></div>
 <div className="grid md:grid-cols-[230px_1fr] gap-4 items-start">
  <div className="card space-y-3">
   <div className="flex gap-2"><input className="inp !py-1.5" value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addFolder(name)} placeholder="New subject folder"/><button className="btn2 !px-3" aria-label="Create folder" onClick={()=>addFolder(name)}><FolderPlus size={15}/></button></div>
   {d.folders.length===0&&<div className="flex flex-wrap gap-1.5">{SUG.map(s=><button key={s} className="btn2 !py-1 !px-3 text-xs" onClick={()=>addFolder(s)}>+ {s}</button>)}</div>}
   <ul className="space-y-1">{d.folders.map(f=><li key={f.id} className={`group flex items-center gap-2 rounded-2xl px-3 py-2 cursor-pointer text-sm ${fid===f.id?'bg-primary text-white':'hover:bg-white/70'}`} onClick={()=>{setFid(f.id);setNid(null)}}>
    <Folder size={15}/><span className="flex-1 truncate">{f.name}</span><span className="font-mono text-xs opacity-70">{d.notes.filter(n=>n.folderId===f.id).length}</span>
    {fid===f.id&&<><button aria-label="Rename folder" onClick={e=>{e.stopPropagation();renameFolder(f)}}><Pencil size={13}/></button><button aria-label="Delete folder" onClick={e=>{e.stopPropagation();delFolder(f)}}><Trash2 size={13}/></button></>}</li>)}</ul></div>
  <div className="space-y-4">{!folder?<div className="card text-sm text-slate-400">Create or select a folder on the left to see its notes.</div>:<>
   <div className="card space-y-3"><div className="flex gap-2 items-center"><h2 className="font-semibold flex-1 truncate">{folder.name}</h2><button className="btn" onClick={addNote}><FilePlus size={15}/>New note</button></div>
    <div className="relative"><Search size={14} className="absolute left-3 top-3 text-slate-400"/><input className="inp !pl-9" placeholder="Search in this folder" value={q} onChange={e=>setQ(e.target.value)}/></div>
    {notes.length===0&&<p className="text-sm text-slate-400">No notes here yet.</p>}
    <ul className="grid sm:grid-cols-2 gap-2">{notes.map(n=><li key={n.id}><button onClick={()=>setNid(n.id)} className={`w-full text-left rounded-2xl p-3 border ${nid===n.id?'border-primary bg-white/90':'border-white bg-white/50 hover:bg-white/80'}`}><div className="text-sm font-medium truncate">{n.title||'Untitled note'}</div><div className="text-xs text-slate-400 truncate">{n.body||'Empty note'}</div><div className="font-mono text-[10px] text-slate-400 mt-1">{new Date(n.updated).toLocaleDateString()}</div></button></li>)}</ul></div>
   {note&&<div className="card space-y-3"><div className="flex gap-2"><input className="inp font-semibold" value={note.title} onChange={e=>upd(note.id,{title:e.target.value})} aria-label="Note title"/><button className="btn2 !px-3" aria-label="Download note" onClick={()=>save(note)}><Download size={15}/></button><button className="btn2 !px-3" aria-label="Delete note" onClick={()=>delNote(note)}><Trash2 size={15}/></button></div>
    <textarea className="inp h-72 resize-y leading-relaxed" value={note.body} onChange={e=>upd(note.id,{body:e.target.value})} placeholder="Write your notes here…"/></div>}</>}</div></div>
 <p className="text-xs text-slate-400">Notes are saved in this browser on this computer.</p></div>}
