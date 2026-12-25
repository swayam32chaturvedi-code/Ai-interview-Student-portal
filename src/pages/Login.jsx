import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useAuth } from '../lib/auth.jsx';

const F = ({ k, l, t = 'text', m, set }) => (
  <label className="block text-xs text-slate-400">{l}
    <input required type={t} className={`inp mt-1 ${m ? 'font-mono' : ''}`} onChange={set(k)} />
  </label>
);

export default function Login() {
  const { user, demo, signIn, signUp } = useAuth();
  const [up, setUp] = useState(false);
  const [f, setF] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/profile" replace />;
  const set = k => e => setF(p => ({ ...p, [k]: e.target.value }));

  const submit = async e => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (up) await signUp(f);
      else await signIn(f);
    } catch (ex) {
      setErr(ex.message);
    }
    setBusy(false);
  };

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <form onSubmit={submit} className="card w-full max-w-md space-y-3">
        <div className="flex items-center gap-3">
          <img src="favicon.svg" alt="" className="w-12 h-12" />
          <span className="text-2xl font-bold tracking-wide">ELEVIQ</span>
        </div>
        <h1 className="text-xl font-semibold">{up ? 'Create your student account' : 'Sign in to your workspace'}</h1>
        <p className="text-sm text-slate-400">Practice interviews and solve exam papers. Everything works offline — no API key, and your account and data stay in this browser.</p>
        {up && (
          <>
            <F set={set} k="name" l="Full name" />
            <F set={set} k="usn" l="USN / Roll number" m />
            <div className="grid grid-cols-2 gap-2">
              <F set={set} k="branch" l="Branch" />
              <F set={set} k="sem" l="Semester" />
            </div>
          </>
        )}
        <F set={set} k="email" l="University email" t="email" />
        <F set={set} k="password" l="Password" t="password" />
        {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? 'Please wait…' : up ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="btn2 w-full border-ok text-ok" onClick={demo}>
          <Zap size={16} />1-Click Demo Student Login
        </button>
        <button type="button" className="text-sm text-indigo-300 underline" onClick={() => { setUp(!up); setErr(''); }}>
          {up ? 'Have an account? Sign in' : 'New here? Create an account'}
        </button>
        <p className="text-xs text-slate-400">Accounts are local to this browser/device. Clearing browser data removes them, and the same account will not exist on another device.</p>
      </form>
    </div>
  );
}
