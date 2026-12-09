CREATE TABLE public.recurring_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  "categoryId" UUID,
  description VARCHAR(160) NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  type VARCHAR(10) NOT NULL CHECK (type IN ('INCOME','EXPENSE')),
  frequency VARCHAR(10) NOT NULL CHECK (frequency IN ('WEEKLY','MONTHLY','YEARLY')),
  interval INTEGER NOT NULL DEFAULT 1 CHECK (interval > 0),
  "startDate" DATE NOT NULL,
  "nextDate" DATE NOT NULL,
  "endDate" DATE,
  status VARCHAR(10) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','PAUSED','CANCELED','ENDED')),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT recurring_category_user_fkey FOREIGN KEY ("categoryId", "userId") REFERENCES public.categories(id, "userId") ON DELETE RESTRICT
);
CREATE INDEX recurring_user_status_next_idx ON public.recurring_rules("userId", status, "nextDate");

CREATE TABLE public.recurring_occurrences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "recurringRuleId" UUID NOT NULL REFERENCES public.recurring_rules(id) ON DELETE CASCADE,
  "scheduledDate" DATE NOT NULL,
  "transactionId" UUID UNIQUE,
  status VARCHAR(12) NOT NULL DEFAULT 'GENERATED',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT recurring_occurrence_rule_date_key UNIQUE ("recurringRuleId", "scheduledDate"),
  CONSTRAINT recurring_occurrence_transaction_fkey FOREIGN KEY ("transactionId") REFERENCES public.transactions(id) ON DELETE SET NULL
);
CREATE INDEX recurring_occurrences_rule_date_idx ON public.recurring_occurrences("recurringRuleId", "scheduledDate");

CREATE TABLE public.monthly_budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  "sectorId" UUID NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  year INTEGER NOT NULL CHECK (year BETWEEN 2000 AND 2200),
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT monthly_budget_sector_user_fkey FOREIGN KEY ("sectorId", "userId") REFERENCES public.sectors(id, "userId") ON DELETE RESTRICT,
  CONSTRAINT monthly_budget_user_sector_period_key UNIQUE ("userId", "sectorId", month, year)
);
CREATE INDEX monthly_budgets_user_period_idx ON public.monthly_budgets("userId", year, month);

ALTER TABLE public.recurring_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recurring_occurrences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_budgets ENABLE ROW LEVEL SECURITY;
CREATE POLICY recurring_rules_owner_all ON public.recurring_rules FOR ALL TO authenticated USING (auth.uid() = "userId") WITH CHECK (auth.uid() = "userId");
CREATE POLICY recurring_occurrences_owner_all ON public.recurring_occurrences FOR ALL TO authenticated USING (EXISTS (SELECT 1 FROM public.recurring_rules r WHERE r.id = "recurringRuleId" AND r."userId" = auth.uid())) WITH CHECK (EXISTS (SELECT 1 FROM public.recurring_rules r WHERE r.id = "recurringRuleId" AND r."userId" = auth.uid()));
CREATE POLICY monthly_budgets_owner_all ON public.monthly_budgets FOR ALL TO authenticated USING (auth.uid() = "userId") WITH CHECK (auth.uid() = "userId");
