create table if not exists public.user_ledgers (
  user_id uuid primary key references auth.users (id) on delete cascade,
  ledger jsonb not null default '{"salary":0,"categories":[],"transactions":[]}'::jsonb,
  updated_at timestamptz not null default now()
);

grant select, insert, update on public.user_ledgers to authenticated;

alter table public.user_ledgers enable row level security;

drop policy if exists "Users can read their own ledger" on public.user_ledgers;
create policy "Users can read their own ledger"
  on public.user_ledgers for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create their own ledger" on public.user_ledgers;
create policy "Users can create their own ledger"
  on public.user_ledgers for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update their own ledger" on public.user_ledgers;
create policy "Users can update their own ledger"
  on public.user_ledgers for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
