# AGENTS.md — Mint Analytics

## Project context
Mint Analytics is a personal financial management and intelligence product by Vero Softwares. Read `MINT_ANALYTICS_PRODUCT_SPEC.md` before making architectural or product decisions.

## Product and design rules
- The previous orange-led direction is superseded. Do not use `#FC5B3A` as the product accent.
- Use a green-and-white, light-first visual direction based approximately on the green area of the packaging reference supplied by the product owner.
- Primary brand green: `#359F82`.
- Deep green: `#28765F`.
- Soft green: `#E8F4EF`.
- White: `#FFFFFF`; off-white background: `#F7FAF8`.
- Border: `#DCE7E1`; primary text: `#17231E`; secondary text: `#68766F`.
- Expense: restrained red `#C94F4F`; warning: amber `#C58A32`.
- Typography: Inter.
- Minimal, finance-oriented UI; avoid decorative gradients, excessive shadows, ornamental graphics, and unnecessary animation.
- Use green for brand and primary actions. Do not rely on color alone to communicate financial meaning.
- Do not invent a logo or full brand identity during the MVP. Use a restrained text wordmark if needed.
- The palette is a practical digital approximation from a low-resolution reference image, not a laboratory color measurement.

## Architecture
- Use a modular monolith with Next.js App Router, TypeScript, PostgreSQL, Prisma, and Supabase Auth.
- Keep business rules in domain/application services, not React components or route handlers.
- Route handlers should authenticate, validate, call services, and format responses.
- UI components must not access Prisma directly.
- Do not add NestJS, microservices, Redis, or a dedicated queue without explicit approval.
- Use Zod for server-side validation.

## Financial correctness
- Persist money with Prisma Decimal / PostgreSQL NUMERIC; never use floating point for authoritative financial calculations.
- Transaction amount is positive; `type` determines income or expense.
- Effective balance includes opening balance plus paid income minus paid expenses.
- Pending transactions do not affect effective balance.
- Preserve historical transactions and recurring occurrences.
- Recurrence generation must be transactional and idempotent. Enforce uniqueness for rule + scheduled date.
- A canceled recurring rule stops future generation; it must not erase history.
- Every query and mutation must be scoped to the authenticated user.

## Security
- Derive user identity from the validated server session. Never trust a client- or model-supplied `userId`.
- Keep secrets server-side. Never expose database credentials, Supabase service role, n8n secret, LLM key, or cron secret through `NEXT_PUBLIC_`.
- n8n must not have unrestricted direct database access.
- Assistant writes require a structured proposal and explicit user confirmation through the application API.
- Validate ownership of referenced categories, sectors, transactions, and proposals.
- Add rate limiting to assistant and internal endpoints.

## Implementation workflow
1. Inspect the repository and current dependency versions.
2. Read the relevant product specification sections.
3. Present a concise implementation plan for non-trivial tasks.
4. Implement only the requested sprint or issue.
5. Add or update tests for business rules.
6. Run typecheck, lint, tests, and build as applicable.
7. Report changed files, commands run, results, and unresolved issues.

## Sprint 1 boundary
Unless explicitly instructed otherwise, Sprint 1 is limited to:
- Next.js application foundation.
- TypeScript, Tailwind, shadcn/ui.
- Prisma and PostgreSQL connection.
- Supabase Auth integration.
- Initial app shell, sidebar, responsive layout, and route protection.
- `.env.example` and setup README.

Do not implement financial modules, recurring processing, analytics, or n8n workflows during Sprint 1.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
