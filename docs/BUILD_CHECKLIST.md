# prehab (InjuryShield AI) — Build Checklist & Completion

> **As of:** 2026-06-13
> **Overall project completion: ~57%** — the local minimum demo is complete, and `/api/harness` can now use real Claude output plus Supabase service-role observability persistence when env vars are configured. Still ahead: Supabase auth/data reads, a trained ML model, full six-agent orchestration, persisted review-queue reads, and deployment. Nothing committed/pushed yet.
> Stack: Next.js (App Router, Vercel) + Supabase (Postgres/Auth/RLS/Edge Functions) + Claude + Python ML on Vercel.

## Completion by area

| # | Area | Weight | Done |
|---|---|---|---|
| 0 | Planning & documentation | 10% | **100%** |
| 1 | UI/UX design (in Next.js) | 15% | **80%** |
| 2 | Data layer (Supabase) | 15% | **60%** |
| 3 | ML risk model | 15% | **10%** |
| 4 | Agent harness (differentiator) | 20% | **45%** |
| 5 | Frontend app (Next.js) | 20% | **60%** |
| 6 | Demo flow & polish | 5% | **85%** |
| | **Weighted total** | 100% | **≈ 57%** |

---

## 0 · Planning & documentation — ~95%
- [x] Architecture overview (`ARCHITECTURE.md`)
- [x] Data model + RLS + provenance (`DATA_MODEL.md`)
- [x] ML model spec (`ML_MODEL.md`)
- [x] Harness spec — agents, tools, guardrails, checkpoints (`HARNESS.md`)
- [x] UI/UX-facing architecture (`ARCHITECTURE_UIUX.md`)
- [x] Living project context + decisions (`PROJECT_CONTEXT.md`)
- [x] France 26-squad cohort + Featured 10 locked
- [x] Visual language defined (from reference mood board)
- [x] Design system tokens + typography (`DESIGN_SYSTEM.md`)
- [x] This build checklist kept up to date as work lands

## 1 · UI/UX design (in Next.js) — ~80%
> Designs are now **built directly as React components** (Pencil retired). Tokens in `tailwind.config.ts`; type Barlow Condensed / DM Sans / DM Mono.
- [x] Design system — colour tokens + typography (`tailwind.config.ts`, `globals.css`)
- [x] Doctor view — risk card, clearance card, body map, injury timeline, notes, intake
- [x] Doctor — **blocked-clearance** safety panel (Dembélé)
- [x] Physical Therapist view (risk level, workload, rehab plan; no-access on clearance reasoning)
- [x] PT Aide view (task checklist + "Not visible to your role" states)
- [x] Team Ops view (availability category + scheduling, no medical)
- [x] System Admin view (Pillar 4 scorecard + recent runs + alarm) + top-bar health strip
- [x] Squad list (role-aware)
- [x] Review Queue
- [x] Per-role intake forms (Doctor workload entry; PT Aide non-clinical session)
- [ ] News-flag dedicated review state polish (banner exists on Saliba)
- [ ] Responsive / mobile pass + empty/error states
- [~] Calibration screen `design/doctor-mbappe.pen` (superseded by the coded UI)

## 2 · Data layer (Supabase) — ~60%
> SQL authored under `supabase/` (`migrations/` + `seed.sql`). Harness observability writes are implemented behind server-side env vars.
- [x] Schema migration — all tables incl. observability + Pillar 4 (`model_calls`, `eval_runs`) (`supabase/migrations/...schema.sql`)
- [x] Harness persistence migration — `agent_runs.trace_id` + compatibility `model_training_view`
- [x] RLS policies per the role × table matrix + `app_role()` helper (`...rls.sql`)
- [x] Seed: France 26 roster + Featured-10 (stats, workload, risk, injuries, news, rehab plan) + demo profiles (`seed.sql`)
- [ ] Supabase project created + env wired (no secrets in repo)
- [ ] Apply migrations + seed; validate against the live DB
- [x] `model_training_view` structured feature surface (no clinical free text)

