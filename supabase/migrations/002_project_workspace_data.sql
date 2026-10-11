-- Persist Drinel engineering-workbench inputs and outputs per project.
-- Run this migration in the Supabase SQL Editor.

create table if not exists public.project_workspace_data (
  project_id uuid primary key references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.project_workspace_data enable row level security;

drop policy if exists "Users can read their own project workspace data" on public.project_workspace_data;
create policy "Users can read their own project workspace data"
  on public.project_workspace_data for select
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_workspace_data.project_id
        and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert their own project workspace data" on public.project_workspace_data;
create policy "Users can insert their own project workspace data"
  on public.project_workspace_data for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_workspace_data.project_id
        and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update their own project workspace data" on public.project_workspace_data;
create policy "Users can update their own project workspace data"
  on public.project_workspace_data for update
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_workspace_data.project_id
        and p.user_id = auth.uid()
    )
  )
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_workspace_data.project_id
        and p.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete their own project workspace data" on public.project_workspace_data;
create policy "Users can delete their own project workspace data"
  on public.project_workspace_data for delete
  using (
    auth.uid() = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_workspace_data.project_id
        and p.user_id = auth.uid()
    )
  );

create index if not exists project_workspace_data_user_id_idx
  on public.project_workspace_data(user_id);
