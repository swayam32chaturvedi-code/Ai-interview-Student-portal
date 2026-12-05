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
