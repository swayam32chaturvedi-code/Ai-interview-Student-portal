import {useState} from 'react';import {Camera,Eye,Download,Trash2,Save,Upload,FileText,Folder,ArrowLeft} from 'lucide-react';import {useAuth} from '../lib/auth.jsx';import {supabase} from '../lib/supabase.js';import {Avatar,resize,blobToDataUrl} from '../lib/files.jsx';
const B='student-docs',MAX=5*1024*1024,OK=['image/jpeg','image/png','image/webp','application/pdf'];
const F=[['full_name','Full name'],['usn','USN / Roll number',1],['college','College name'],['branch','Branch'],['semester','Semester'],['grad_year','Graduation year'],['cgpa','CGPA'],['phone','Phone number'],['dob','Date of birth',0,'date']];
const FOLDERS=[['School',[['10th','10th (SSLC)'],['12th','12th (PUC)']]],['College',[['dip','Diploma'],...Array.from({length:8},(_,i)=>['sem'+(i+1),'Semester '+(i+1)])]],['Other',[['other','Other']]]];
const clean=n=>n.replace(/[^\w.-]+/g,'_');
export default function ProfileExtras(){
 const {user,profile,saveProfile}=useAuth();const demo=user.id==='demo';
 const [f,setF]=useState(()=>Object.fromEntries(F.map(([k])=>[k,profile?.[k]||''])));
 const [busy,setBusy]=useState(''),[msg,setMsg]=useState(''),[folder,setFolder]=useState(null);const marks=profile?.marks_files||[];
 const saveDetails=async()=>{setBusy('save');setMsg('');try{await saveProfile({...f,dob:f.dob||null});setMsg('Details saved.')}catch(e){setMsg(e.message)}setBusy('')};
 const check=file=>{if(!OK.includes(file.type)){setMsg('Use a JPG, PNG, WebP or PDF file.');return false}if(file.size>MAX){setMsg('A file is too large (max 5 MB).');return false}return true};
 const upload=async(file,path)=>{const {error}=await supabase.storage.from(B).upload(path,file,{upsert:true,contentType:file.type});if(error)throw error;return path};
 const rm=async p=>{if(p&&!p.startsWith('data:'))await supabase.storage.from(B).remove([p])};
 const setPhoto=async file=>{if(!file)return;if(!file.type.startsWith('image/')){setMsg('Profile photo must be an image.');return}setBusy('photo');setMsg('');
  try{const blob=await resize(file);let path;if(demo)path=await blobToDataUrl(blob);else{path=await upload(blob,`${user.id}/photo-${Date.now()}.jpg`);await rm(profile.photo_path)}await saveProfile({photo_path:path})}catch(e){setMsg(e.message)}setBusy('')};
 const delPhoto=async()=>{try{await rm(profile.photo_path);await saveProfile({photo_path:null})}catch(e){setMsg(e.message)}};
 const setId=async file=>{if(!file||!check(file))return;setBusy('id');setMsg('');try{const path=await upload(file,`${user.id}/idcard-${Date.now()}-${clean(file.name)}`);await rm(profile.id_card_path);await saveProfile({id_card_path:path})}catch(e){setMsg(e.message)}setBusy('')};
 const delId=async()=>{try{await rm(profile.id_card_path);await saveProfile({id_card_path:null})}catch(e){setMsg(e.message)}};
 const addMarks=async(list,fo)=>{const arr=[...list].filter(check);if(!arr.length)return;setBusy('marks');setMsg('');
  try{const added=[];for(const file of arr){const path=await upload(file,`${user.id}/marks-${fo}-${Date.now()}-${clean(file.name)}`);added.push({path,name:file.name,folder:fo})}await saveProfile({marks_files:[...marks,...added]})}catch(e){setMsg(e.message)}setBusy('')};
 const delMarks=async m=>{try{await rm(m.path);await saveProfile({marks_files:marks.filter(x=>x.path!==m.path)})}catch(e){setMsg(e.message)}};
 const open=async(path,name,dl)=>{try{const {data,error}=await supabase.storage.from(B).createSignedUrl(path,60,dl?{download:name}:undefined);if(error)throw error;if(dl)window.location.href=data.signedUrl;else window.open(data.signedUrl,'_blank','noopener')}catch(e){setMsg(e.message)}};
 const Row=({name,path,onDel})=><div className="flex items-center gap-2 rounded-2xl bg-white/60 border border-white px-3 py-2 text-sm"><FileText size={15} className="shrink-0"/><span className="flex-1 truncate">{name}</span><button type="button" aria-label="View file" className="btn2 !px-2.5 !py-1" onClick={()=>open(path,name,false)}><Eye size={13}/></button><button type="button" aria-label="Download file" className="btn2 !px-2.5 !py-1" onClick={()=>open(path,name,true)}><Download size={13}/></button><button type="button" aria-label="Delete file" className="btn2 !px-2.5 !py-1" onClick={onDel}><Trash2 size={13}/></button></div>;
 const dis=demo?'opacity-50 pointer-events-none':'cursor-pointer';
 return <div className="space-y-6">
 <div className="card space-y-4"><h2 className="font-medium">Personal details</h2>
  <div className="flex items-center gap-4 flex-wrap"><Avatar size={96}/><div className="space-y-2"><div className="flex gap-2 flex-wrap"><label className="btn2 cursor-pointer"><Camera size={14}/>{busy==='photo'?'Uploading…':profile?.photo_path?'Change photo':'Upload photo'}<input hidden type="file" accept="image/*" onChange={e=>{setPhoto(e.target.files[0]);e.target.value=''}}/></label>{profile?.photo_path&&<button type="button" className="btn2" onClick={delPhoto}><Trash2 size={14}/>Remove</button>}</div><p className="text-xs text-slate-400">Shown as a circle in the top-right corner of every page.</p></div></div>
  <div className="grid sm:grid-cols-2 gap-3">{F.map(([k,l,m,t])=><label key={k} className="block text-xs text-slate-400">{l}<input type={t||'text'} className={`inp mt-1 ${m?'font-mono':''}`} value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})}/></label>)}</div>
  <button type="button" className="btn" onClick={saveDetails} disabled={busy==='save'}><Save size={15}/>{busy==='save'?'Saving…':'Save details'}</button></div>
 <div className="card space-y-5"><h2 className="font-medium">Documents</h2>
  {demo&&<p className="text-sm text-exam">Documents can only be uploaded with a real account. Sign out and create an account to use this.</p>}
  <div className="space-y-2"><div className="text-xs text-slate-400">Student ID card (photo or PDF, max 5 MB)</div>
   {profile?.id_card_path&&<Row name={profile.id_card_path.split('/').pop().replace(/^idcard-\d+-/,'')} path={profile.id_card_path} onDel={delId}/>}
   <label className={`btn2 ${dis}`}><Upload size={14}/>{busy==='id'?'Uploading…':profile?.id_card_path?'Replace ID card':'Upload ID card'}<input hidden disabled={demo} type="file" accept="image/*,.pdf" onChange={e=>{setId(e.target.files[0]);e.target.value=''}}/></label></div>
  <div className="space-y-3"><div className="text-xs text-slate-400">Marks cards by school and college semester (photo or PDF, max 5 MB each)</div>
 {!folder?FOLDERS.map(([g,list])=><div key={g} className="space-y-2"><div className="text-sm font-medium">{g}</div><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{list.map(([id,label])=>{const n=marks.filter(m=>(m.folder||'other')===id).length;return <button key={id} type="button" onClick={()=>setFolder(id)} className="rounded-2xl bg-white/60 border border-white p-3 text-left hover:bg-white/90 flex items-center gap-2"><Folder size={18} className="text-primary shrink-0"/><span className="flex-1 text-sm">{label}</span><span className="font-mono text-xs text-slate-400">{n}</span></button>})}</div></div>)
 :<div className="space-y-2"><div className="flex items-center gap-2"><button type="button" className="btn2 !px-3" onClick={()=>setFolder(null)}><ArrowLeft size={14}/>All folders</button><span className="font-medium text-sm">{FOLDERS.flatMap(x=>x[1]).find(x=>x[0]===folder)?.[1]}</span></div>
  {marks.filter(m=>(m.folder||'other')===folder).map(m=><Row key={m.path} name={m.name} path={m.path} onDel={()=>delMarks(m)}/>)}
  {marks.filter(m=>(m.folder||'other')===folder).length===0&&<p className="text-sm text-slate-400">No files in this folder yet.</p>}
  <label className={`btn2 ${dis}`}><Upload size={14}/>{busy==='marks'?'Uploading…':'Add files to this folder'}<input hidden multiple disabled={demo} type="file" accept="image/*,.pdf" onChange={e=>{addMarks(e.target.files,folder);e.target.value=''}}/></label></div>}</div></div>
 {msg&&<p role="status" className="text-sm text-exam">{msg}</p>}</div>}
