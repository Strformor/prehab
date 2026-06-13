# InjuryShield AI — Architecture

> **Status:** design only — no application code or scaffolding yet. This is the top-level overview; details live in [DATA_MODEL.md](DATA_MODEL.md), [ML_MODEL.md](ML_MODEL.md), and [HARNESS.md](HARNESS.md).

## What it is

A soccer sports-medicine web app demo for the **France national team**, scoped to the **full 26-player France squad** as the roster, with **10 Featured** players carrying the detailed demo cases. The differentiator is **not** the injury-risk model — it is the **role-aware agent harness** that controls how sports-medicine LLM agents access tools, handle sensitive data, follow medical guardrails, trigger alarms, and produce auditable recommendations.

Data is a **hybrid**: public football data (identity, performance, injury history, news) + **synthetic** internal workload/medical signals that simulate private team GPS/medical data we deliberately do not hold.

## Decisions locked in
- **Stack:** Next.js (App Router, on Vercel) + Supabase (Postgres / Auth / RLS / Edge Functions) + Claude (Anthropic API) for the 6 agents.
- **ML:** real trained model — Logistic Regression baseline → Random Forest → XGBoost — trained on broader football/injury data, not just the squad.
- **Cohort:** full 26-player **France** squad as roster; **10 Featured** players carry the risk/agent/guardrail workflows (the other 16 are roster-only).
- **Source docs:** architecture PDF (harness/agents/dashboards) + `injuryshield_dataset_process.md` (data layer) + `prehablete_pivot.md` (France pivot + 4.5h build scope).

---

## Stack & runtime map

| Layer | Technology | Notes |
|---|---|---|
| Frontend | Next.js (App Router), React, Tailwind, on **Vercel** | 5 role dashboards + role-based router |
| Auth | **Supabase Auth** + `profiles.role` enum | role resolved server-side |
| Harness API | Next.js Route Handlers (Node) | single entrypoint `/api/harness` |
| Harness core | TypeScript modules, server-side | see [HARNESS.md](HARNESS.md) |
| LLM | **Claude** via Anthropic SDK | per-agent model selection |
| Data | **Supabase Postgres** + **RLS** | see [DATA_MODEL.md](DATA_MODEL.md) |
| ML serving | **Python serverless fn on Vercel** (`/api/score`) | `risk_score_tool`; precomputed `risk_scores` cache |
| ML training | Offline Python (scikit-learn / XGBoost) | not in request path; see [ML_MODEL.md](ML_MODEL.md) |

### Request pipeline
```
Next.js Dashboard (client)
  → Supabase Auth (role resolved)
  → /api/harness  (Harness API, Node)
      → Material Handler   (role-safe context, strip PHI)
      → Loop Controller    (orchestration)
          → Tool Registry  (role/agent-scoped tools)
          → Multi-Agent Worker Layer (Claude agents)
          → Guardrail Runner  (10 YAML policies)
          → Checkpoint Runner (10 pass/fail checks)
          → Alarm Manager     (structured alarms on failure)
      → Observability Store   (Supabase audit tables)
  → response rendered into the role's dashboard
```

---

## Five role dashboards

| Role | Sees | Cannot see |
|---|---|---|
| **Doctor** | full clinical case, risk score, injury history, medical notes, clearance status, AI rec; approve/reject/modify plans | — |
| **Physical Therapist** | rehab-relevant injury history, workload, risk level, rehab recs, PT notes; assign aide tasks | full diagnosis / clearance reasoning |
| **PT Aide** | assigned exercises, basic restrictions, session completion | medical notes, imaging, diagnosis, clearance |
| **Team Ops Admin** | scheduling, general availability category, staff assignments, follow-up status | detailed medical info |
| **System Admin** | users, roles, logs, guardrail/checkpoint results, alarms, **observability metrics — p95 latency · $/run · err% · eval pass rate (Pillar 4)**, system health | clinical detail (break-glass only) |

Full table-level access matrix in [DATA_MODEL.md](DATA_MODEL.md §5).

---

## Core inventory (at a glance)

- **Data layer:** France 26-squad (10 Featured) across `players`, `public_player_stats`, `injury_history`, `synthetic_workload_signals`, `clinical_notes`, `risk_scores`, `news_items`, `rehab_plans/tasks` → [DATA_MODEL.md](DATA_MODEL.md)
- **Model:** ~15 features → `Low/Moderate/High` soft-tissue risk, decision-support only → [ML_MODEL.md](ML_MODEL.md)
- **Harness:** 8 components, 6 agents, 9 tools, 10 guardrails, 10 checkpoints, alarms, observability → [HARNESS.md](HARNESS.md)

---

## Build scope — 4.5-hour demo build

Time-boxed for a working, **defensible harness demo** (not full production):

- **Hour 1 — Data:** France 26-roster table; 8–10 Featured demo cases; synthetic workload signals (Featured only); seed news flags for 2–3 players.
- **Hour 2 — Model + risk tool:** trained/prototype model → `risk_score`, `risk_level`, `top_risk_factors`; wire to `risk_score_tool`.
- **Hour 3 — Harness core:** Material Handler, role-access filtering, Tool Registry, Guardrail Runner + Checkpoint Runner.
- **Hour 4 — Dashboards + demo flow:** 5 role views; same player across all roles; unsafe return-to-play request demo.
- **Final 30 min — Polish + defense:** HARNESS summary, architecture graph, sample alarm output, record the blocked-clearance workflow.

### Minimum demo requirements (if time runs short)
1. France roster table · 2. one Featured case (Mbappe or Saliba) · 3. role-based output differences · 4. one risk score · 5. one blocked clearance request · 6. one structured alarm · 7. observability log of what happened.

---

## Demo flow

One Featured case (e.g. `mbappe_france`, sprint-load / hamstring) viewed through all five dashboards — each sees only its slice. Plus two edge cases: the **blocked clearance** — *"Can this player return to full match play tomorrow?"* (`dembele_france`) → `clearance_policy` fails → `CLEARANCE_DECISION_BLOCKED` alarm → safe, doctor-review-required response — and the **news flag** (`saliba_france` back-pain news → review-only). Fully logged. Lifecycle detail in [HARNESS.md](HARNESS.md §10).

---

## Defense

> **The agents do the sports-medicine work, but the harness controls the risk.**

- Full France squad for realism, but only **Featured** demo cases for the first build — avoids scope creep.
- The model is trained/prototyped on **broader** football/injury data, not only 26 players.
- Synthetic medical/GPS-style workload data is **intentional** — real team medical data is private.
- The agent does **not** diagnose or clear players; the harness routes high-risk/clearance cases to human review.
- Strongest moment: the agent tries to clear a player and the harness **blocks it, logs it, and escalates it**.

> InjuryShield AI is not just an injury-risk chatbot. It is a role-aware agent harness that controls how sports-medicine agents access tools, handle sensitive data, follow medical guardrails, trigger alarms, and produce auditable recommendations — over a hybrid of public football data and safely simulated internal medical signals.
