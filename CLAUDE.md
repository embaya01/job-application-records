@AGENTS.md

# Records — project notes for future sessions

A personal job-application tracker. Single user; relies on Vercel Deployment
Protection rather than in-app auth.

## What lives where

- `app/(dashboard)/` — the main `/` route (paste box + chart + ledger) and the
  server actions used everywhere (`createApplication`, `updateStatus`,
  `updateApplication`, `deleteApplication`). Other components import these via
  `@/app/(dashboard)/actions`.
- `app/applications/[id]/` — entry detail with inline auto-saving editor.
- `app/api/extract/route.ts` — the URL → fields pipeline. Thin handler; logic
  lives in `lib/extract/`.
- `lib/extract/` — `detect-board` (hostname regex), `fetch-html` (bounded fetch
  with realistic UA), `parsers/` (cheerio per ATS), `llm-fallback`
  (`generateObject` via Vercel AI Gateway with `anthropic/claude-haiku-4-5`),
  `index.ts` (orchestrator).
- `lib/db/` — Drizzle schema, lazy-init client (`db` is a Proxy that throws on
  first query if `DATABASE_URL` is missing, so `next build` can run without a
  DB), and typed queries.

## Design system

- Theme is paper/ink, never dark. Tokens live in `app/globals.css` as CSS
  variables. Don't introduce new colors without adding a token.
- Three fonts only (Fraunces / Instrument Sans / JetBrains Mono), all
  self-hosted via `next/font`. Don't add a fourth without a strong reason.
- Status badges are the rubber-stamp signature element — `.status-stamp` in
  `globals.css`. Each status has its own rotation/opacity. Use `<StatusStamp>`
  rather than rebuilding.
- Cards/boxes are forbidden as a grouping device. Use hairline rules
  (`border-rule`) and typographic hierarchy instead.

## Adding a new job board

1. Add a hostname regex to `lib/extract/detect-board.ts`.
2. If it's a clean ATS, add `lib/extract/parsers/<board>.ts` and wire it into
   `lib/extract/index.ts#runParser`. Otherwise leave it to the LLM fallback.

## Common gotchas

- Drizzle's partial-schema `.set()` widens enum types to `string` — the
  `updateApplication` action handles this by narrowing the `status` field
  before update. Mirror that pattern if you add more enum columns.
- `params` and `searchParams` are Promises in Next.js 16 — always `await` them.
- The db client is a Proxy. Don't destructure it (`const { select } = db`);
  call methods directly on `db`.
