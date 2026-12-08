# Mint Analytics — Product Specification

**Product by Vero Softwares**  
**Version:** 1.0 — December 2026  
**Status:** Working product name. Trademark/domain availability has not yet been verified.

## 1. Product vision

Mint Analytics is a personal finance management and financial intelligence web application. It helps a user record income and expenses, organize transactions by sectors and categories, manage recurring transactions, set monthly budgets, review reports, and receive actionable insights.

The MVP starts with an individual user experience but must isolate data by authenticated user from the beginning, preserving a path to a future SaaS.

### Product principles
- Fast transaction entry.
- Clear and trustworthy financial calculations.
- Preserve financial history.
- Deterministic backend calculations; AI explains rather than invents numbers.
- Explicit confirmation before assistant-initiated writes.
- Avoid infrastructure and features outside the MVP.

## 2. MVP scope

### Included
- Authentication and user profile.
- Consolidated balance with configurable opening balance and date.
- Income and expense transactions.
- Customizable sectors and categories.
- Weekly, monthly, and yearly recurring rules.
- Recurring occurrence generation, pause, cancellation, and history.
- Monthly budgets by sector.
- Dashboard, monthly comparisons, reports, and charts.
- Deterministic financial insights.
- Early assistant chat integrated through n8n.
- Basic settings: BRL, `America/Recife`, profile, opening balance.

### Excluded
- Open Finance and bank synchronization.
- Multiple bank accounts/wallets.
- Credit card invoices and installment management.
- Investments and net worth.
- Native mobile app.
- SaaS billing and subscription plans.
- Payment execution.

## 3. Stack and architecture

Use a modular monolith:
- Next.js App Router + React + TypeScript.
- Tailwind CSS + shadcn/ui.
- PostgreSQL hosted by Supabase.
- Prisma ORM.
- Supabase Auth.
- Zod for server-side validation.
- React Hook Form for forms.
- Recharts for charts.
- n8n for assistant orchestration.
- LLM API for natural-language interaction.
- Vercel Cron or equivalent scheduler for recurring processing.
- Vercel for application hosting.

Do not add NestJS, microservices, Redis, or a dedicated queue in the MVP without an explicit architectural decision.

Request flow:  
`UI → Route Handler → Auth → Zod → Application Service → Prisma → PostgreSQL`

UI components must not query Prisma. Route handlers should remain thin. Business rules belong in module services.

## 4. Design foundations

> Design decision update: the earlier orange-led direction is superseded. Use green and white as the main colors, based on the packaging reference supplied by the product owner. The palette below is approximate because the reference image has limited resolution.

The MVP uses a green-and-white visual direction sampled approximately from the green area of the sunscreen packaging reference supplied in the conversation. The image is small, so the HEX values below are a practical digital approximation, not an exact brand color measurement. This is a UI foundation, not a full brand identity.

### Palette
| Token | HEX | Usage |
|---|---|---|
| Brand Green | `#359F82` | Primary actions, active navigation, focus and brand accents |
| Deep Green | `#28765F` | Hover/pressed states and stronger emphasis |
| Soft Green | `#E8F4EF` | Subtle selected surfaces and supporting backgrounds |
| White | `#FFFFFF` | Main light surfaces and primary content background |
| Off-white | `#F7FAF8` | App background and large neutral surfaces |
| Border | `#DCE7E1` | Dividers, outlines and table separators |
| Text Primary | `#17231E` | Primary text on light surfaces |
| Text Secondary | `#68766F` | Supporting text and metadata |
| Expense | `#C94F4F` | Expense / negative values |
| Warning | `#C58A32` | Warnings and budget thresholds |
| Dark Green | `#173D32` | Optional dark text, dark chart series or restrained dark panels |

Typography: Inter, fallback `system-ui, sans-serif`.

Design rules:
- Light mode with white and off-white as the primary surfaces.
- Green is the main brand color; white is the principal supporting color.
- Minimal, restrained, finance-oriented UI. No decorative gradients, excessive shadows, or ornamental graphics.
- Use green for brand, primary actions, active navigation and positive states, but distinguish brand green from financial meaning through labels, icons and chart legends.
- Expenses use a restrained red; warnings use amber. Do not rely on color alone.
- Prefer neutral chart foundations with green as the lead series and a small, consistent supporting palette.
- Use Lucide icons consistently.
- Ensure accessible contrast for text and controls; dark green may be used for text on pale green surfaces.
- Responsive desktop and mobile layouts.
- Include loading, empty, error, and success states.

