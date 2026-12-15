-- Social planner: series, festivals, calendar, approvals and publish results.
create table if not exists social_series (
  id uuid primary key default gen_random_uuid(),
  topic text not null,
  audience text not null default 'beginners',
  language text not null default 'en',
  total_days integer not null check (total_days between 1 and 365),
  start_date date not null,
  video_length_seconds integer not null default 60,
  voice text not null default 'en_US-amy-medium',
  status text not null default 'draft'
    check (status in ('draft', 'active', 'completed', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists social_series_days (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references social_series(id) on delete cascade,
  day_index integer not null check (day_index > 0),
  title text not null,
  voiceover text not null,
  on_screen jsonb not null default '[]'::jsonb,
  storyboard jsonb not null default '{}'::jsonb,
  linkedin_caption text not null default '',
  social_caption text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'ready', 'scheduled', 'published', 'skipped')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (series_id, day_index)
);

create index if not exists social_series_days_series_idx
  on social_series_days (series_id, day_index);

create table if not exists social_festivals (
  id uuid primary key default gen_random_uuid(),
  festival_date date not null,
  name text not null,
  region text not null default 'India',
  greeting text not null default '',
  theme text not null default 'festival',
  hashtags text[] not null default '{}',
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (festival_date, name)
);

create table if not exists social_calendar (
  id uuid primary key default gen_random_uuid(),
  publish_date date not null,
  publish_time time not null default '09:00',
  kind text not null check (kind in ('series', 'festival', 'manual')),
  title text not null,
  series_id uuid references social_series(id) on delete set null,
  series_day_id uuid references social_series_days(id) on delete set null,
  festival_id uuid references social_festivals(id) on delete set null,
  platforms text[] not null default '{linkedin,instagram,facebook}',
  required_bots text[] not null default '{linkedin,video}',
  asset_kind text not null default 'image'
    check (asset_kind in ('image', 'video')),
  asset_path text,
  cover_path text,
  captions jsonb not null default '{}'::jsonb,
  storyboard jsonb not null default '{}'::jsonb,
  status text not null default 'planned'
    check (status in (
      'planned', 'script_ready', 'video_ready', 'pending_approval',
      'approved', 'rejected', 'published', 'failed', 'superseded'
    )),
  generation_started_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists social_calendar_date_idx
  on social_calendar (publish_date, publish_time);
create index if not exists social_calendar_status_idx
  on social_calendar (status);

create table if not exists social_approvals (
  id uuid primary key default gen_random_uuid(),
  calendar_id uuid not null references social_calendar(id) on delete cascade,
  bot text not null check (bot in ('linkedin', 'video')),
  chat_id text,
  message_id bigint,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  acted_by text,
  acted_at timestamptz,
  created_at timestamptz not null default now(),
  unique (calendar_id, bot)
);

create table if not exists social_publish_results (
  id uuid primary key default gen_random_uuid(),
  calendar_id uuid not null references social_calendar(id) on delete cascade,
  platform text not null,
  status text not null,
  external_id text,
  url text,
  error text,
  created_at timestamptz not null default now()
);

create index if not exists social_publish_results_calendar_idx
  on social_publish_results (calendar_id, created_at desc);

create table if not exists social_jobs (
  id uuid primary key default gen_random_uuid(),
  calendar_id uuid not null references social_calendar(id) on delete cascade,
  type text not null check (type in ('generate', 'review', 'publish')),
  run_at timestamptz not null,
  status text not null default 'pending'
    check (status in ('pending', 'running', 'done', 'failed', 'cancelled')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (calendar_id, type)
);

create index if not exists social_jobs_due_idx
  on social_jobs (status, run_at);

create table if not exists social_assets (
  id uuid primary key default gen_random_uuid(),
  calendar_id uuid not null references social_calendar(id) on delete cascade,
  kind text not null check (kind in ('image', 'cover', 'audio', 'video', 'storyboard')),
  path text not null,
  mime text,
  duration_seconds integer,
  status text not null default 'ready'
    check (status in ('pending', 'ready', 'failed')),
  created_at timestamptz not null default now()
);

create index if not exists social_assets_calendar_idx
  on social_assets (calendar_id, kind);

create table if not exists social_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
