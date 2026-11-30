-- ============================================================
-- ACTA 2026 Invitation Generator — Supabase Schema
-- Project: letter (yyzsvmmumbanhkaxerjr.supabase.co)
-- ============================================================

create extension if not exists pgcrypto;

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  recipient_honorific text not null default '',
  recipient_name text not null default '',
  recipient_full text not null,
  inviter_role text not null default 'lãnh đạo',
  inviter_name text not null default '',
  action_type text not null default 'download'
    check (action_type in ('download', 'copy', 'batch_zip')),
  created_at timestamptz not null default now()
);

create index if not exists idx_invitations_created_at
  on public.invitations (created_at desc);

create index if not exists idx_invitations_inviter_name
  on public.invitations (inviter_name);

alter table public.invitations enable row level security;

-- Public read / insert / delete policies for the ACTA leader generator tool
drop policy if exists "Allow public read invitations" on public.invitations;
create policy "Allow public read invitations"
  on public.invitations
  for select
  using (true);

drop policy if exists "Allow public insert invitations" on public.invitations;
create policy "Allow public insert invitations"
  on public.invitations
  for insert
  with check (true);

drop policy if exists "Allow public delete invitations" on public.invitations;
create policy "Allow public delete invitations"
  on public.invitations
  for delete
  using (true);
