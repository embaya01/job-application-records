# Records — Job Application Ledger

A private, archival logbook for the job-hunt grind. Paste a posting URL, the
app extracts the title/company/location/etc., you confirm, and it lands in
your ledger with a rubber-stamped status.

**Stack:** Next.js 16 App Router · TypeScript · Drizzle ORM · Neon Postgres ·
Vercel AI Gateway · Tailwind v4 · Recharts · Motion.

## v1 features

- **Dashboard** — daily count chart (30d / 90d), recent-entries ledger, masthead with
  today/this-week/lifetime counts, marginalia for streak and today.
- **Paste-to-add** — paste any posting URL → the pipeline detects the board,
  scrapes ATS pages with cheerio (Greenhouse / Lever / Workday / Ashby), falls
  back to an LLM (`anthropic/claude-haiku-4-5` through the Vercel AI Gateway)
  for LinkedIn / Indeed / Glassdoor / unknown sites.
- **Edit & re-stamp** — every entry has a detail page with inline editing and a
  status popover. Status badges are rubber-stamp impressions with per-status
  rotation and an ink-bleed effect.
- **No auth code** — single user; deploy with Vercel Deployment Protection.

## First-time setup

```bash
npm install
```

### 1. Provision a Postgres database (Neon)

The easiest path is the Vercel Marketplace:

```bash
npm i -g vercel        # if you don't have it
vercel login
vercel link            # link this repo to a Vercel project
vercel integration add neon   # provisions Neon and writes DATABASE_URL
vercel env pull .env.local    # pulls DATABASE_URL into local env
```

Or, if you already have a Postgres URL, copy `.env.example` to `.env.local`
and paste it in.

### 2. Run migrations

```bash
npm run db:push        # applies the schema directly to your DB
# or, if you want to track migrations as files:
npm run db:migrate
```

### 3. (Optional) Seed sample rows

```bash
npm run db:seed
```

### 4. Set up the Vercel AI Gateway key for local dev

In production on Vercel the platform provides this via OIDC and you don't need
to do anything. Locally, generate an API key at
<https://vercel.com/dashboard/ai> → AI Gateway → API Keys, then add it to
`.env.local`:

```env
AI_GATEWAY_API_KEY=...
```

### 5. Run the dev server

```bash
npm run dev
```

Open <http://localhost:3000>.

## Deploying

```bash
vercel deploy          # preview
vercel deploy --prod   # production
```

In the Vercel project settings, enable **Deployment Protection** to restrict
the URL to your Vercel account. No in-app auth needed.

## Project layout

```
app/
  (dashboard)/        # / route — paste box, chart, ledger
    actions.ts        # server actions: createApplication, updateStatus, ...
    page.tsx
  applications/[id]/  # entry detail + inline edit
  api/extract/        # POST /api/extract { url } → { fields, confidence }
  layout.tsx          # fonts + grain texture
  globals.css         # paper/ink design tokens, rubber-stamp styles
components/           # UI: paste-box, masthead, daily-count-chart, ...
lib/
  db/                 # Drizzle schema, client, queries
  extract/            # board detector + ATS parsers + LLM fallback
drizzle/              # generated migrations
scripts/seed.ts
vercel.ts             # typed Vercel config
```

## Useful scripts

| Command              | What it does                            |
| -------------------- | --------------------------------------- |
| `npm run dev`        | Start the dev server                    |
| `npm run build`      | Production build                        |
| `npm run typecheck`  | `tsc --noEmit`                          |
| `npm run db:generate`| Diff the schema → emit a migration file |
| `npm run db:push`    | Apply schema directly to the DB         |
| `npm run db:migrate` | Apply generated migrations              |
| `npm run db:studio`  | Open Drizzle Studio                     |
| `npm run db:seed`    | Insert sample rows                      |

## Design notes

The aesthetic is **archival logbook / personal ledger** — paper background,
hand-set serif headlines (Fraunces), monospace metadata, rubber-stamp status
badges. See [`docs/design-spec.md`](./docs/design-spec.md) (and the approved
plan in `~/.claude/plans/`) for the full rationale.
