import { useRef, useState } from 'react';
import Chat from '../components/Chat.jsx';
import { useAuth } from '../lib/auth.jsx';
import { makeInterview } from '../lib/engine.js';

const MODES = {
  project: 'Project deep-dive & viva',
  dsa: 'DSA & problem solving',
  core: 'Core CS subjects',
  hr: 'HR & behavioral',
};

export default function Interview() {
  const { profile } = useAuth();
  const [mode, setMode] = useState('project');
  const [seed, setSeed] = useState(null);
  const sessionRef = useRef(null);

  const start = () => {
    sessionRef.current = makeInterview(mode, profile);
    setSeed({ text: 'Start the interview.' });
  };

  const respond = text => {
    if (!sessionRef.current) sessionRef.current = makeInterview(mode, profile);
    if (/^start the interview/i.test(text.trim())) return sessionRef.current.start();
    return sessionRef.current.answer(text);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Mock interview</h1>
      <p className="text-sm text-slate-400">Built-in question banks with instant offline scoring — technical accuracy, clarity and depth, plus an ideal answer for every question. Project mode personalises questions from your profile skills and projects.</p>
      <div className="flex flex-wrap gap-2">
        {Object.entries(MODES).map(([k, label]) => (
          <button key={k} onClick={() => { setMode(k); sessionRef.current = null; }}
            className={`rounded-md px-3 py-1.5 text-sm border ${mode === k ? 'border-primary bg-primary/15 text-indigo-300' : 'border-line hover:bg-line'}`}>
            {label}
          </button>
        ))}
      </div>
      <Chat
        key={mode}
        respond={respond}
        seed={seed}
        onSeedUsed={() => setSeed(null)}
        onClear={() => { sessionRef.current = null; }}
        greeting={`Hello ${(profile?.full_name || '').split(' ')[0] || 'there'}! Pick a mode above and press Start interview when you're ready. I'll ask one question at a time and score each answer.`}
        placeholder="Type your answer…"
      />
      <button className="btn" onClick={start}>Start interview</button>
    </div>
  );
}
