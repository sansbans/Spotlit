-- Spotlit community backend (Supabase / Postgres).
-- Mirrors src/community/store.ts so the device-local store can be swapped for this.
-- Private tracking data (daily logs, notes, timelapse photos) never leaves the device;
-- only what a member explicitly shares lives here.

create extension if not exists "pgcrypto";

-- ── Profiles ────────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9._]{3,24}$'),
  avatar_color text not null default '#C8956A',
  vitiligo_type text not null default 'unsure'
    check (vitiligo_type in ('non-segmental','segmental','focal','acrofacial','universal','unsure')),
  skin_tone smallint check (skin_tone between 1 and 6),
  years_with_vitiligo smallint check (years_with_vitiligo between 0 and 99),
  bio text not null default '' check (char_length(bio) <= 140),
  discoverable boolean not null default true,
  joined_at timestamptz not null default now()
);

-- ── Shared patch signatures (anonymised fingerprint used for matching) ──────
create table public.patch_signatures (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles on delete cascade,
  local_patch_id text not null,                 -- id of the patch on the owner's device
  label text not null,
  body_location text not null,
  side text check (side in ('left','right','both','center')),
  size text check (size in ('dot','coin','palm','large')),
  trend text check (trend in ('spreading','stable','repigmenting','unsure')),
  shape text check (shape in ('round','irregular','confetti','linear')),
  white_hair boolean,
  treatment text not null default '',
  days_tracked int not null default 0,
  updated_at timestamptz not null default now(),
  unique (owner_id, local_patch_id)
);
create index on public.patch_signatures (body_location, trend);

-- ── Posts, comments, reactions ──────────────────────────────────────────────
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('progress','win','question','hard-day')),
  body text not null check (char_length(body) between 3 and 1000),
  photo_path text,                              -- Supabase Storage path (bucket: post-photos)
  sensitive_photo boolean not null default true,
  signature_id uuid references public.patch_signatures on delete set null,
  day_number int,
  hidden boolean not null default false,        -- set by moderation
  created_at timestamptz not null default now()
);
create index on public.posts (created_at desc);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts on delete cascade,
  author_id uuid not null references public.profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);

create table public.reactions (
  post_id uuid not null references public.posts on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  kind text not null check (kind in ('me-too','strength','hopeful')),
  primary key (post_id, user_id, kind)
);

-- ── Connections, messages, safety ───────────────────────────────────────────
create table public.connections (
  user_id uuid not null references public.profiles on delete cascade,
  other_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, other_id),
  check (user_id <> other_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles on delete cascade,
  to_id uuid not null references public.profiles on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index on public.messages (least(from_id, to_id), greatest(from_id, to_id), created_at);

create table public.blocks (
  user_id uuid not null references public.profiles on delete cascade,
  blocked_id uuid not null references public.profiles on delete cascade,
  primary key (user_id, blocked_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles on delete cascade,
  post_id uuid references public.posts on delete cascade,
  member_id uuid references public.profiles on delete cascade,
  reason text not null default '',
  created_at timestamptz not null default now()
);

-- ── Row-level security ──────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.patch_signatures enable row level security;
alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.reactions enable row level security;
alter table public.connections enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;

create function public.is_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from blocks where (user_id = a and blocked_id = b) or (user_id = b and blocked_id = a));
$$;

-- Profiles: any signed-in member can read; you edit only your own.
create policy "profiles read" on public.profiles for select to authenticated
  using (not public.is_blocked(auth.uid(), id));
create policy "profiles write own" on public.profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- Signatures: readable when the owner is discoverable (or it's yours).
create policy "signatures read" on public.patch_signatures for select to authenticated
  using (owner_id = auth.uid() or (
    exists (select 1 from profiles p where p.id = owner_id and p.discoverable)
    and not public.is_blocked(auth.uid(), owner_id)));
create policy "signatures write own" on public.patch_signatures for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "posts read" on public.posts for select to authenticated
  using (author_id = auth.uid() or (not hidden and not public.is_blocked(auth.uid(), author_id)));
create policy "posts write own" on public.posts for insert to authenticated with check (author_id = auth.uid());
create policy "posts delete own" on public.posts for delete to authenticated using (author_id = auth.uid());

create policy "comments read" on public.comments for select to authenticated
  using (not public.is_blocked(auth.uid(), author_id));
create policy "comments write own" on public.comments for insert to authenticated with check (author_id = auth.uid());
create policy "comments delete own" on public.comments for delete to authenticated using (author_id = auth.uid());

create policy "reactions read" on public.reactions for select to authenticated using (true);
create policy "reactions write own" on public.reactions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "connections own" on public.connections for all to authenticated
  using (user_id = auth.uid() or other_id = auth.uid()) with check (user_id = auth.uid());

-- Messages: only the two participants, and never across a block.
create policy "messages read" on public.messages for select to authenticated
  using (auth.uid() in (from_id, to_id));
create policy "messages send" on public.messages for insert to authenticated
  with check (from_id = auth.uid() and not public.is_blocked(from_id, to_id));

create policy "blocks own" on public.blocks for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "reports create" on public.reports for insert to authenticated with check (reporter_id = auth.uid());

-- Auto-hide a post once 3 different members report it, pending human review.
create function public.auto_hide_reported() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.post_id is not null and
     (select count(distinct reporter_id) from reports where post_id = new.post_id) >= 3 then
    update posts set hidden = true where id = new.post_id;
  end if;
  return new;
end $$;
create trigger reports_auto_hide after insert on public.reports
  for each row execute function public.auto_hide_reported();
