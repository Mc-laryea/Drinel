-- Preserve existing project budgets as GHS while allowing a selected ISO 4217 currency.
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS budget_currency text NOT NULL DEFAULT 'GHS';

UPDATE public.projects
SET budget_currency = 'GHS'
WHERE budget_currency IS NULL OR btrim(budget_currency) = '';

ALTER TABLE public.projects
  DROP CONSTRAINT IF EXISTS projects_budget_currency_iso4217_check;

ALTER TABLE public.projects
  ADD CONSTRAINT projects_budget_currency_iso4217_check
  CHECK (budget_currency ~ '^[A-Z]{3}$');
