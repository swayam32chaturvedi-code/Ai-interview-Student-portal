import { useState, useEffect } from 'react';
import { Sparkles, Upload, Save, Trash2, Download, X } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { summarise } from '../lib/engine.js';
import Md from '../components/Md.jsx';

const uid = () => Math.random().toString(36).slice(2, 9);
const STYLES = { short: 'Short summary', detailed: 'Detailed notes', exam: 'Exam revision' };

export default function Summary() {
  const { user } = useAuth();
  const key = 'summaries_' + user.id;
  const [saved, setSaved] = useState(() => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } });
  const [fileName, setFileName] = useState('');
  const [txt, setTxt] = useState('');
  const [st, setSt] = useState('exam');
  const [err, setErr] = useState('');
  const [cur, setCur] = useState(null);
  const [open, setOpen] = useState(null);

  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(saved)); } catch { /* storage full */ } }, [saved]);

  const onFile = async f => {
    if (!f) return;
    if (/\.(txt|md)$/i.test(f.name) || f.type === 'text/plain') {
      setTxt(await f.text());
      setFileName(f.name);
      setErr('');
    } else {
      setErr('Offline mode can only read .txt/.md files. For a PDF or photo of notes, copy the text and paste it below.');
    }
  };

  const run = () => {
    if (!txt.trim()) { setErr('Upload a .txt/.md file or paste some notes first.'); return; }
    setErr('');
    setCur({
      id: uid(),
      title: fileName ? fileName.replace(/\.[^.]+$/, '') : (txt.trim().split('\n')[0].slice(0, 40) || 'My notes'),
      style: STYLES[st],
      summary: summarise(txt, st),
      mine: '',
      date: Date.now(),
    });
  };

  const save = () => { setSaved(s => [cur, ...s]); setOpen(cur.id); setCur(null); };
  const upd = (id, p) => setSaved(s => s.map(x => (x.id === id ? { ...x, ...p } : x)));
  const del = x => { if (confirm(`Delete "${x.title}"?`)) { setSaved(s => s.filter(y => y.id !== x.id)); setOpen(null); } };
  const dl = x => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([`# ${x.title}\n\n${x.summary}\n\n## My notes\n\n${x.mine}`], { type: 'text/markdown' }));
    a.download = x.title.replace(/[^\w-]+/g, '_') + '.md';
    a.click();
  };
  const Mine = ({ v, on }) => (
    <div>
      <div className="text-xs text-slate-400 mb-1">My own notes (added by me)</div>
      <textarea className="inp h-28 resize-y" value={v} onChange={e => on(e.target.value)} placeholder="Add your own points, doubts or reminders…" />
    </div>
  );

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Notes summary</h1>
        <p className="text-sm text-slate-400">Paste your notes or upload a .txt/.md file. The built-in offline engine extracts the key sentences, definitions and probable viva questions — nothing is sent anywhere.</p>
      </div>
      <div className="card space-y-3">
        <label
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); onFile(e.dataTransfer.files[0]); }}
          className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-slate-400/50 p-5 cursor-pointer text-sm text-slate-400 hover:bg-white/50">
          <Upload size={20} />
          {fileName
            ? <span className="flex items-center gap-2 text-slate-200">{fileName}
                <button type="button" aria-label="Remove file" onClick={e => { e.preventDefault(); setFileName(''); setTxt(''); }}><X size={14} /></button>
              </span>
            : 'Drop a .txt / .md file of your notes, or click to browse'}
          <input hidden type="file" accept=".txt,.md" onChange={e => { onFile(e.target.files[0]); e.target.value = ''; }} />
        </label>
        <textarea className="inp h-32 resize-y" value={txt} onChange={e => setTxt(e.target.value)}
          placeholder="…or paste / type your own notes here" />
        <div className="flex flex-wrap gap-2 items-center">
          {Object.entries(STYLES).map(([k, l]) => (
            <button key={k} onClick={() => setSt(k)}
              className={`rounded-full px-3 py-1.5 text-sm border ${st === k ? 'bg-primary text-white border-primary' : 'bg-white/60 border-white'}`}>{l}</button>
          ))}
          <button className="btn ml-auto" onClick={run}><Sparkles size={15} />Summarise</button>
        </div>
        {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
      </div>

      {cur && (
        <div className="card space-y-3">
          <div className="flex gap-2">
            <input className="inp font-semibold" value={cur.title} onChange={e => setCur({ ...cur, title: e.target.value })} aria-label="Summary title" />
            <button className="btn" onClick={save}><Save size={15} />Save</button>
          </div>
          <div className="rounded-2xl bg-white/60 p-4"><Md>{cur.summary}</Md></div>
          <Mine v={cur.mine} on={v => setCur({ ...cur, mine: v })} />
        </div>
      )}

      <div className="space-y-2">
        <h2 className="font-semibold">Saved summaries ({saved.length})</h2>
        {saved.length === 0 && <p className="text-sm text-slate-400">Nothing saved yet. Summarise something and click Save.</p>}
        {saved.map(x => (
          <div key={x.id} className="card !p-4">
            <button className="w-full text-left flex items-center gap-3" onClick={() => setOpen(open === x.id ? null : x.id)}>
              <span className="flex-1 font-medium truncate">{x.title}</span>
              <span className="text-xs text-slate-400">{x.style} · {new Date(x.date).toLocaleDateString()}</span>
            </button>
            {open === x.id && (
              <div className="mt-3 space-y-3">
                <div className="rounded-2xl bg-white/60 p-4"><Md>{x.summary}</Md></div>
                <Mine v={x.mine} on={v => upd(x.id, { mine: v })} />
                <div className="flex gap-2">
                  <button className="btn2" onClick={() => dl(x)}><Download size={14} />Download</button>
                  <button className="btn2" onClick={() => del(x)}><Trash2 size={14} />Delete</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="text-xs text-slate-400">Saved summaries stay in this browser on this computer. Summaries are extracted from your own words — check important facts against your original notes.</p>
    </div>
  );
}