## 5. Main screens

- `/login`
- `/dashboard`
- `/transactions`
- `/sectors`
- `/categories`
- `/recurring`
- `/budgets`
- `/reports`
- `/insights`
- `/assistant`
- `/settings`

## 6. Data model

Core entities:
- `UserProfile`: `id` (same UUID as Supabase Auth), name, currency, timezone, opening balance and opening balance date.
- `Sector`: user-owned sector.
- `Category`: user-owned category linked to a sector.
- `Transaction`: user, optional category, description, positive Decimal amount, type, status, date, notes, payment method.
- `RecurringRule`: user, optional category, description, amount, type, frequency, interval, start date, next date, optional end date, status.
- `RecurringOccurrence`: recurring rule, scheduled date, optional transaction, status.
- `MonthlyBudget`: user, sector, month, year, amount.
- `FinancialInsight`: user, type, period, structured payload, generated/read timestamps.
- `ChatConversation` and `ChatMessage`.
- `AuditEvent` for relevant sensitive operations.

Use user-scoped queries and composite foreign keys where needed to prevent cross-user references. Add indexes for user/date, user/type/date, recurring status/next date. Add unique constraints for budget `(userId, sectorId, month, year)` and occurrence `(recurringRuleId, scheduledDate)`.

Archive sectors/categories rather than physically deleting referenced records.

## 7. Financial rules

### Money
- Persist money as Prisma `Decimal` / PostgreSQL `NUMERIC(14,2)`.
- Never persist or calculate authoritative money using floating-point values.
- Amount is always positive; transaction type determines direction.
- Serialize Decimal values as decimal strings in API responses.

### Balance
`Effective balance = opening balance + paid income - paid expenses`

Only transactions on/after `openingBalanceDate` affect the balance derived from that opening balance. Pending transactions do not affect effective balance. Canceled/archived transactions are excluded.

Projected balance adds pending income and subtracts pending expenses in the selected horizon. Label projections clearly.

### Dates
- Use `DATE` for transaction dates.
- Default timezone: `America/Recife`.
- Default currency: `BRL`.
- Use half-open date intervals `[periodStart, nextPeriodStart)`.
- Clearly identify incomplete/current periods in comparisons.

### Recurrences
- Frequencies: weekly, monthly, yearly; `interval` supports every N periods.
- For day 29–31 in shorter months, clamp to the last day of that month without changing the original anchor day.
- Process occurrences transactionally and idempotently.
- Unique `(recurringRuleId, scheduledDate)` prevents duplicates.
- Pause stops future generation while paused.
- Cancel stops future generation but preserves generated occurrences and historical transactions.
- Editing a rule must not silently rewrite paid or historical transactions.
- Define how already-generated pending occurrences are handled in the UI.

### Budgets
- Monthly budget per sector.
- Default consumption is paid expenses; optionally expose pending commitments as a separate view.
- Handle zero budget and missing budget without division errors.

### History
- Prefer cancellation or soft deletion.
- Record relevant edits and assistant-confirmed operations in audit events.

## 8. Analytics and insights

Insights are deterministic and computed by backend services. AI may explain the results but must not be the source of authoritative figures.

Initial insight types:
- Sector/category spending increase.
- Spending concentration.
- Budget threshold warning.
- Recurring monthly commitments.
- End-of-month expense projection.
- Scenario-based savings opportunity.

Rules:
- Compare equivalent periods.
- Show absolute and percentage changes.
- If previous period is zero, do not fabricate a percentage.
- Indicate incomplete periods and insufficient data.
- Do not label a purchase wasteful without context.
- Store period, supporting metrics, type, and generation timestamp.

## 9. Assistant and n8n

Flow:
`Browser → authenticated Next.js API → Assistant Service → private n8n webhook → LLM + approved tools → structured response → UI`

Initial read tools:
- `get_monthly_summary`
- `get_expenses_by_sector`
- `compare_periods`
- `get_recurring_items`
- `get_budget_status`
- `get_insights`

