create table if not exists student_profiles(id uuid primary key references auth.users on delete cascade,full_name text,usn text,email text,branch text,semester text,github_username text,leetcode_username text,linkedin_url text,resume_url text,parsed_resume_json jsonb,updated_at timestamptz default now());
create table if not exists chat_sessions(id uuid primary key default gen_random_uuid(),student_id uuid not null references student_profiles on delete cascade,mode text check(mode in('exam','interview')),title text,created_at timestamptz default now());
create table if not exists chat_messages(id uuid primary key default gen_random_uuid(),session_id uuid not null references chat_sessions on delete cascade,role text,content text,attachments_json jsonb,score_json jsonb,created_at timestamptz default now());
alter table student_profiles enable row level security;alter table chat_sessions enable row level security;alter table chat_messages enable row level security;
create policy "own profile" on student_profiles for all using(auth.uid()=id) with check(auth.uid()=id);
create policy "own sessions" on chat_sessions for all using(auth.uid()=student_id) with check(auth.uid()=student_id);
create policy "own messages" on chat_messages for all using(exists(select 1 from chat_sessions s where s.id=session_id and s.student_id=auth.uid())) with check(exists(select 1 from chat_sessions s where s.id=session_id and s.student_id=auth.uid()));
insert into storage.buckets(id,name,public) values('resumes','resumes',false) on conflict do nothing;
create policy "own resumes" on storage.objects for all using(bucket_id='resumes' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='resumes' and (storage.foldername(name))[1]=auth.uid()::text);
