create schema if not exists devstart;

create table devstart.accounts (
  id uuid primary key default gen_random_uuid(),
  display_name text not null,
  created_at timestamptz not null default now(),
  preferences jsonb not null default '{}'::jsonb
);

create table devstart.projects (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references devstart.accounts(id),
  slug text not null unique,
  title text not null,
  description text not null default '',
  status text not null default 'draft' check (status in ('draft','online','paused')),
  entry_file text not null default 'index.html',
  current_version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb
);

create index projects_account_updated_idx on devstart.projects(account_id, updated_at desc);

create table devstart.versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references devstart.projects(id) on delete cascade,
  version_number integer not null,
  entry_file text not null default 'index.html',
  note text not null default '',
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  unique(project_id, version_number)
);

create table devstart.version_files (
  version_id uuid not null references devstart.versions(id) on delete cascade,
  path text not null,
  mime_type text not null,
  encoding text not null check (encoding in ('text','base64')),
  content text not null,
  size_bytes bigint not null default 0,
  primary key(version_id, path)
);

create table devstart.publication_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references devstart.projects(id) on delete cascade,
  version_id uuid references devstart.versions(id) on delete set null,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index publication_events_project_time_idx on devstart.publication_events(project_id, created_at desc);

create table devstart.templates (
  id uuid primary key default gen_random_uuid(),
  account_id uuid references devstart.accounts(id),
  title text not null,
  category text not null default 'general',
  content jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table devstart.drafts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null unique references devstart.projects(id) on delete cascade,
  files jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
