# ELEVIQ – AI Interview & Student Portal (With API Key)

**Repository description:** ELEVIQ – AI Interview & Student Portal (With API Key): original version powered by Google Gemini API + Supabase. Requires your own Gemini API key and Supabase project (see .env.example).

**Companion version (without API key, main branch):** "ELEVIQ – AI Interview & Student Portal (Without API Key): mock interviews, exam assistant, notes summary, daily coding challenge, core quiz, to-do and resume ATS — fully offline built-in engine, no API keys needed. Live: https://ai-interview-student-portal.onrender.com"


> **This is the WITH-API-KEY version.** It requires a Google Gemini API key and a Supabase project (see Setup below).
> For the version that runs with **no API keys at all** (offline knowledge engine, deployed on Render), see:
> https://github.com/swayam32chaturvedi-code/Ai-interview-Student-portal
> Live no-API site: https://ai-interview-student-portal.onrender.com

**Required environment variables** (copy `.env.example` to `.env` and fill in your own values — never commit real keys):
- `VITE_GEMINI_API_KEY` — Google Gemini API key (Google AI Studio)
- `VITE_SUPABASE_URL` — your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` — your Supabase anon/public key

---

# AI Interview Chatbot & Student Portal
React (Vite) · Tailwind v3 · Lucide · Supabase · Gemini `gemini-2.0-flash`

## Setup
```bash
npm install
cp .env.example .env        # add Supabase URL/anon key and Gemini key
npm run dev                 # http://localhost:5173
```
Tailwind v3 is preconfigured (`tailwind.config.js`, `postcss.config.js`, directives in `src/index.css`).

## Supabase
1. Create a project, open **SQL Editor**, run `supabase/schema.sql` (tables, RLS, private `resumes` bucket).
2. **Authentication → Providers**: enable Email, GitHub, Google; add `http://localhost:5173/profile` as a redirect URL.

## Demo mode
Without `.env`, click **1-Click Demo Student Login**. Profile, GitHub/LeetCode stats and a sample Gemini reply are pre-populated; add a Gemini key for live answers.

## Notes
- Gemini key is client-side (`VITE_`) – fine for local use; proxy through an edge function before deploying publicly.
- Resume parsing sends PDFs inline to Gemini; DOCX is stored but Gemini cannot read it inline, so export to PDF for parsing.
- LeetCode stats use a community API (`leetcode-stats-api.herokuapp.com`); LinkedIn has no public API, so only the URL is stored.
