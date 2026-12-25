import { useState } from 'react';
import { Camera, Eye, Download, Trash2, Save, Upload, FileText, Folder, ArrowLeft } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { Avatar, resize, blobToDataUrl, fileToDataUrl, openDataUrl, MAX_FILE_LABEL } from '../lib/files.jsx';

// Personal details + documents, stored locally in this browser (data URLs in
// localStorage). Works for demo and real local accounts alike.
const OK_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const FIELDS = [
  ['full_name', 'Full name'], ['usn', 'USN / Roll number', 1], ['college', 'College name'],
  ['branch', 'Branch'], ['semester', 'Semester'], ['grad_year', 'Graduation year'],
  ['cgpa', 'CGPA'], ['phone', 'Phone number'], ['dob', 'Date of birth', 0, 'date'],
];
const FOLDERS = [
  ['School', [['10th', '10th (SSLC)'], ['12th', '12th (PUC)']]],
  ['College', [['dip', 'Diploma'], ...Array.from({ length: 8 }, (_, i) => ['sem' + (i + 1), 'Semester ' + (i + 1)])]],
  ['Other', [['other', 'Other']]],
];

export default function ProfileExtras() {
  const { profile, saveProfile } = useAuth();
  const [f, setF] = useState(() => Object.fromEntries(FIELDS.map(([k]) => [k, profile?.[k] || ''])));
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [folder, setFolder] = useState(null);
  const marks = profile?.marks_files || [];
  const idCard = profile?.id_card || null; // { name, data }

  const run = async (key, fn, doneMsg) => {
    setBusy(key); setMsg('');
    try { await fn(); if (doneMsg) setMsg(doneMsg); }
    catch (e) { setMsg(e.message); }
    setBusy('');
  };

  const checkType = file => {
    if (!OK_TYPES.includes(file.type)) throw new Error('Use a JPG, PNG, WebP or PDF file.');
  };

  const setPhoto = file => {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setMsg('Profile photo must be an image.'); return; }
    run('photo', async () => {
      const data = await blobToDataUrl(await resize(file));
      await saveProfile({ photo_path: data });
    });
  };

  const setId = file => {
    if (!file) return;
    run('id', async () => {
      checkType(file);
      await saveProfile({ id_card: { name: file.name, data: await fileToDataUrl(file) } });
    });
  };

  const addMarks = (list, fo) => {
    const files = [...list];
    if (!files.length) return;
    run('marks', async () => {
      const added = [];
      for (const file of files) {
        checkType(file);
        added.push({ id: Math.random().toString(36).slice(2, 9), name: file.name, folder: fo, data: await fileToDataUrl(file) });
      }
      await saveProfile({ marks_files: [...marks, ...added] });
    });
  };

  const Row = ({ name, data, onDel }) => (
    <div className="flex items-center gap-2 rounded-2xl bg-white/60 border border-white px-3 py-2 text-sm">
      <FileText size={15} className="shrink-0" />
      <span className="flex-1 truncate">{name}</span>
      <button type="button" aria-label="View file" className="btn2 !px-2.5 !py-1" onClick={() => openDataUrl(data, name, false)}><Eye size={13} /></button>
      <button type="button" aria-label="Download file" className="btn2 !px-2.5 !py-1" onClick={() => openDataUrl(data, name, true)}><Download size={13} /></button>
      <button type="button" aria-label="Delete file" className="btn2 !px-2.5 !py-1" onClick={onDel}><Trash2 size={13} /></button>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="card space-y-4">
        <h2 className="font-medium">Personal details</h2>
        <div className="flex items-center gap-4 flex-wrap">
          <Avatar size={96} />
          <div className="space-y-2">
            <div className="flex gap-2 flex-wrap">
              <label className="btn2 cursor-pointer">
                <Camera size={14} />{busy === 'photo' ? 'Saving…' : profile?.photo_path ? 'Change photo' : 'Upload photo'}
                <input hidden type="file" accept="image/*" onChange={e => { setPhoto(e.target.files[0]); e.target.value = ''; }} />
              </label>
              {profile?.photo_path && (
                <button type="button" className="btn2" onClick={() => run('photo', () => saveProfile({ photo_path: null }))}>
                  <Trash2 size={14} />Remove
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400">Shown as a circle in the top-right corner of every page. Stored only in this browser.</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {FIELDS.map(([k, l, m, t]) => (
            <label key={k} className="block text-xs text-slate-400">{l}
              <input type={t || 'text'} className={`inp mt-1 ${m ? 'font-mono' : ''}`} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />
            </label>
          ))}
        </div>
        <button type="button" className="btn" disabled={busy === 'save'}
          onClick={() => run('save', () => saveProfile({ ...f, dob: f.dob || null }), 'Details saved.')}>
          <Save size={15} />{busy === 'save' ? 'Saving…' : 'Save details'}
        </button>
      </div>

      <div className="card space-y-5">
        <h2 className="font-medium">Documents</h2>
        <p className="text-xs text-slate-400">Documents are stored in this browser only (max {MAX_FILE_LABEL} per file, about 5 MB total). They do not leave your device, and clearing browser data removes them.</p>
        <div className="space-y-2">
          <div className="text-xs text-slate-400">Student ID card (photo or PDF, max {MAX_FILE_LABEL})</div>
          {idCard && <Row name={idCard.name} data={idCard.data} onDel={() => run('id', () => saveProfile({ id_card: null }))} />}
          <label className="btn2 cursor-pointer">
            <Upload size={14} />{busy === 'id' ? 'Saving…' : idCard ? 'Replace ID card' : 'Upload ID card'}
            <input hidden type="file" accept="image/*,.pdf" onChange={e => { setId(e.target.files[0]); e.target.value = ''; }} />
          </label>
        </div>
        <div className="space-y-3">
          <div className="text-xs text-slate-400">Marks cards by school and college semester (photo or PDF, max {MAX_FILE_LABEL} each)</div>
          {!folder
            ? FOLDERS.map(([g, list]) => (
              <div key={g} className="space-y-2">
                <div className="text-sm font-medium">{g}</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {list.map(([id, label]) => {
                    const n = marks.filter(m => (m.folder || 'other') === id).length;
                    return (
                      <button key={id} type="button" onClick={() => setFolder(id)}
                        className="rounded-2xl bg-white/60 border border-white p-3 text-left hover:bg-white/90 flex items-center gap-2">
                        <Folder size={18} className="text-primary shrink-0" />
                        <span className="flex-1 text-sm">{label}</span>
                        <span className="font-mono text-xs text-slate-400">{n}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))
            : (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <button type="button" className="btn2 !px-3" onClick={() => setFolder(null)}><ArrowLeft size={14} />All folders</button>
                  <span className="font-medium text-sm">{FOLDERS.flatMap(x => x[1]).find(x => x[0] === folder)?.[1]}</span>
                </div>
                {marks.filter(m => (m.folder || 'other') === folder).map(m => (
                  <Row key={m.id || m.name} name={m.name} data={m.data}
                    onDel={() => run('marks', () => saveProfile({ marks_files: marks.filter(x => x !== m) }))} />
                ))}
                {marks.filter(m => (m.folder || 'other') === folder).length === 0 &&
                  <p className="text-sm text-slate-400">No files in this folder yet.</p>}
                <label className="btn2 cursor-pointer">
                  <Upload size={14} />{busy === 'marks' ? 'Saving…' : 'Add files to this folder'}
                  <input hidden multiple type="file" accept="image/*,.pdf" onChange={e => { addMarks(e.target.files, folder); e.target.value = ''; }} />
                </label>
              </div>
            )}
        </div>
      </div>
      {msg && <p role="status" className="text-sm text-exam">{msg}</p>}
    </div>
  );
}
