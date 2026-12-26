import {createContext,useContext,useEffect,useState} from 'react';import {supabase} from './supabase.js';import {DEMO_USER,DEMO_PROFILE} from './demo.js';
const Ctx=createContext();export const useAuth=()=>useContext(Ctx);
export function AuthProvider({children}){
 const [user,setUser]=useState(null),[profile,setProfile]=useState(null),[loading,setLoading]=useState(true);
 const load=async u=>{if(!u){setUser(null);setProfile(null);return}setUser(u);
  if(u.id==='demo'){setProfile(JSON.parse(localStorage.getItem('demo_profile')||'null')||DEMO_PROFILE);return}
  let data=null;try{({data}=await supabase.from('student_profiles').select('*').eq('id',u.id).maybeSingle())}catch{}setProfile(data||{email:u.email})};
 useEffect(()=>{if(localStorage.getItem('demo_on')){load(DEMO_USER).then(()=>setLoading(false));return}
  if(!supabase){setLoading(false);return}
  Promise.race([supabase.auth.getSession(),new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),6000))]).then(({data})=>load(data.session?.user)).catch(()=>{}).finally(()=>setLoading(false));
  const {data:s}=supabase.auth.onAuthStateChange((_,ses)=>{if(!localStorage.getItem('demo_on'))load(ses?.user)});return()=>s.subscription.unsubscribe()},[]);
 const demo=()=>{localStorage.setItem('demo_on','1');return load(DEMO_USER)};
 const signOut=async()=>{localStorage.removeItem('demo_on');supabase&&await supabase.auth.signOut();setUser(null);setProfile(null)};
 const saveProfile=async p=>{const n={...profile,...p,updated_at:new Date().toISOString()};setProfile(n);
  if(user.id==='demo')localStorage.setItem('demo_profile',JSON.stringify(n));else await supabase.from('student_profiles').upsert({...n,id:user.id})};
 return <Ctx.Provider value={{user,profile,loading,demo,signOut,saveProfile}}>{children}</Ctx.Provider>}
