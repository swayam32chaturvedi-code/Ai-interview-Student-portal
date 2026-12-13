import {useState,useRef,useEffect} from 'react';import {Send,Loader2,Trash2} from 'lucide-react';import Md from './Md.jsx';import {gemini} from '../lib/gemini.js';
const split=t=>{const m=t.match(/```json\s*(\{[\s\S]*?"technical"[\s\S]*?\})\s*```/);if(!m)return[t,null];try{const j=JSON.parse(m[1]);const ok=!(j.technical===0&&j.clarity===0&&j.depth===0);return[t.replace(m[0],''),ok?j:null]}catch{return[t,null]}};
const Score=({s})=><div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3">{[['Technical accuracy',s.technical],['Clarity',s.clarity],['Depth',s.depth]].map(([l,v])=><div key={l}><div className="font-mono text-lg text-ok">{v}/10</div><div className="text-xs text-slate-400">{l}</div></div>)}{s.ideal&&<div className="col-span-3 text-xs text-slate-300"><b>Ideal answer:</b> {s.ideal}</div>}</div>;
export default function Chat({system,placeholder,greeting,seed,onSeedUsed}){
 const [msgs,setMsgs]=useState([{role:'model',content:greeting}]),[txt,setTxt]=useState(''),[busy,setBusy]=useState(false),end=useRef();
 useEffect(()=>end.current?.scrollIntoView({behavior:'smooth'}),[msgs]);
 const clear=()=>{setMsgs([{role:'model',content:greeting}]);setTxt('')};
 const send=async(t,parts)=>{if(t.trim()==='/clear'){clear();return}if(!t.trim()||busy)return;const h=msgs.slice(1);setMsgs(m=>[...m,{role:'user',content:t}]);setTxt('');setBusy(true);
  try{const a=await gemini({system,history:h,parts:parts||[{text:t}]});setMsgs(m=>[...m,{role:'model',content:a}])}
  catch(e){setMsgs(m=>[...m,{role:'model',content:'⚠️ '+e.message}])}setBusy(false)};
 useEffect(()=>{if(seed){send(seed.text,seed.parts);onSeedUsed?.()}},[seed]);
 return <div className="card flex flex-col h-[70vh] p-0"><div className="flex justify-between items-center border-b border-line px-4 py-2 text-xs text-slate-400"><span>Type /clear to reset</span><button className="btn2 !py-1 !px-2 text-xs" onClick={clear} disabled={busy}><Trash2 size={12}/>Clear chat</button></div><div className="flex-1 overflow-y-auto p-4 space-y-4">
  {msgs.map((m,i)=>{const [t,s]=m.role==='model'?split(m.content):[m.content];return <div key={i} className={m.role==='user'?'flex justify-end':''}><div className={`max-w-[88%] rounded-lg px-4 py-3 ${m.role==='user'?'bg-primary text-white':'bg-bg border border-line'}`}>{m.role==='user'?<p className="text-sm whitespace-pre-wrap">{t}</p>:<Md>{t}</Md>}{s&&<Score s={s}/>}</div></div>})}
  {busy&&<Loader2 className="animate-spin text-primary" size={18}/>}<div ref={end}/></div>
  <div className="border-t border-line p-3 flex gap-2"><textarea rows={2} className="inp resize-none" value={txt} placeholder={placeholder} onChange={e=>setTxt(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(txt)}}}/><button className="btn" aria-label="Send" onClick={()=>send(txt)}><Send size={16}/></button></div></div>}
