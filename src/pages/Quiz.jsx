import { useState, useEffect } from 'react';
import { Brain, Check, Search, ArrowLeft } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';
import { dailyQuiz, practiceQuiz, QUIZ_SUBJECTS, QUIZ_TOTAL } from '../lib/engine.js';

const SUG = [...QUIZ_SUBJECTS, 'Java', 'SQL'];

export default function Quiz() {
  const { user } = useAuth();
  const lk = 'quiz_' + user.id;
  const today = new Date().toLocaleDateString('en-CA');
  const [rows, setRows] = useState([]);
  const [cur, setCur] = useState(null);
  const [ans, setAns] = useState({});
  const [done, setDone] = useState(false);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    try {
      const r = JSON.parse(localStorage.getItem(lk) || '[]');
      setRows(r);
      const t = r.find(x => x.day === today);
      if (t) { setCur({ mode: 'daily', qs: t.questions }); setAns(t.answers || {}); setDone(true); }
    } catch { /* fresh start */ }
  }, []);

  const startDaily = () => {
    setErr(''); setNote('');
    setCur({ mode: 'daily', qs: dailyQuiz(today) });
    setAns({});
    setDone(false);
  };

  const practice = t => {
    t = (t || search).trim().slice(0, 60);
    if (t.length < 2) { setErr('Type a subject or topic to search.'); return; }
    setSearch(t); setErr('');
    const { qs, note: n } = practiceQuiz(t, today);
    if (!qs.length) { setErr(n); return; }
    setNote(n);
    setCur({ mode: 'practice', topic: t, qs });
    setAns({});
    setDone(false);
  };

  const back = () => {
    setErr(''); setNote('');
    const t = rows.find(r => r.day === today);
    if (t) { setCur({ mode: 'daily', qs: t.questions }); setAns(t.answers || {}); setDone(true); }
    else { setCur(null); setAns({}); setDone(false); }
  };

  const submit = () => {
    if (cur.mode === 'practice') { setDone(true); return; }
    const score = cur.qs.filter((x, i) => ans[i] === x.answer).length;
    const row = { day: today, score, total: cur.qs.length, questions: cur.qs, answers: ans };
    const next = [row, ...rows.filter(r => r.day !== today)];
    try { localStorage.setItem(lk, JSON.stringify(next)); } catch { setErr('Browser storage is full, so this result could not be saved.'); }
    setRows(next);
    setDone(true);
  };

  const days = new Set(rows.map(r => r.day));
  let streak = 0;
  const d = new Date();
  if (!days.has(d.toLocaleDateString('en-CA'))) d.setDate(d.getDate() - 1);
  while (days.has(d.toLocaleDateString('en-CA'))) { streak++; d.setDate(d.getDate() - 1); }
  const tot = rows.reduce((s, r) => s + (r.total || 0), 0);
  const sc = rows.reduce((s, r) => s + (r.score || 0), 0);
  const by = {};
  rows.forEach(r => r.questions?.forEach((q, i) => {
    const s = by[q.subject] || (by[q.subject] = { c: 0, t: 0 });
    s.t++;
    if (r.answers?.[i] === q.answer) s.c++;
  }));
  const todayRow = rows.find(r => r.day === today);
  const score = cur ? cur.qs.filter((x, i) => ans[i] === x.answer).length : 0;

  return (
    <div className="space-y-5 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold">Core subject quiz</h1>
        <p className="text-sm text-slate-400">A daily set from the built-in question bank ({QUIZ_TOTAL} questions, works offline), or search a subject for practice questions.</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[['Streak', streak + ' 🔥'], ['Daily quizzes', rows.length], ['Average', tot ? Math.round(sc / tot * 100) + '%' : '–'], ['Today', todayRow ? `${todayRow.score}/${todayRow.total}` : 'Open']].map(([l, v]) => (
          <div key={l} className="card !p-4"><div className="font-mono text-xl">{v}</div><div className="text-xs text-slate-400">{l}</div></div>
        ))}
      </div>

      <div className="card space-y-3">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-3 text-slate-400" />
            <input className="inp !pl-9" value={search} onChange={e => setSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && practice()}
              placeholder="Search a subject, e.g. Operating Systems, Java, Aptitude" />
          </div>
          <button className="btn" onClick={() => practice()}><Search size={15} />Practice</button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SUG.map(s => <button key={s} className="btn2 !py-1 !px-3 text-xs" onClick={() => practice(s)}>{s}</button>)}
        </div>
        <p className="text-xs text-slate-400">Practice quizzes are for learning and do not count towards your streak.</p>
      </div>

      {Object.keys(by).length > 0 && (
        <div className="card space-y-2">
          <h2 className="font-semibold text-sm">Daily quiz accuracy by subject</h2>
          {Object.entries(by).map(([k, v]) => {
            const p = Math.round(v.c / v.t * 100);
            return (
              <div key={k}>
                <div className="flex justify-between text-xs"><span>{k}</span><span className="font-mono">{p}% ({v.c}/{v.t})</span></div>
                <div className="h-2 rounded-full bg-white/70 overflow-hidden"><div className="h-full bg-primary" style={{ width: p + '%' }} /></div>
              </div>
            );
          })}
        </div>
      )}

      {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
      {note && <p className="text-sm text-exam">{note}</p>}

      {!cur && (
        <div className="card space-y-3 text-center">
          <Brain className="mx-auto" size={28} />
          <p className="text-sm">Today's quiz is the same 6 questions for every student — one each from {QUIZ_SUBJECTS.join(', ')} — picked deterministically from the built-in bank, so it changes every day with no server involved.</p>
          <button className="btn" onClick={startDaily}>Start today's quiz</button>
        </div>
      )}

      {cur && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <h2 className="font-semibold flex-1">{cur.mode === 'practice' ? `Practice: ${cur.topic}` : "Today's quiz"}</h2>
            {(cur.mode === 'practice' || !todayRow) && (
              <button className="btn2" onClick={back}><ArrowLeft size={14} />{cur.mode === 'practice' ? "Back to today's quiz" : 'Close'}</button>
            )}
          </div>
          {cur.qs.map((q, i) => (
            <div key={i} className="card space-y-3">
              <div className="flex items-center gap-2">
                <span className="text-xs rounded-full bg-white/70 px-3 py-1">{q.subject}</span>
                <span className="font-mono text-xs text-slate-400">Q{i + 1}/{cur.qs.length}</span>
              </div>
              <p className="text-sm font-medium">{q.q}</p>
              <div className="space-y-2">
                {q.options.map((o, j) => {
                  const sel = ans[i] === j, right = j === q.answer;
                  return (
                    <button key={j} disabled={done} onClick={() => setAns({ ...ans, [i]: j })}
                      className={`w-full text-left rounded-2xl border px-4 py-2 text-sm flex gap-3 items-center ${done ? (right ? 'border-ok bg-white/80' : sel ? 'border-red-400 bg-white/80' : 'border-white bg-white/50') : sel ? 'border-primary bg-white/90' : 'border-white bg-white/50 hover:bg-white/80'}`}>
                      <span className="font-mono text-slate-400">{'ABCD'[j]}</span>
                      <span className="flex-1">{o}</span>
                      {done && right && <Check size={15} className="text-ok" />}
                    </button>
                  );
                })}
              </div>
              {done && <p className="text-sm rounded-2xl bg-white/60 p-3"><b>{ans[i] === q.answer ? 'Correct. ' : 'Not quite. '}</b>{q.explain}</p>}
            </div>
          ))}
          {!done && (
            <button className="btn w-full" onClick={submit} disabled={Object.keys(ans).length < cur.qs.length}>
              Submit quiz ({Object.keys(ans).length}/{cur.qs.length} answered)
            </button>
          )}
          {done && (
            <div className="card text-center">
              <div className="font-mono text-3xl">{score}/{cur.qs.length}</div>
              <p className="text-sm text-slate-400">{cur.mode === 'practice' ? 'Search another subject above for more practice.' : 'Come back tomorrow for a new set.'}</p>
            </div>
          )}
        </div>
      )}
      <p className="text-xs text-slate-400">Questions come from the app's built-in bank and are saved with your results in this browser. Check anything surprising in your textbook.</p>
    </div>
  );
}
