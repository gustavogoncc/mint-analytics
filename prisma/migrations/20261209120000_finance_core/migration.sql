CREATE TABLE public.sectors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  archived BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT sectors_id_user_id_key UNIQUE (id, "userId"),
  CONSTRAINT sectors_user_name_key UNIQUE ("userId", name)
);
CREATE INDEX sectors_user_id_idx ON public.sectors("userId");

CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  "sectorId" UUID,
  name VARCHAR(80) NOT NULL,
  archived BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT categories_id_user_id_key UNIQUE (id, "userId"),
  CONSTRAINT categories_sector_user_fkey FOREIGN KEY ("sectorId", "userId") REFERENCES public.sectors(id, "userId") ON DELETE RESTRICT,
  CONSTRAINT categories_user_sector_name_key UNIQUE ("userId", "sectorId", name)
);
CREATE INDEX categories_user_id_idx ON public.categories("userId");

CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  "categoryId" UUID,
  description VARCHAR(160) NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  type VARCHAR(10) NOT NULL CHECK (type IN ('INCOME', 'EXPENSE')),
  status VARCHAR(10) NOT NULL DEFAULT 'PAID' CHECK (status IN ('PAID', 'PENDING', 'CANCELED')),
  date DATE NOT NULL,
  notes VARCHAR(500),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT transactions_category_user_fkey FOREIGN KEY ("categoryId", "userId") REFERENCES public.categories(id, "userId") ON DELETE RESTRICT
);
CREATE INDEX transactions_user_date_idx ON public.transactions("userId", date);
CREATE INDEX transactions_user_type_date_idx ON public.transactions("userId", type, date);

ALTER TABLE public.sectors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY sectors_owner_all ON public.sectors FOR ALL TO authenticated USING (auth.uid() = "userId") WITH CHECK (auth.uid() = "userId");
CREATE POLICY categories_owner_all ON public.categories FOR ALL TO authenticated USING (auth.uid() = "userId") WITH CHECK (auth.uid() = "userId");
CREATE POLICY transactions_owner_all ON public.transactions FOR ALL TO authenticated USING (auth.uid() = "userId") WITH CHECK (auth.uid() = "userId");
