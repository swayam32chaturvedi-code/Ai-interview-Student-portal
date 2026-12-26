import {useState,useEffect,useRef} from 'react';import {Flame,Lightbulb,Sparkles,CheckCircle2,Loader2} from 'lucide-react';import {useAuth} from '../lib/auth.jsx';import {supabase} from '../lib/supabase.js';import {gemini} from '../lib/gemini.js';import Md from '../components/Md.jsx';
const P=[
["Two Sum","Easy","Array / Hash map","Given an integer array `nums` and an integer `target`, return the indices of the two numbers that add up to `target`. Exactly one answer exists and an element cannot be used twice.","nums=[2,7,11,15], target=9 → [0,1]","Store each value's index in a hash map while scanning."],
["Valid Parentheses","Easy","Stack","Given a string of only ()[]{} characters, decide if it is valid: every bracket is closed by the same type, in the correct order.","\"()[]{}\" → true, \"(]\" → false","Push opening brackets, pop and compare on closing ones."],
["Reverse a Linked List","Easy","Linked list","Given the head of a singly linked list, reverse it and return the new head.","1→2→3→4 becomes 4→3→2→1","Keep prev, current and next pointers."],
["Best Time to Buy and Sell Stock","Easy","Array","prices[i] is a stock price on day i. Pick one day to buy and a later day to sell for the maximum profit (0 if none).","[7,1,5,3,6,4] → 5","Track the lowest price so far."],
["Binary Search","Easy","Binary search","Given a sorted array and a target, return its index or -1. It must run in O(log n).","[-1,0,3,5,9,12], 9 → 4","Shrink the range using low, high and mid."],
["Maximum Subarray","Medium","Dynamic programming","Find the contiguous subarray with the largest sum and return that sum.","[-2,1,-3,4,-1,2,1,-5,4] → 6","Kadane's idea: best sum ending at each index."],
["Longest Substring Without Repeating Characters","Medium","Sliding window","Return the length of the longest substring that has no repeated character.","\"abcabcbb\" → 3","Move a window and a set or map of last seen positions."],
["Merge Intervals","Medium","Sorting","Given intervals [start,end], merge all overlapping ones and return the result.","[[1,3],[2,6],[8,10]] → [[1,6],[8,10]]","Sort by start, then extend the last interval."],
["Number of Islands","Medium","Graph / DFS","A grid of '1' (land) and '0' (water). Count the islands, where an island is land joined horizontally or vertically.","Two separate land groups → 2","Run DFS or BFS from each unvisited land cell."],
["Climbing Stairs","Easy","Dynamic programming","You climb n steps, taking 1 or 2 at a time. How many distinct ways reach the top?","n=5 → 8","ways(n)=ways(n-1)+ways(n-2)."],
["Group Anagrams","Medium","Hash map","Group the strings in an array that are anagrams of each other.","[\"eat\",\"tea\",\"tan\",\"ate\",\"nat\",\"bat\"] → [[eat,tea,ate],[tan,nat],[bat]]","Use the sorted word as the map key."],
["Coin Change","Medium","Dynamic programming","Given coin values and an amount, return the fewest coins that make the amount, or -1 if impossible.","coins=[1,2,5], amount=11 → 3","dp[x]=min(dp[x-coin])+1."],
["Lowest Common Ancestor of a BST","Medium","Tree","Given a binary search tree and two nodes p and q, find their lowest common ancestor.","Using the BST order, walk down from the root","If both values are smaller go left, if both larger go right."],
["Trapping Rain Water","Hard","Two pointers","Given bar heights, compute how much rain water is trapped between the bars.","[0,1,0,2,1,0,1,3,2,1,2,1] → 6","Water at a bar = min(maxLeft,maxRight) - height."]];
const SYS="You are a strict DSA code reviewer. Judge whether the student's code correctly solves the problem for ALL inputs, including edge cases. If wrong, give hints but do not write the full solution. State the time and space complexity. Keep it short, in Markdown. End with a fenced json block: {\"correct\":true} or {\"correct\":false}.";
const L=['Python','Java','C++','JavaScript'],tone={Easy:'text-ok',Medium:'text-exam',Hard:'text-red-400'};
export default function Daily(){
 const {user}=useAuth();const lk='daily_'+user.id,cloud=supabase&&user.id!=='demo';
 const today=new Date().toLocaleDateString('en-CA'),idx=Math.floor(Date.parse(today)/864e5)%P.length,[title,diff,topic,desc,ex,hint]=P[idx];
 const [rows,setRows]=useState([]),[code,setCode]=useState(''),[lang,setLang]=useState('Python'),[fb,setFb]=useState(''),[ok,setOk]=useState(null),[busy,setBusy]=useState(false),[hintOn,setHintOn]=useState(false),[err,setErr]=useState('');
 const t0=useRef(Date.now());
 useEffect(()=>{(async()=>{try{if(cloud){const {data}=await supabase.from('daily_progress').select('*').order('day',{ascending:false});setRows(data||[])}else setRows(JSON.parse(localStorage.getItem(lk)||'[]'))}catch{}})()},[]);
 const done=rows.find(r=>r.day===today);
 const days=new Set(rows.map(r=>r.day));let streak=0;const d=new Date();if(!days.has(d.toLocaleDateString('en-CA')))d.setDate(d.getDate()-1);while(days.has(d.toLocaleDateString('en-CA'))){streak++;d.setDate(d.getDate()-1)}
 const check=async()=>{if(code.trim().length<10){setErr('Write your solution first.');return}setErr('');setBusy(true);setFb('');setOk(null);
  try{const out=await gemini({system:SYS,parts:[{text:`Problem: ${title} (${diff})\n${desc}\nExample: ${ex}\n\nLanguage: ${lang}\nStudent code:\n${code}`}]});
   const m=out.match(/"correct"\s*:\s*(true|false)/);setOk(m?m[1]==='true':null);setFb(out.replace(/```json[\s\S]*?```/,''))}catch(e){setErr(e.message)}setBusy(false)};
 const save=async()=>{const row={day:today,problem_id:idx,title,difficulty:diff,topic,language:lang,code,minutes:Math.max(1,Math.round((Date.now()-t0.current)/60000)),ai_verdict:ok===null?'unchecked':ok?'correct':'needs work'};
  try{if(cloud){const {error}=await supabase.from('daily_progress').upsert({...row,user_id:user.id},{onConflict:'user_id,day'});if(error)throw error}
   const next=[row,...rows.filter(x=>x.day!==today)];if(!cloud)localStorage.setItem(lk,JSON.stringify(next));setRows(next)}catch(e){setErr(e.message)}};
 const cnt=k=>rows.filter(r=>r.difficulty===k).length;
 return <div className="space-y-5 max-w-3xl"><div><h1 className="text-2xl font-semibold">Daily challenge</h1><p className="text-sm text-slate-400">One DSA problem a day. Solve it, get AI feedback and build your streak.</p></div>
 <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[['Streak',streak+' 🔥'],['Solved',rows.length],['Easy / Med / Hard',`${cnt('Easy')} / ${cnt('Medium')} / ${cnt('Hard')}`],['Today',done?'Done':'Open']].map(([l,v])=><div key={l} className="card !p-4"><div className="font-mono text-xl">{v}</div><div className="text-xs text-slate-400">{l}</div></div>)}</div>
 <div className="card space-y-3"><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-semibold flex-1">{title}</h2><span className={`font-mono text-sm ${tone[diff]}`}>{diff}</span><span className="text-xs rounded-full bg-white/70 px-3 py-1">{topic}</span></div>
  <Md>{desc}</Md><div className="font-mono text-xs rounded-2xl bg-white/60 p-3">Example: {ex}</div>
  <button className="btn2" onClick={()=>setHintOn(!hintOn)}><Lightbulb size={14}/>{hintOn?'Hide hint':'Show hint'}</button>{hintOn&&<p className="text-sm text-slate-300">{hint}</p>}</div>
 <div className="card space-y-3"><div className="flex gap-2 flex-wrap">{L.map(l=><button key={l} onClick={()=>setLang(l)} className={`rounded-full px-3 py-1 text-sm border ${lang===l?'bg-primary text-white border-primary':'bg-white/60 border-white'}`}>{l}</button>)}</div>
  <textarea spellCheck={false} className="inp font-mono text-xs h-64 resize-y" value={code} onChange={e=>setCode(e.target.value)} placeholder={`// write your ${lang} solution here`}/>
  {err&&<p role="alert" className="text-sm text-red-400">{err}</p>}
  <div className="flex flex-wrap gap-2"><button className="btn" onClick={check} disabled={busy}>{busy?<Loader2 size={15} className="animate-spin"/>:<Sparkles size={15}/>}{busy?'Checking…':'Check with AI'}</button>
   <button className="btn2" onClick={save} disabled={code.trim().length<10}><CheckCircle2 size={15}/>{done?'Update saved solution':'Mark as solved'}</button></div>
  {fb&&<div className="rounded-2xl bg-white/60 p-4 space-y-2"><div className={`text-sm font-semibold ${ok?'text-ok':ok===false?'text-red-400':''}`}>{ok?'Looks correct':ok===false?'Needs work':'Review'}</div><Md>{fb}</Md></div>}</div>
 <div className="space-y-2"><h2 className="font-semibold flex items-center gap-2"><Flame size={16}/>History</h2>{rows.length===0&&<p className="text-sm text-slate-400">Nothing saved yet.</p>}
  {rows.slice(0,10).map(r=><div key={r.day} className="card !p-3 flex flex-wrap gap-3 items-center text-sm"><span className="font-mono text-xs text-slate-400">{r.day}</span><span className="flex-1 font-medium">{r.title}</span><span className={tone[r.difficulty]}>{r.difficulty}</span><span className="text-xs text-slate-400">{r.language} · {r.minutes} min · {r.ai_verdict}</span></div>)}</div></div>}
