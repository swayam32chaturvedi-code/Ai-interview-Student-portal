import {useState,useEffect} from 'react';import {Plus,Trash2,ListPlus,Check,ChevronDown} from 'lucide-react';import {useAuth} from '../lib/auth.jsx';
const R=[['tomorrow','Tomorrow'],['week','This week'],['month','This month']];
const uid=()=>Math.random().toString(36).slice(2,9);
const Box=({on,onClick,label})=><button type="button" aria-label={label} aria-pressed={on} onClick={onClick} className={`shrink-0 grid place-items-center w-6 h-6 rounded-full border transition ${on?'bg-primary border-primary text-white':'bg-white/70 border-white'}`}>{on&&<Check size={14}/>}</button>;
export default function Todo(){
 const {user}=useAuth();const key='todos_'+user.id;
 const [todos,setTodos]=useState(()=>{try{return JSON.parse(localStorage.getItem(key)||'[]')}catch{return[]}});
 const [tab,setTab]=useState('tomorrow'),[txt,setTxt]=useState(''),[open,setOpen]=useState(null),[sub,setSub]=useState('');
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(todos))}catch{}},[todos]);
 const upd=(id,fn)=>setTodos(t=>t.map(x=>x.id===id?fn(x):x));
 const add=()=>{if(!txt.trim())return;setTodos(t=>[...t,{id:uid(),text:txt.trim(),range:tab,done:false,items:[]}]);setTxt('')};
 const addSub=id=>{if(!sub.trim())return;upd(id,x=>({...x,items:[...x.items,{id:uid(),text:sub.trim(),done:false}]}));setSub('')};
 const list=todos.filter(t=>t.range===tab),doneN=list.filter(t=>t.done).length,pct=list.length?Math.round(doneN/list.length*100):0;
 return <div className="space-y-5 max-w-2xl">
  <div><h1 className="text-2xl font-semibold">To-do list</h1><p className="text-sm text-slate-400">Plan tomorrow, this week or this month. Tick tasks off and break each one into a checklist.</p></div>
  <div className="flex flex-wrap gap-2">{R.map(([k,l])=><button key={k} onClick={()=>{setTab(k);setOpen(null)}} className={`rounded-full px-4 py-1.5 text-sm border ${tab===k?'bg-primary text-white border-primary':'bg-white/60 border-white hover:bg-white/90'}`}>{l} <span className="opacity-70">({todos.filter(t=>t.range===k&&!t.done).length})</span></button>)}</div>
  <div className="card space-y-4">
   <div><div className="flex justify-between text-xs text-slate-400 mb-1"><span>{doneN} of {list.length} done</span><span className="font-mono">{pct}%</span></div><div className="h-2 rounded-full bg-white/70 overflow-hidden"><div className="h-full bg-ok transition-all" style={{width:pct+'%'}}/></div></div>
   <div className="flex gap-2"><input className="inp" value={txt} onChange={e=>setTxt(e.target.value)} onKeyDown={e=>e.key==='Enter'&&add()} placeholder={`Add a task for ${R.find(r=>r[0]===tab)[1].toLowerCase()}…`}/><button className="btn" onClick={add}><Plus size={16}/>Add</button></div>
   {list.length===0&&<p className="text-sm text-slate-400">Nothing here yet. Add your first task above.</p>}
   <ul className="space-y-2">{list.map(t=>{const d=t.items.filter(i=>i.done).length;const isOpen=open===t.id;return <li key={t.id} className="rounded-2xl bg-white/60 border border-white p-3">
    <div className="flex items-center gap-3"><Box on={t.done} label="Mark task done" onClick={()=>upd(t.id,x=>({...x,done:!x.done}))}/>
     <span className={`flex-1 text-sm ${t.done?'line-through text-slate-400':''}`}>{t.text}</span>
     {t.items.length>0&&<span className="font-mono text-xs text-slate-400">{d}/{t.items.length}</span>}
     <button aria-label="Show checklist" className="text-slate-400" onClick={()=>{setOpen(isOpen?null:t.id);setSub('')}}><ChevronDown size={16} className={isOpen?'rotate-180':''}/></button>
     <button aria-label="Delete task" className="text-slate-400 hover:text-red-400" onClick={()=>setTodos(a=>a.filter(x=>x.id!==t.id))}><Trash2 size={15}/></button></div>
    {isOpen&&<div className="mt-3 ml-9 space-y-2">
     {t.items.map(i=><div key={i.id} className="flex items-center gap-2"><Box on={i.done} label="Mark step done" onClick={()=>upd(t.id,x=>({...x,items:x.items.map(y=>y.id===i.id?{...y,done:!y.done}:y)}))}/><span className={`flex-1 text-sm ${i.done?'line-through text-slate-400':''}`}>{i.text}</span><button aria-label="Delete step" className="text-slate-400 hover:text-red-400" onClick={()=>upd(t.id,x=>({...x,items:x.items.filter(y=>y.id!==i.id)}))}><Trash2 size={13}/></button></div>)}
     <div className="flex gap-2"><input className="inp !py-1.5" value={sub} onChange={e=>setSub(e.target.value)} onKeyDown={e=>e.key==='Enter'&&addSub(t.id)} placeholder="Add a checklist step…"/><button className="btn2 !px-3" aria-label="Add step" onClick={()=>addSub(t.id)}><ListPlus size={15}/></button></div></div>}
   </li>})}</ul></div>
  <p className="text-xs text-slate-400">Tasks are saved in this browser on this computer.</p></div>}
