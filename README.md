# ELEVIQ – AI Interview & Student Portal (fully offline, no API key)

React (Vite) · Tailwind v3 · Lucide · **built-in offline knowledge engine**

This project needs **no API key, no backend and no environment variables**.
All of its "intelligence" is baked into the bundle itself
(`src/lib/engine.js`): a hand-written knowledge base, interview question
banks with heuristic scoring, a quiz bank, an extractive summariser, a
resume parser and an offline code reviewer. It is not a live AI model and
it never calls an external AI service — so it keeps working with the
internet switched off, and no user data ever leaves the browser.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
```

That's all — there is no `.env` file to create.

## Deploy it (Render)

Live site: https://ai-interview-student-portal.onrender.com

Render builds this repo as a static site:

```bash
npm ci && npm run build   # build command; outputs dist/
```

Publish directory: `dist/`. No environment variables are needed on
Render — remove any old `VITE_*` variables from the service settings.
The build uses a relative base (`base: './'`) and hash-based routing, so
it also works from any other static host or sub-path with no server
rewrites.

## How each feature works without keys

| Feature | Offline implementation |
|---|---|
| Accounts | Sign up / sign in stored in `localStorage`; passwords kept only as salted SHA-256 hashes. 1-click demo login included. |
| Profile, photo, documents | Stored per user in `localStorage` as data URLs (max 1.5 MB/file, ~5 MB total browser storage). |
| Mock interview | Built-in banks for Project / DSA / Core CS / HR. Answers are scored heuristically (keyword coverage vs the ideal answer, length, structure/STAR signals) with technical/clarity/depth scores and an ideal answer. Project mode personalises from your profile skills/projects. |
| Exam assistant | Built-in knowledge base (OS, DBMS, networks, OOP, DSA, DAA, Java/Python). Paste a paper and "Solve all" answers each matched question; unmatched questions are flagged honestly with study guidance instead of a guessed answer. |
| Notes summary | Extractive summarisation of your own text: key sentences, definitions, probable viva questions, checklist. |
| Core quiz | Built-in bank of 72 MCQs (OS, DBMS, CN, OOP, DSA, aptitude). The daily set is chosen deterministically from the date — same for everyone that day, different tomorrow. |
| Daily challenge | Built-in DSA problem set with a heuristic offline code review (structure/data-structure/edge-case checks). It does not execute your code. |
| Resume parser | Parses pasted text or a `.txt`/`.md` resume locally: skill dictionary, section detection, heuristic ATS-style score and tips. PDF/DOCX: copy the text out and paste it. |
| GitHub | Optional sync via GitHub's **public** API (no key/login). Needs internet only for the sync itself; results are cached locally. |
| LeetCode | No official public stats API, so stats are entered manually once and saved locally. LinkedIn is URL-only. |
| To-do / Notes | Local per user, as before. |

## Limitations to know

- Data lives in one browser on one device. Clearing site data deletes
  accounts and everything saved; there is no cross-device sync or password
  recovery.
- The knowledge base is finite. Topics outside it get an honest "no
  built-in answer" message rather than a fabricated one. To extend it, add
  entries to `KB`, `INTERVIEW_BANKS` or `QUIZ_BANK` in `src/lib/engine.js`
  and rebuild — that is how this app is "trained".
- Scores (interview, resume, code review) are heuristics for practice
  feedback, not authoritative judgements.
- File uploads are limited by browser storage (~5 MB total).

## Project structure

```
src/lib/engine.js   built-in offline knowledge engine (KB, banks, scoring)
src/lib/auth.jsx    local accounts + per-user profile storage
src/lib/files.jsx   local file/photo helpers (data URLs)
src/pages/          Profile, Exam, Interview, Todo, Notes, Summary, Daily, Quiz
```
