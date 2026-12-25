import { createContext, useContext, useEffect, useState } from 'react';
import { DEMO_USER, DEMO_PROFILE } from './demo.js';

// Local-only accounts. Users, sessions and profiles live in this browser's
// localStorage — nothing is sent anywhere and no API key is needed.
// Passwords are stored only as a salted SHA-256 hash, never in plaintext.
const USERS_KEY = 'eleviq_users_v1';
const SESSION_KEY = 'eleviq_session_v1';
const profileKey = id => 'eleviq_profile_' + id;

const Ctx = createContext();
export const useAuth = () => useContext(Ctx);

function readUsers() {
  try { return JSON.parse(localStorage.getItem(USERS_KEY) || '[]'); } catch { return []; }
}
async function hashPassword(salt, password) {
  const data = new TextEncoder().encode(salt + ':' + password);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function loadProfile(id, fallback) {
  try { return JSON.parse(localStorage.getItem(profileKey(id)) || 'null') || fallback; }
  catch { return fallback; }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const startSession = (u, fallbackProfile) => {
    localStorage.setItem(SESSION_KEY, u.id);
    setUser(u);
    setProfile(loadProfile(u.id, fallbackProfile));
  };

  useEffect(() => {
    const id = localStorage.getItem(SESSION_KEY);
    if (id === 'demo') {
      setUser(DEMO_USER);
      setProfile(loadProfile('demo', DEMO_PROFILE));
    } else if (id) {
      const found = readUsers().find(u => u.id === id);
      if (found) {
        setUser({ id: found.id, email: found.email });
        setProfile(loadProfile(found.id, { email: found.email }));
      }
    }
    setLoading(false);
  }, []);

  const signUp = async ({ name, usn, branch, sem, email, password }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !password) throw new Error('Enter an email and a password.');
    if (password.length < 6) throw new Error('Password must be at least 6 characters.');
    const users = readUsers();
    if (users.some(u => u.email === cleanEmail)) {
      throw new Error('An account with this email already exists in this browser. Sign in instead.');
    }
    const salt = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
    const id = 'u_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
    const record = { id, email: cleanEmail, salt, passHash: await hashPassword(salt, password) };
    try { localStorage.setItem(USERS_KEY, JSON.stringify([...users, record])); }
    catch { throw new Error('Browser storage is full, so the account could not be saved.'); }
    const initial = { full_name: name || '', usn: usn || '', branch: branch || '', semester: sem || '', email: cleanEmail };
    try { localStorage.setItem(profileKey(id), JSON.stringify(initial)); } catch { /* can fill in later */ }
    startSession({ id, email: cleanEmail }, initial);
  };

  const signIn = async ({ email, password }) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const found = readUsers().find(u => u.email === cleanEmail);
    if (!found) throw new Error('No account with this email in this browser. Create an account first, or use the demo login.');
    if ((await hashPassword(found.salt, password || '')) !== found.passHash) {
      throw new Error('Incorrect password for this account.');
    }
    startSession({ id: found.id, email: found.email }, { email: found.email });
  };

  const demo = () => startSession(DEMO_USER, DEMO_PROFILE);

  const signOut = () => {
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
    setProfile(null);
  };

  const saveProfile = async patch => {
    const next = { ...profile, ...patch, updated_at: new Date().toISOString() };
    try {
      localStorage.setItem(profileKey(user.id), JSON.stringify(next));
    } catch {
      throw new Error('Browser storage is full (about 5 MB total). Delete a document or use smaller files, then try again.');
    }
    setProfile(next);
    return next;
  };

  return (
    <Ctx.Provider value={{ user, profile, loading, demo, signIn, signUp, signOut, saveProfile }}>
      {children}
    </Ctx.Provider>
  );
}