Writes:
- Assistant may prepare a transaction proposal.
- UI displays parsed fields and asks for explicit confirmation.
- UI then calls the authenticated transaction endpoint.
- Backend revalidates all fields and ownership.
- Never allow the model to write directly to the database.

Security:
- Do not trust userId from the model or browser.
- Derive user identity from the authenticated session.
- Keep n8n webhook private and authenticated.
- n8n must not have unrestricted database credentials.
- Minimize context sent to the LLM.
- Apply rate limits, payload limits, audit logs, and proposal expiration.

## 10. API outline

- `GET /api/dashboard?month=YYYY-MM`
- `GET|POST /api/transactions`
- `GET|PATCH|DELETE /api/transactions/:id`
- `GET|POST /api/sectors`
- `PATCH /api/sectors/:id`
- `GET|POST /api/categories`
- `PATCH /api/categories/:id`
- `GET|POST /api/recurring`
- `PATCH /api/recurring/:id`
- `GET|POST /api/budgets`
- `GET /api/reports/monthly`
- `GET /api/insights`
- `GET|POST /api/chat/conversations`
- `POST /api/chat/messages`
- `POST /api/assistant/proposals/:id/confirm`
- `POST /api/internal/recurring/process` (protected internal endpoint)

All private routes derive `userId` from the session, never from a client-supplied field.

## 11. Project structure

```text
mint-analytics/
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── app/
│   │   ├── (auth)/login/
│   │   ├── (app)/
│   │   └── api/
│   ├── components/
│   ├── modules/
│   │   ├── transactions/
│   │   ├── sectors/
│   │   ├── categories/
│   │   ├── recurring/
│   │   ├── budgets/
│   │   ├── analytics/
│   │   ├── insights/
│   │   └── assistant/
│   ├── lib/
│   └── types/
├── tests/
├── .env.example
├── AGENTS.md
├── MINT_ANALYTICS_PRODUCT_SPEC.md
└── README.md
```

## 12. Security and quality

- Validate Supabase session on the server for every private route.
- Scope all reads and writes by authenticated user.
- Use Zod on the server even if forms validate on the client.
- Keep secrets server-side; never expose service role, DB URL, LLM key, cron secret, or n8n secret with `NEXT_PUBLIC_`.
- Add rate limits for assistant and internal endpoints.
- Add audit events for important actions.
- Configure backups and test restoration before production.
- Add unit and integration tests for financial calculations, recurrence idempotency, authorization, and assistant proposals.

Environment variables (names only in `.env.example`):
`DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET`, `LLM_API_KEY`, `CRON_SECRET`, `APP_URL`.

## 13. Delivery roadmap

1. Foundation: Next.js, TypeScript, Tailwind, shadcn/ui, Prisma, Supabase Auth, app shell, route protection.
2. Finance core: profile, sectors, categories, transactions, filters and seed.
3. Dashboard: balance, indicators, charts and comparisons.
4. Planning: recurring rules, scheduler, budgets and projections.
5. Intelligence: deterministic insights, chat, n8n, proposals and confirmation.
6. Stabilization: security, tests, responsive UI, accessibility and deployment.

Each sprint must be validated before moving to the next.

## 14. Codex working rules

- Read this file and `AGENTS.md` before implementation.
- Inspect the repository and existing dependency versions before changing anything.
- Present a concise plan before each sprint.
- Implement only the requested scope.
- Do not build future modules during Sprint 1.
- Do not invent credentials.
- Explain architecture changes before applying them.
- Create versioned migrations; do not rewrite migrations already applied in shared environments.
- Add tests with business rules.
- Run typecheck, lint, tests, and build when applicable.
- Report files changed, commands run, outcomes, and remaining work.

## 15. MVP acceptance criteria

- Authentication and per-user data isolation work.
- User can create, edit, list, and cancel income/expense transactions.
- Dashboard calculations match tested examples.
- Recurrences are idempotent and cancellable without erasing history.
- Budgets and reports calculate correctly.
- Insights are traceable to stored metrics and periods.
- Assistant queries only the authenticated user's data and never writes without explicit confirmation.
- UI works on desktop and mobile and includes loading/empty/error states.
- Setup, environment, and deployment documentation are current.
