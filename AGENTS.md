<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

---

# AGENTS.md — Codebase Memory for Claude

> Last updated: 2026-06-11. Read this at the start of every session — do not re-explore files you already understand.

## What this app is

**Records** — a single-user personal job-application tracker. No in-app auth; security comes from Vercel Deployment Protection. Built with Next.js 16 / React 19 / TypeScript / Drizzle ORM / Neon Postgres / Tailwind CSS v4.

Live on Vercel. Elisee's email: `eliseembaya1@gmail.com`.

---

## Stack at a glance

| Concern | Choice |
|---|---|
| Framework | Next.js 16.2.6 (App Router) |
| UI | React 19, Tailwind CSS v4, Radix UI, Recharts, lucide-react, motion |
| Database | Neon Postgres (serverless), Drizzle ORM 0.45 |
| AI | Vercel AI SDK (`ai`), model `anthropic/claude-haiku-4-5` via Vercel AI Gateway |
| Validation | Zod v4 |
| Email | Resend (via `fetch`, not SDK) |
| Deployment | Vercel |

---

## File map (non-trivial files only)

```
app/
  (dashboard)/
    page.tsx          — Dashboard: stats, paste box, chart, table. All data fetched server-side.
    actions.ts        — ALL server actions (CRUD for applications + reminders). Import via @/app/(dashboard)/actions.
  applications/[id]/
    page.tsx          — Detail page: header, JD snapshot, editor, reminders panel. params is a Promise — always await.
  api/
    extract/route.ts  — POST { url } → ExtractResult. Thin handler, delegates to lib/extract.
    cron/reminders/route.ts — GET, secured by CRON_SECRET. Calls Resend to email due reminders.
  bookmarklet/page.tsx — Bookmarklet generator page at /bookmarklet.
  globals.css         — All design tokens + utility classes (see Design System section).
  layout.tsx          — Root layout, fonts, theme provider.

components/
  application-editor.tsx   — Auto-saving inline editor for the detail page.
  applications-table.tsx   — Filterable/sortable table on dashboard.
  daily-count-chart.tsx    — Recharts bar chart, 30d / 90d toggle.
  extract-confirm-dialog.tsx — Confirm extracted fields before saving.
  jd-snapshot.tsx          — Collapsible job description display.
  paste-box.tsx            — URL paste → extract → confirm flow.
  reminders-panel.tsx      — Reminder CRUD on detail page.
  reminders-strip.tsx      — Due reminders banner on dashboard.
  stat-card.tsx            — Metric card (total, week, today, streak).
  status-pill.tsx          — Status chip. Use this; don't rebuild status display.
  status-popover.tsx       — Popover to change status inline.
  table-filter-bar.tsx     — Filter controls for the table.
  top-nav.tsx              — Nav bar with theme toggle.

lib/
  db/
    schema.ts         — Drizzle schema + TypeScript types + enum arrays.
    client.ts         — Lazy-init Proxy db client (do NOT destructure).
    queries.ts        — All read queries (listRecent, getById, searchApplications, getDailyCounts, listOpenReminders, etc.).
  extract/
    detect-board.ts   — Hostname → BoardId regex map.
    fetch-html.ts     — Bounded fetch + UA + cleanHtmlForLlm().
    index.ts          — Orchestrator: detect → parser → LLM fallback → confidence score.
    llm-fallback.ts   — generateObject() with claude-haiku-4-5.
    parsers/          — Cheerio parsers: ashby.ts, greenhouse.ts, lever.ts, workday.ts.
    types.ts          — ExtractedFields, ExtractResult types.
  utils.ts            — formatDate, cn (clsx + tailwind-merge).

drizzle/
  0000_init.sql       — Initial migration.
  0001_v2_0_reminders_jd_recruiter.sql — Added reminders table + JD/recruiter fields.
```

---

## Database schema

### `applications` table

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | auto |
| title | text NOT NULL | |
| company | text NOT NULL | |
| location | text | |
| url | text NOT NULL | |
| source | text | e.g. "linkedin", "greenhouse" |
| appliedAt | timestamptz | default now |
| salaryMin/Max | integer | annualized, major currency units |
| salaryCurrency | text | ISO 4217, e.g. "USD" |
| employmentType | enum | full_time / part_time / contract / internship |
| remote | enum | onsite / hybrid / remote |
| status | enum NOT NULL | applied / screening / interview / offer / rejected / ghosted |
| notes | text | |
| jobDescription | text | up to 20k chars |
| recruiterName/Email/Url | text | |
| tags | text[] | default '{}' |
| createdAt / updatedAt | timestamptz | |

### `reminders` table

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| applicationId | uuid FK → applications.id ON DELETE CASCADE | |
| dueAt | timestamptz | |
| note | text NOT NULL | max 500 chars |
| doneAt | timestamptz | null = open, set = done |
| createdAt | timestamptz | |

---

## Server actions (`app/(dashboard)/actions.ts`)

