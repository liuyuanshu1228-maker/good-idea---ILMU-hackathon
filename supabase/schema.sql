-- P1 (Member 2): Lettuce Eat cloud sync. Run once in Supabase → SQL Editor → New query → Run.
-- Safe to run again. One row per user: their pantry and profile as JSON, the same shape the app keeps in localStorage.
-- Row Level Security: each signed-in user can only read and write their own row.

create table if not exists public.user_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  pantry     jsonb not null default '[]'::jsonb,
  profile    jsonb,
  updated_at timestamptz not null default now()
);

-- The server sets the time, so two phones with different clocks can't confuse "which copy is newer".
create or replace function public.touch_user_state() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists user_state_touch on public.user_state;
create trigger user_state_touch before insert or update on public.user_state
  for each row execute function public.touch_user_state();

alter table public.user_state enable row level security;

drop policy if exists "read own state"   on public.user_state;
drop policy if exists "insert own state" on public.user_state;
drop policy if exists "update own state" on public.user_state;
drop policy if exists "delete own state" on public.user_state;

create policy "read own state"   on public.user_state for select using (auth.uid() = user_id);
create policy "insert own state" on public.user_state for insert with check (auth.uid() = user_id);
create policy "update own state" on public.user_state for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "delete own state" on public.user_state for delete using (auth.uid() = user_id);
