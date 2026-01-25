-- ============================================================================
-- Migration: 10xCards Schema
-- ============================================================================
-- Description: Creates the core database schema for 10xCards application
-- Affected Tables: flashcards, generations, generation_error_logs
-- ============================================================================

-- ============================================================================
-- 1. CREATE TABLES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Table: generations
-- ----------------------------------------------------------------------------
create table public.generations (
  id bigserial primary key,
  user_id uuid not null references auth.users(id),
  model varchar not null,
  generated_count integer not null,
  accepted_unedited_count integer,
  accepted_edited_count integer,
  source_text_hash varchar not null,
  source_text_length integer not null check (source_text_length between 1000 and 10000),
  generation_duration integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.generations enable row level security;

-- ----------------------------------------------------------------------------
-- Table: flashcards
-- ----------------------------------------------------------------------------
create table public.flashcards (
  id bigserial primary key,
  front varchar(200) not null,
  back varchar(500) not null,
  source varchar not null check (source in ('ai-full', 'ai-edited', 'manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  generation_id bigint references public.generations(id) on delete set null,
  user_id uuid not null references auth.users(id)
);

alter table public.flashcards enable row level security;

-- ----------------------------------------------------------------------------
-- Table: generation_error_logs
-- ----------------------------------------------------------------------------
create table public.generation_error_logs (
  id bigserial primary key,
  user_id uuid not null references auth.users(id),
  model varchar not null,
  source_text_hash varchar not null,
  source_text_length integer not null check (source_text_length between 1000 and 10000),
  error_code varchar(100) not null,
  error_message text not null,
  created_at timestamptz not null default now()
);

alter table public.generation_error_logs enable row level security;

-- ============================================================================
-- 2. CREATE INDEXES
-- ============================================================================

create index idx_flashcards_user_id on public.flashcards(user_id);
create index idx_flashcards_generation_id on public.flashcards(generation_id);
create index idx_generations_user_id on public.generations(user_id);
create index idx_generation_error_logs_user_id on public.generation_error_logs(user_id);

-- ============================================================================
-- 3. CREATE FUNCTIONS
-- ============================================================================

create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ============================================================================
-- 4. CREATE TRIGGERS
-- ============================================================================

create trigger update_flashcards_updated_at
  before update on public.flashcards
  for each row
  execute function public.update_updated_at_column();

create trigger update_generations_updated_at
  before update on public.generations
  for each row
  execute function public.update_updated_at_column();

-- ============================================================================
-- 5. ROW-LEVEL SECURITY POLICIES
-- ============================================================================

-- ----------------------------------------------------------------------------
-- RLS Policies: flashcards table
-- ----------------------------------------------------------------------------

create policy "authenticated users can view own flashcards"
  on public.flashcards
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "authenticated users can insert own flashcards"
  on public.flashcards
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "authenticated users can update own flashcards"
  on public.flashcards
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "authenticated users can delete own flashcards"
  on public.flashcards
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- RLS Policies: generations table
-- ----------------------------------------------------------------------------

create policy "authenticated users can view own generations"
  on public.generations
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "authenticated users can insert own generations"
  on public.generations
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "authenticated users can update own generations"
  on public.generations
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "authenticated users can delete own generations"
  on public.generations
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- RLS Policies: generation_error_logs table
-- ----------------------------------------------------------------------------

create policy "authenticated users can view own error logs"
  on public.generation_error_logs
  for select
  to authenticated
  using (auth.uid() = user_id);

create policy "authenticated users can insert own error logs"
  on public.generation_error_logs
  for insert
  to authenticated
  with check (auth.uid() = user_id);

create policy "authenticated users can delete own error logs"
  on public.generation_error_logs
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