All exported from `@/app/(dashboard)/actions`. All are `"use server"`.

- `createApplication(input)` → `{ ok: true; id }` | `{ ok: false; error }`
- `updateStatus(id, status)` → `{ ok: boolean }`
- `updateApplication(id, input)` → `{ ok: true }` | `{ ok: false; error }`
- `deleteApplication(id)` → `void` (redirects to `/`)
- `createReminder(input)` → `{ ok: true; id }` | `{ ok: false; error }`
- `completeReminder(id)` → `{ ok: boolean }`
- `reopenReminder(id)` → `{ ok: boolean }`
- `deleteReminder(id)` → `{ ok: boolean }`

**Gotcha:** `updateApplication` narrows `status` manually before `.set()` because Drizzle widens enum columns to `string`. Mirror this pattern for any new enum columns.

---

## Extract pipeline

```
POST /api/extract { url }
  → detectBoard(url)         // hostname regex → BoardId
  → fetchHtml(url)           // bounded fetch, realistic UA
  → runParser(board, html)   // cheerio, only for SCRAPE_FRIENDLY boards
  → llmExtract()             // if score(fields) < 3 (title+company+location)
  → confidence: high|medium|low|none
```

**SCRAPE_FRIENDLY** (have Cheerio parsers): `greenhouse`, `lever`, `workday`, `ashby`  
**NEEDS_LLM** (no parser): `linkedin`, `indeed`, `glassdoor`, `unknown`

LLM model: `anthropic/claude-haiku-4-5` via Vercel AI Gateway (`generateObject`).

**To add a new job board:**
1. Add hostname regex to `lib/extract/detect-board.ts`.
2. If clean ATS: add `lib/extract/parsers/<board>.ts`, wire into `index.ts#runParser`.
3. Otherwise: add to `NEEDS_LLM` set — the LLM fallback handles it automatically.

---

## Design system

**Theme:** Dark by default (`:root`), light mode via `.light` class on `<html>`. Toggled by `ThemeProvider` / `ThemeToggle`. **Never** introduce new hardcoded colors — always use CSS variables.

**CSS variables (in `globals.css`):**
- Surfaces: `--bg`, `--surface`, `--surface-2`, `--surface-3`
- Borders: `--border`, `--border-strong`, `--ring`
- Text: `--fg`, `--fg-muted`, `--fg-subtle`
- Status colors: `--status-applied` (blue), `--status-screening` (amber), `--status-interview` (violet), `--status-offer` (emerald), `--status-rejected` (rose), `--status-ghosted` (zinc)

**Utility classes:**
- `.surface-card` — bordered rounded box (border-radius: 12px)
- `.surface-card-inset` — same, 10px radius
- `.status-pill` — status chip. Use `<StatusPill status={...} />` — don't rebuild.
- `.tabular` — tabular-nums for counts

**Fonts (self-hosted via `next/font`):** Two fonts used — check `app/layout.tsx` for exact names. Don't add a third without a strong reason.

**Note on CLAUDE.md:** CLAUDE.md says "paper/ink, never dark" and mentions `.status-stamp` — these are outdated. The actual design is dark-first with `.status-pill`. Trust `globals.css` over CLAUDE.md for design details.

---

## Env vars

| Var | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Neon Postgres connection string |
| `AI_GATEWAY_API_KEY` | Local dev only | Vercel AI Gateway key (prod uses OIDC) |
| `CRON_SECRET` | Optional | Secures `/api/cron/reminders` |
| `RESEND_API_KEY` | For emails | Resend API key |
| `DIGEST_TO_EMAIL` | For emails | Recipient for reminder digest |
| `DIGEST_FROM_EMAIL` | Optional | Sender address (default: `Records <records@resend.dev>`) |
| `NEXT_PUBLIC_APP_URL` | Optional | Base URL for email links |

Local setup: `vercel env pull .env.local`

---

## Common gotchas

1. **`params` and `searchParams` are Promises in Next.js 16** — always `await` them in page/layout components.
2. **Don't destructure `db`** — it's a Proxy. Call `db.select()`, `db.insert()` etc. directly.
3. **Drizzle enum widening** — `.set()` widens enum types to `string`. The `updateApplication` action handles this by manually casting `status`. Mirror this for any new enum columns.
4. **`next build` runs without DB** — the db client throws only on first query, not at import time.
5. **`revalidatePath`** — actions call `revalidatePath("/")` and `revalidatePath("/applications/${id}")` after mutations. Don't forget these in new actions.

---

## NPM scripts

```bash
npm run dev          # local dev server
npm run build        # production build
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run db:generate  # drizzle-kit generate (after schema changes)
npm run db:migrate   # run migrations
npm run db:push      # push schema directly (dev only)
npm run db:studio    # drizzle studio GUI
npm run db:seed      # tsx scripts/seed.ts
```

---

## Git / Deployment

- Branch: `master`
- Vercel project linked (`.vercel/project.json`)
- Merging to `master` auto-deploys to Vercel
