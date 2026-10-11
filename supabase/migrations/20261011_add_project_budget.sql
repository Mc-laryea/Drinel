-- Drinel: optional user-defined project budget in Ghana cedis.
-- Run this migration in the Supabase SQL Editor before creating projects with a budget.
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS budget_ghs numeric(12, 2);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'projects_budget_ghs_nonnegative'
      AND conrelid = 'public.projects'::regclass
  ) THEN
    ALTER TABLE public.projects
      ADD CONSTRAINT projects_budget_ghs_nonnegative
      CHECK (budget_ghs IS NULL OR budget_ghs >= 0);
  END IF;
END $$;
