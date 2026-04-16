-- ============================================================
-- LoopLens — Initial Database Schema
-- Migration: 001_initial_schema.sql
-- ============================================================

-- Enable pgvector for semantic similarity search
create extension if not exists vector;

-- ============================================================
-- TABLES
-- ============================================================

-- projects: one per user workspace
create table if not exists public.projects (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  name              text not null check (char_length(name) between 1 and 100),
  processing_status text not null default 'idle'
                      check (processing_status in ('idle', 'processing', 'done', 'error')),
  error_message     text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- feedback_items: raw feedback ingested per project
create table if not exists public.feedback_items (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  raw_text    text not null check (char_length(raw_text) between 1 and 2000),
  source      text not null default '',
  embedding   vector(1536),          -- text-embedding-3-small output
  created_at  timestamptz not null default now()
);

-- themes: GPT-4o clustered themes per project
create table if not exists public.themes (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  label       text not null,
  summary     text not null,
  source_ids  jsonb not null default '[]',   -- array of feedback_item IDs
  item_count  integer not null default 0,
  prd_snippet text,
  created_at  timestamptz not null default now()
);

-- ============================================================
-- INDEXES
-- ============================================================

-- Fast lookup of projects by owner
create index if not exists projects_user_id_idx
  on public.projects(user_id);

-- Fast lookup of feedback items by project
create index if not exists feedback_items_project_id_idx
  on public.feedback_items(project_id);

-- Partial index for finding items that still need embedding
create index if not exists feedback_items_needs_embedding_idx
  on public.feedback_items(project_id)
  where embedding is null;

-- Fast lookup of themes by project
create index if not exists themes_project_id_idx
  on public.themes(project_id);

-- pgvector HNSW index for approximate nearest-neighbor search
-- (cosine distance matches text-embedding-3-small best practice)
create index if not exists feedback_items_embedding_hnsw_idx
  on public.feedback_items
  using hnsw (embedding vector_cosine_ops)
  with (m = 16, ef_construction = 64);

-- ============================================================
-- AUTO-UPDATE updated_at ON PROJECTS
-- ============================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- ============================================================
-- HANDLE NEW USER — auto-create profile row (optional hook)
-- ============================================================

-- Inserts a row into public.profiles when a new auth.users entry is created.
-- Extend this table later for display names, avatars, billing tier, etc.
create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles       enable row level security;
alter table public.projects       enable row level security;
alter table public.feedback_items enable row level security;
alter table public.themes         enable row level security;

-- profiles: users can only see/edit their own profile
create policy "profiles: owner read"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles: owner update"
  on public.profiles for update
  using (auth.uid() = id);

-- projects: full CRUD for owning user only
create policy "projects: owner select"
  on public.projects for select
  using (auth.uid() = user_id);

create policy "projects: owner insert"
  on public.projects for insert
  with check (auth.uid() = user_id);

create policy "projects: owner update"
  on public.projects for update
  using (auth.uid() = user_id);

create policy "projects: owner delete"
  on public.projects for delete
  using (auth.uid() = user_id);

-- feedback_items: accessible if user owns the parent project
create policy "feedback_items: owner select"
  on public.feedback_items for select
  using (
    exists (
      select 1 from public.projects p
      where p.id = feedback_items.project_id
        and p.user_id = auth.uid()
    )
  );

create policy "feedback_items: owner insert"
  on public.feedback_items for insert
  with check (
    exists (
      select 1 from public.projects p
      where p.id = feedback_items.project_id
        and p.user_id = auth.uid()
    )
  );

create policy "feedback_items: owner update"
  on public.feedback_items for update
  using (
    exists (
      select 1 from public.projects p
      where p.id = feedback_items.project_id
        and p.user_id = auth.uid()
    )
  );

create policy "feedback_items: owner delete"
  on public.feedback_items for delete
  using (
    exists (
      select 1 from public.projects p
      where p.id = feedback_items.project_id
        and p.user_id = auth.uid()
    )
  );

-- themes: accessible if user owns the parent project
create policy "themes: owner select"
  on public.themes for select
  using (
    exists (
      select 1 from public.projects p
      where p.id = themes.project_id
        and p.user_id = auth.uid()
    )
  );

create policy "themes: owner insert"
  on public.themes for insert
  with check (
    exists (
      select 1 from public.projects p
      where p.id = themes.project_id
        and p.user_id = auth.uid()
    )
  );

create policy "themes: owner update"
  on public.themes for update
  using (
    exists (
      select 1 from public.projects p
      where p.id = themes.project_id
        and p.user_id = auth.uid()
    )
  );

create policy "themes: owner delete"
  on public.themes for delete
  using (
    exists (
      select 1 from public.projects p
      where p.id = themes.project_id
        and p.user_id = auth.uid()
    )
  );

-- ============================================================
-- RPC: match_feedback — pgvector cosine similarity search
-- ============================================================
-- Returns feedback items for a project ordered by cosine similarity
-- to the provided query_embedding. Callable via supabase.rpc().
--
-- Returns: { id, raw_text, similarity }
-- ============================================================

create or replace function public.match_feedback(
  query_embedding  vector(1536),
  match_project_id uuid,
  match_count      int default 10
)
returns table (
  id         uuid,
  raw_text   text,
  similarity float
)
language sql stable
as $$
  select
    fi.id,
    fi.raw_text,
    1 - (fi.embedding <=> query_embedding) as similarity
  from public.feedback_items fi
  where
    fi.project_id = match_project_id
    and fi.embedding is not null
  order by fi.embedding <=> query_embedding
  limit match_count;
$$;

-- Grant execute to authenticated users (RLS on feedback_items still applies
-- within the function for the select, but granting here allows the RPC call)
grant execute on function public.match_feedback to authenticated;
