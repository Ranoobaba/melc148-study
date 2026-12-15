create table if not exists public.progress (
  user_id text not null default (auth.jwt() ->> 'sub'),
  question_id text not null,
  result text not null check (result in ('c', 'w')),
  attempts integer not null check (attempts >= 0),
  wrong integer not null check (wrong >= 0),
  streak integer not null check (streak >= 0),
  seen_at timestamptz not null,
  primary key (user_id, question_id)
);

alter table public.progress enable row level security;

drop policy if exists "Read own progress" on public.progress;
create policy "Read own progress" on public.progress
  for select to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id);

drop policy if exists "Add own progress" on public.progress;
create policy "Add own progress" on public.progress
  for insert to authenticated
  with check ((select auth.jwt() ->> 'sub') = user_id);

drop policy if exists "Change own progress" on public.progress;
create policy "Change own progress" on public.progress
  for update to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id)
  with check ((select auth.jwt() ->> 'sub') = user_id);

drop policy if exists "Remove own progress" on public.progress;
create policy "Remove own progress" on public.progress
  for delete to authenticated
  using ((select auth.jwt() ->> 'sub') = user_id);

revoke all on public.progress from anon;
grant select, insert, update, delete on public.progress to authenticated;
