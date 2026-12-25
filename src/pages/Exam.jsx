import { useState } from 'react';
import { FileUp, ListChecks, FileText } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import Chat from '../components/Chat.jsx';
import { SAMPLE_PAPER } from '../lib/demo.js';
import { examAnswer, solvePaper, solveSelected, KB_TOPICS } from '../lib/engine.js';

export default function Exam() {
  const { profile } = useAuth();
  const name = (profile?.full_name || '').split(' ')[0] || 'there';
  const [strict, setStrict] = useState(true);
  const [paper, setPaper] = useState('');
  const [seed, setSeed] = useState(null);
  const [n, setN] = useState('');
  const [err, setErr] = useState('');

  // Seed messages carry a marker so the chat responder knows whether to
  // solve a whole paper, one question, or answer a free-form question.
  const respond = text => {
    if (text.startsWith('__SOLVE_ALL__')) return solvePaper(paper, { strict });
    if (text.startsWith('__SOLVE_ONE__')) return solveSelected(paper, text.slice('__SOLVE_ONE__'.length).trim());
    return examAnswer(text, { strict });
  };

  const onFile = async f => {
    if (!f) return;
    if (/\.(txt|md)$/i.test(f.name) || f.type === 'text/plain') {
      setPaper(await f.text());
      setErr('');
    } else {
      setErr('Offline mode can only read .txt/.md question papers. For a PDF or photo, copy the questions as text and paste them above.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-semibold">Exam assistant</h1>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={strict} onChange={e => setStrict(e.target.checked)} />
          <span className="text-exam">Strict exam syllabus mode</span>
        </label>
      </div>
      <div className="card space-y-3">
        <textarea className="inp font-mono h-28" value={paper} onChange={e => setPaper(e.target.value)} placeholder="Paste exam questions…" />
        <div className="flex flex-wrap gap-2 items-center">
          <label className="btn2 cursor-pointer">
            <FileUp size={14} />Upload .txt / .md paper
            <input hidden type="file" accept=".txt,.md" onChange={e => { onFile(e.target.files[0]); e.target.value = ''; }} />
          </label>
          <button className="btn2" onClick={() => { setPaper(SAMPLE_PAPER); setErr(''); }}>
            <FileText size={14} />Load sample paper
          </button>
          <button className="btn" disabled={!paper.trim()} onClick={() => setSeed({ text: '__SOLVE_ALL__ Solve all questions in the paper above' })}>
            <ListChecks size={14} />Solve all questions
          </button>
          <input className="inp w-32 font-mono" placeholder="e.g. Q.1(b)" value={n} onChange={e => setN(e.target.value)} />
          <button className="btn2" disabled={!n || !paper.trim()} onClick={() => setSeed({ text: `__SOLVE_ONE__ ${n}` })}>Solve selected</button>
        </div>
        {err && <p role="alert" className="text-sm text-exam">{err}</p>}
        <p className="text-xs text-slate-400">Answers come from a built-in offline knowledge base ({KB_TOPICS.length} topics: OS, DBMS, networks, OOP, DSA, DAA, Java/Python). Questions outside it are flagged honestly instead of guessed.</p>
      </div>
      <Chat
        respond={respond}
        seed={seed}
        onSeedUsed={() => setSeed(null)}
        greeting={`Hello ${name}, how can I assist you today? Ask me a topic like "Explain deadlock" or paste a paper above and press Solve all questions.`}
        placeholder="Ask about OS, DBMS, DAA, CN, OOP…"
      />
    </div>
  );
}