## 3 · ML risk model — ~10%
- [x] Build `model_training_view` feature set (~15 features)
- [ ] Train baseline Logistic Regression
- [ ] Random Forest + XGBoost; select by CV (macro-F1 / balanced acc)
- [ ] `top_factors` / explanation generation (importances / SHAP)
- [ ] Export `risk_model.pkl` (+ `model_version`)
- [ ] `/api/score` Python serverless function on Vercel
- [ ] Precompute scores into `risk_scores`

## 4 · Agent harness (differentiator) — ~45%
- [x] `/api/harness` route handler (Node) — Claude/Supabase-capable skeleton with deterministic fallback
- [x] Material Handler (role-safe context, strip PHI) — local data backed
- [~] Loop Controller (orchestration: finalize / revise / escalate) — status routing present, no retry loop
- [~] Tool Registry + 9 tools (`risk_score_tool`, `player_profile_tool`, `workload_tool`, `injury_history_tool`, `news_flag_tool`, `rehab_plan_tool`, `clearance_review_tool`, `scheduler_tool`, `audit_log_tool`) — demo subset represented as spans
- [~] 6 Claude worker agents (Risk, Workload, Rehab, Clearance, Communication, Escalation) — one live Claude Messages API call selected by intent, full multi-agent loop pending
- [~] 10 guardrail policies (`policies/*.yaml`) + Guardrail Runner — core policies inline for demo
- [~] 10 checkpoints + Checkpoint Runner (with replayable snapshots) — core checkpoints inline for demo
- [~] Alarm Manager (structured alarms, severities) — structured response output
- [x] Observability store writes (every run logged when Supabase service-role env vars are present)
- [x] **Pillar 4 spans:** structured span per **model & tool call** (`model_calls`, `tool_calls`) — latency, tokens, cost, status, retries
- [ ] **Pillar 4 signals:** compute p95 latency, $/run token cost, err% tool-error rate, eval pass rate (`eval_runs` + offline scoring vs. a test set)
- [ ] Alert thresholds on the four signals → `alarms`
- [ ] Human Review Queue routing
- [ ] News ingest + summarizer agent (offline)

## 5 · Frontend app (Next.js) — ~60%
> UI shell runs end-to-end on canonical **mock data** (`src/lib/data.ts`); build passes. Core actions are wired to `/api/harness` and display Claude/Supabase integration status. Remaining work is real auth, Supabase reads, trained model output, and persisted queue/admin reads.
- [x] Next.js App Router scaffold + Tailwind + fonts (runs via `npm run dev`)
- [x] Role switcher + role-aware rendering (demo switcher; real auth pending)
- [x] Role layout / app shell (sidebar, top bar, footer)
- [x] Doctor / PT / PT Aide / Team Ops / System Admin views (mock data)
- [x] Per-role intake forms (wired to demo harness; no persistence yet)
- [x] Review Queue UI
- [x] System Admin Pillar 4 scorecard + system-health strip (mock signals)
- [x] Risk card (0–1 → 0–100), clearance card, injury timeline, body map, news flag, blocked state
- [ ] Supabase Auth + `profiles.role` resolution (replace demo switcher)
- [ ] Wire reads to Supabase (replace `src/lib/data.ts`)
- [x] Wire actions (Approve/Reject/Modify, intake → re-score) to `/api/harness`
- [ ] Deploy to Vercel

## 6 · Demo flow & polish — ~85%
- [x] One Featured full review (Doctor · Mbappé) in UI
- [x] Same player across all 5 roles (data-slice differences) — works in UI
- [x] Blocked-clearance: Dembélé safety panel + Review Queue routing (UI)
- [~] News-flag demo: Saliba banner present (needs polish)
- [x] Structured alarm output + observability log/span trace
- [ ] Architecture graph + HARNESS summary for the defense

---

### Minimum demo (if time runs short)
- [x] France roster table
- [x] One Featured case (Mbappé or Saliba)
- [x] Role-based output differences
- [x] One risk score
- [x] One blocked clearance request
- [x] One structured alarm
- [x] One observability log

> Legend: `[x]` done · `[~]` partial/superseded · `[ ]` not started.
