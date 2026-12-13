const KEY=import.meta.env.VITE_GEMINI_API_KEY;
export const hasGemini=!!KEY;
export async function gemini({system,history=[],parts}){
 if(!KEY)return "**Demo mode** – add `VITE_GEMINI_API_KEY` to `.env` for live answers.\n\n**Sample (Q.1a):** A *deadlock* is a state where a set of processes each hold a resource and wait for one held by another.\n\n**Coffman conditions:** 1. Mutual exclusion 2. Hold & wait 3. No preemption 4. Circular wait.\n\n$$\\text{Need}_i = \\text{Max}_i - \\text{Allocation}_i$$\n\n```json\n{\"technical\":7,\"clarity\":8,\"depth\":6,\"ideal\":\"Define deadlock, list all four conditions, and give a resource-allocation example.\"}\n```";
 const contents=[...history.map(m=>({role:m.role==='user'?'user':'model',parts:[{text:m.content}]})),{role:'user',parts}];
 const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${KEY}`,{method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({systemInstruction:system?{parts:[{text:system}]}:undefined,contents})});
 const j=await r.json();if(!r.ok)throw new Error(j.error?.message||'Gemini request failed');
 return j.candidates?.[0]?.content?.parts?.map(p=>p.text).join('')||'';}
export const fileToPart=f=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res({inlineData:{mimeType:f.type||'application/pdf',data:r.result.split(',')[1]}});r.onerror=rej;r.readAsDataURL(f)});
