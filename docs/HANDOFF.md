# prehab (InjuryShield AI) — Handoff

> Pick-up doc for someone completing the demo. Read this first, then the docs in `docs/`.
> **As of 2026-06-13 · live Claude/Supabase persistence path added; full product ~57% complete.**

## What it is
A France-national-team sports-medicine web app. An AI assistant gives **soft-tissue injury-risk** advice, but the real product is the **role-aware harness**: the AI can advise, never decide (it can't clear a player to play). Five roles each see a different slice of one player. Hybrid data: public football data + synthetic private medical/workload signals.

## Stack
Next.js 15 (App Router) + Tailwind v3 · Supabase (Postgres/Auth/RLS) · Claude Messages API (harness agent output) · Python ML (not built yet).

## Status — what works NOW
- ✅ **UI shell runs** on canonical mock data (`src/lib/data.ts`), `npm run build` passes. All 5 role views, role switcher, 26-player squad list, player detail (risk card, body map, clearance + Approve/Reject/Modify, injury timeline, workload intake), **blocked-clearance safety panel** (Dembélé), Review Queue, System Admin **Pillar 4** observability scorecard + top-bar health strip.
- ✅ **Harness route exists** at `/api/harness`: role-safe Material Handler payloads, guardrail/checkpoint results, structured alarm output, model/tool spans, and client wiring for clearance/intake/session actions. With `ANTHROPIC_API_KEY`, it calls Claude for role-safe decision-support text; without it, it falls back to deterministic demo output.
- ✅ **Supabase persistence path exists**: with `NEXT_PUBLIC_SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, harness runs write `agent_runs`, `tool_calls`, `model_calls`, `guardrail_results`, `checkpoint_results`, and `alarms`. Without env vars, the UI still runs in demo mode.
- ✅ **Supabase SQL authored**: schema + RLS + `model_training_view` + `trace_id` support + France 26 seed + observability tables.
- ⬜ Not done: app still reads **mock data** (not Supabase); no auth; no trained ML model; no full six-agent orchestration; no production review-queue reader from persisted DB yet.

## Run it
```bash
npm install
npm run dev        # http://localhost:3000  (use the "Viewing as" dropdown to switch roles)
```

## Supabase
- Project: **`prehab`** · ref **`ldjhkskvcolepldwfref`** · org `iawanrckdirhphnopqnm` · region us-east-1 · free tier.
- URL: `https://ldjhkskvcolepldwfref.supabase.co`
- SQL source of truth: `supabase/migrations/*.sql` + `supabase/seed.sql`. This checkout has no `.env.local`, so the app is not wired to a live Supabase project yet.
- **Get keys** from the Supabase dashboard → Project Settings → API (anon/publishable key + service role). Put them in `.env.local` (NEVER commit). Suggested:
  ```
  NEXT_PUBLIC_SUPABASE_URL=https://ldjhkskvcolepldwfref.supabase.co
  NEXT_PUBLIC_SUPABASE_ANON_KEY=...        # publishable/anon
  SUPABASE_SERVICE_ROLE_KEY=...            # server-only, for the harness
  ```
- RLS gates tables by role via `app_role()`. **Column-level** minimization (PT Aide name-only, PT risk-level-only, Team Ops availability-only) is the harness Material Handler's job, not RLS. Service role bypasses RLS.

## Repo map
```
src/app/                     routes: / → /app/players, /app/players/[id], /app/queue
src/app/app/layout.tsx       AppShell (sidebar, top bar + role switcher + health strip)
src/app/api/harness/route.ts Claude/Supabase-enabled harness route
src/components/              role-context, ui, body-map, trend-line, app-shell
src/lib/                     types, roles, data (MOCK — to be replaced), Claude/Supabase harness helpers, ui helpers
supabase/                    migrations + seed + README (authored; apply instructions)
docs/                        ARCHITECTURE, DATA_MODEL, ML_MODEL, HARNESS, ARCHITECTURE_UIUX,
                             DESIGN_SYSTEM, BUILD_PLAN, BUILD_CHECKLIST
```
Design tokens: `tailwind.config.ts` (pitch/surface/elevation/lime/offwhite/slate/danger/aqua) · fonts Barlow Condensed / DM Sans / DM Mono.

## What's left (priority order)
1. **Wire app → Supabase** (biggest unblock). Replace `src/lib/data.ts` mock with Supabase reads (`@supabase/supabase-js`). Mock IDs are now aligned to canonical `*_france` slugs. Map DB columns → the `Player` type in `src/lib/types.ts`.
2. **Auth + real roles:** Supabase Auth, resolve `profiles.role`, replace the demo "Viewing as" switcher; add the `profiles.id → auth.users(id)` FK.
3. **ML model:** `model_training_view` + train LR→RF→XGBoost → `/api/score` → write `risk_scores` (see `docs/ML_MODEL.md`).
4. **Harness (the differentiator):** expand `/api/harness` from the current Claude/Supabase-enabled skeleton into the full harness — Tool Registry, 6 Claude agents, 10 guardrails, 10 checkpoints, Alarm Manager thresholds, persisted review queue, and `eval_runs` scoring (see `docs/HARNESS.md`).
5. **Deploy** to Vercel.

## Demo script (already shows the story on mock data)
Doctor opens **Mbappé** (high risk, full review) → switch roles on the same player (PT/Aide/Ops/Admin see different slices) → open **Dembélé**, click **Replay block** on the safety panel, and the `/api/harness` response shows `CLEARANCE_DECISION_BLOCKED` plus integration status → Review Queue → System Admin shows the Pillar 4 observability and span trace.

## Conventions
- 🔒 No secrets or conversation artifacts in git. `.claude/`, `docs/PROJECT_CONTEXT.md`, `.env.local`, `.next/`, and `node_modules/` are ignored. Pencil design tool is **retired** — don't use it. Keep public docs and `docs/BUILD_CHECKLIST.md` updated.
