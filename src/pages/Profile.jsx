import { useState } from 'react';
import { Upload, Github, Code2, Linkedin, Mail, RefreshCw, CheckCircle2, ExternalLink, Save } from 'lucide-react';
import ProfileExtras from '../components/ProfileExtras.jsx';
import { useAuth } from '../lib/auth.jsx';
import { parseResume } from '../lib/engine.js';

const T = x => (x && typeof x === 'object' ? Object.values(x).join(' – ') : String(x ?? ''));
const Open = ({ href, label }) => href
  ? <a href={href} target="_blank" rel="noreferrer" className="btn2 text-indigo-300"><ExternalLink size={14} />{label}</a>
  : null;
const Badge = ({ on }) => (
  <span className={`text-xs rounded px-2 py-0.5 ${on ? 'bg-ok/15 text-ok' : 'bg-line text-slate-400'}`}>
    {on ? 'Saved' : 'Not set'}
  </span>
);
const Sec = ({ I, t, on, children }) => (
  <div className="card space-y-3">
    <div className="flex items-center justify-between">
      <h3 className="flex items-center gap-2 font-medium"><I size={16} />{t}</h3>
      <Badge on={on} />
    </div>
    {children}
  </div>
);

export default function Profile() {
  const { profile, saveProfile } = useAuth();
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [paste, setPaste] = useState('');
  const [lcForm, setLcForm] = useState(() => ({ ...(profile?.leetcode_stats || {}) }));
  const r = profile?.parsed_resume_json;
  const repos = profile?.github_repos || null;
  const lc = profile?.leetcode_stats || null;

  const applyResumeText = async (text, name) => {
    if (!text || text.trim().length < 80) {
      setMsg('That resume text is too short to parse. Paste the full resume text (skills, projects, education sections).');
      return;
    }
    const parsed = parseResume(text);
    await saveProfile({ resume_name: name || 'Pasted resume', parsed_resume_json: parsed });
    setMsg(`Parsed "${name || 'pasted resume'}" locally — no data left this browser.`);
  };

  const resumeFile = async f => {
    if (!f) return;
    setBusy('resume'); setMsg('');
    try {
      if (/\.(txt|md)$/i.test(f.name) || f.type === 'text/plain') {
        await applyResumeText(await f.text(), f.name);
      } else {
        setMsg(`Offline mode cannot read ${f.name.split('.').pop().toUpperCase()} files. Export your resume as .txt (most editors: Save As → Plain Text), or copy-paste its text into the box below.`);
      }
    } catch (e) { setMsg(e.message); }
    setBusy('');
  };

  const syncGh = async () => {
    const username = (profile.github_username || '').trim();
    if (!username) { setMsg('Enter your GitHub username first, then sync.'); return; }
    setBusy('gh'); setMsg('');
    try {
      // Public GitHub API — no key or login required.
      const x = await fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100`);
      if (x.status === 404) throw new Error(`GitHub user "${username}" not found. Check the username.`);
      if (x.status === 403) throw new Error('GitHub rate limit reached for this network. Wait a while and sync again — your previously synced repos are still saved below.');
      if (!x.ok) throw new Error(`GitHub sync failed (HTTP ${x.status}).`);
      const data = await x.json();
      const slim = data.map(repo => ({ name: repo.name, language: repo.language, stargazers_count: repo.stargazers_count }));
      await saveProfile({ github_repos: slim, github_synced_at: new Date().toISOString() });
    } catch (e) {
      setMsg(e.message === 'Failed to fetch'
        ? 'Could not reach GitHub (you may be offline). Everything else in the app works offline; sync again when you have internet.'
        : e.message);
    }
    setBusy('');
  };

  const saveLc = async () => {
    const num = v => Math.max(0, parseInt(v, 10) || 0);
    const stats = {
      totalSolved: num(lcForm.totalSolved), easySolved: num(lcForm.easySolved),
      mediumSolved: num(lcForm.mediumSolved), hardSolved: num(lcForm.hardSolved),
      contestRating: num(lcForm.contestRating),
    };
    if (!stats.totalSolved) stats.totalSolved = stats.easySolved + stats.mediumSolved + stats.hardSolved;
    try {
      await saveProfile({ leetcode_stats: stats });
      setMsg('LeetCode stats saved locally.');
    } catch (e) { setMsg(e.message); }
  };

  const langs = repos && Object.entries(
    repos.reduce((a, x) => (x.language && (a[x.language] = (a[x.language] || 0) + 1), a), {})
  ).sort((a, b) => b[1] - a[1]).slice(0, 4);

  const In = ({ k, p }) => (
    <input className="inp font-mono" placeholder={p} defaultValue={profile?.[k] || ''}
      onBlur={e => saveProfile({ [k]: e.target.value }).catch(ex => setMsg(ex.message))} />
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{profile?.full_name || 'Your profile'}</h1>
        <p className="font-mono text-sm text-slate-400">{profile?.usn} · {profile?.branch} · Sem {profile?.semester}</p>
      </div>
      <ProfileExtras />

      <div className="card space-y-4">
        <h2 className="font-medium">Resume & skill parser</h2>
        <p className="text-xs text-slate-400">Parsed entirely on this device by the built-in offline engine: skills are matched against a dictionary, sections are detected from headings, and the score is a heuristic checklist — not a live AI judgement.</p>
        <label
          onDragOver={e => e.preventDefault()}
          onDrop={e => { e.preventDefault(); resumeFile(e.dataTransfer.files[0]); }}
          className="flex flex-col items-center gap-2 border border-dashed border-line rounded-lg p-6 cursor-pointer hover:border-primary text-sm text-slate-400">
          <Upload />{busy === 'resume' ? 'Parsing…' : 'Drop a .txt / .md resume or click to browse'}
          <input type="file" hidden accept=".txt,.md" onChange={e => { resumeFile(e.target.files[0]); e.target.value = ''; }} />
        </label>
        <textarea className="inp h-28 resize-y" value={paste} onChange={e => setPaste(e.target.value)}
          placeholder="…or paste your resume text here (works for PDF/DOCX resumes too — copy the text out of them)" />
        <button className="btn2" disabled={!paste.trim()} onClick={() => applyResumeText(paste, 'Pasted resume').catch(e => setMsg(e.message))}>
          Parse pasted resume
        </button>
        {msg && <p className="text-sm text-exam">{msg}</p>}
        {r && (
          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2 space-y-3 text-sm">
              {[['Technical skills', 'skills'], ['Projects', 'projects'], ['Internships', 'internships'], ['Education', 'education']].map(([l, k]) => (
                <div key={k}>
                  <div className="text-xs text-slate-400">{l}</div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {[].concat(r[k] || []).length
                      ? [].concat(r[k] || []).map((x, i) => <span key={i} className="bg-bg border border-line rounded px-2 py-0.5 text-xs">{T(x)}</span>)
                      : <span className="text-xs text-slate-400">None detected — check the section heading in your resume.</span>}
                  </div>
                </div>
              ))}
            </div>
            <div>
              <div className="font-mono text-4xl text-ok">{T(r.ats_score)}</div>
              <div className="text-xs text-slate-400 mb-2">ATS & placement readiness (heuristic)</div>
              <ul className="text-xs space-y-1 list-disc pl-4">
                {[].concat(r.tips || []).map((t, i) => <li key={i}>{T(t)}</li>)}
              </ul>
            </div>
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Sec I={Github} t="GitHub" on={!!profile?.github_username}>
          <In k="github_username" p="username" />
          <div className="flex flex-wrap gap-2">
            <Open label="Open GitHub profile" href={profile?.github_username && `https://github.com/${profile.github_username.trim()}`} />
            <button className="btn2" onClick={syncGh}><RefreshCw size={14} />{busy === 'gh' ? 'Syncing…' : 'Sync repos'}</button>
          </div>
          <p className="text-xs text-slate-400">Uses GitHub's public API (no key needed). Syncing needs internet; synced repos are then saved locally.</p>
          {repos && (
            <div className="text-sm">
              <div className="font-mono text-ok">{repos.length} repos · {repos.reduce((s, x) => s + (x.stargazers_count || 0), 0)} stars</div>
              <div className="text-slate-400">Top languages: {langs.map(l => l[0]).join(', ') || '—'}</div>
              <div className="text-slate-400 truncate">{repos.slice(0, 5).map(x => x.name).join(' · ')}</div>
            </div>
          )}
        </Sec>

        <Sec I={Code2} t="LeetCode" on={!!profile?.leetcode_username}>
          <In k="leetcode_username" p="username" />
          <Open label="Open LeetCode profile" href={profile?.leetcode_username && `https://leetcode.com/u/${profile.leetcode_username.trim()}/`} />
          <p className="text-xs text-slate-400">LeetCode has no official public stats API, so enter your numbers once — they are saved locally and used for context.</p>
          <div className="grid grid-cols-3 gap-2">
            {[['easySolved', 'Easy'], ['mediumSolved', 'Medium'], ['hardSolved', 'Hard'], ['totalSolved', 'Total (auto)'], ['contestRating', 'Contest rating']].map(([k, l]) => (
              <label key={k} className="block text-xs text-slate-400">{l}
                <input type="number" min="0" className="inp mt-1 font-mono" value={lcForm[k] ?? ''}
                  onChange={e => setLcForm({ ...lcForm, [k]: e.target.value })} />
              </label>
            ))}
          </div>
          <button className="btn2" onClick={saveLc}><Save size={14} />Save stats</button>
          {lc && (
            <div className="font-mono text-sm">
              <span className="text-ok">{lc.totalSolved} solved</span> · E {lc.easySolved} / M {lc.mediumSolved} / H {lc.hardSolved}
              {lc.contestRating ? <> · rating {lc.contestRating}</> : null}
            </div>
          )}
        </Sec>

        <Sec I={Linkedin} t="LinkedIn" on={!!profile?.linkedin_url}>
          <In k="linkedin_url" p="https://linkedin.com/in/…" />
          <Open label="Open LinkedIn profile" href={profile?.linkedin_url && (/^https?:/.test(profile.linkedin_url.trim()) ? profile.linkedin_url.trim() : `https://${profile.linkedin_url.trim()}`)} />
          <p className="text-xs text-slate-400">LinkedIn has no public API, so only the profile URL is stored.</p>
        </Sec>

        <Sec I={Mail} t="Student email" on={!!profile?.email}>
          <In k="email" p="you@university.edu" />
          <Open label="Open my inbox" href={profile?.email && `https://mail.google.com/mail/u/?authuser=${encodeURIComponent(profile.email)}`} />
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <CheckCircle2 size={12} />Stored locally with your profile; no mail is sent by this app.
          </p>
        </Sec>
      </div>
    </div>
  );
}
