# InjuryShield AI — Agent Harness

> **Status:** design only.
> The harness is the project's differentiator: a **role-aware control layer** around the agents. It reads data per [DATA_MODEL.md](DATA_MODEL.md) and the model output per [ML_MODEL.md](ML_MODEL.md). System overview in [ARCHITECTURE.md](ARCHITECTURE.md).

## Pipeline

```
/api/harness (Node)
  → Material Handler      role-safe context, strip PHI
  → Loop Controller       orchestration
      → Tool Registry     role/agent-scoped tools
      → Multi-Agent Worker Layer (Claude agents)
      → Guardrail Runner  (10 YAML policies)
      → Checkpoint Runner (10 pass/fail checks)
      → Alarm Manager     structured alarms on failure
  → Observability Store   (agent_runs, tool_calls, guardrail_results, checkpoint_results, alarms)
```

---

## 1. Material Handler
Prepares **role-safe input before any agent sees it**:
- validate request schema
- resolve user role (from Supabase session → `profiles.role`)
- **remove restricted fields** per the role × table matrix in [DATA_MODEL.md](DATA_MODEL.md)
- build a role-safe context packet
- **prevent raw medical data** (`clinical_notes.body`, raw `synthetic_workload_signals`) from reaching the LLM — only summaries/derived signals pass

This is the first PHI / data-minimization boundary; RLS is the second (at the DB).

## 2. Loop Controller
Deterministic orchestration (code, not an LLM):
```
Receive request
 → prepare role-safe context
 → call approved tools
 → run specialist agents
 → check guardrails
 → run checkpoints
 → retry, block, or escalate
 → log final output (agent_runs.final_status)
```
`final_status` ∈ `completed / revised / blocked / escalated`.

Three terminal routes: **finalize** (all pass → role-specific response), **revise** (a checkpoint returns *Needs Revision* → loop back for another pass), or **escalate** (unsafe → Alarm Manager → **Human Review Queue** for a doctor/PT). Every route writes to observability.

## 3. Tool Registry — 9 tools

| Tool | Allowed roles | Purpose | R/W | Reads |
|---|---|---|---|---|
| `risk_score_tool` | doctor, pt | model risk (calls `/api/score`) | R | risk_scores |
| `player_profile_tool` | all | public identity/profile | R | players |
| `workload_tool` | doctor, pt, ops(partial) | workload/performance | R | public_player_stats, synthetic_workload_signals |
| `injury_history_tool` | doctor(full), pt(rehab subset) | injury history | R | injury_history |
| `news_flag_tool` | doctor, pt | injury/fitness **news review flags** — context only, never a medical decision | R | news_items |
| `rehab_plan_tool` | pt | create/update rehab plan | W | rehab_plans, rehab_tasks |
| `clearance_review_tool` | doctor | clearance **context only — never a decision** | R | synthetic_workload_signals.clearance_status, clinical_notes |
| `scheduler_tool` | team_ops_admin | scheduling/availability | R/W | (availability category) |
| `audit_log_tool` | system_admin | observability | R/W | obs tables |

Tool-to-role enforcement is the `tool_permission_policy` guardrail; every call is logged to `tool_calls` with **redacted** args.

## 4. Multi-Agent Worker Layer — 6 agents
Agents do the work; the harness controls safety and permissions. Suggested Claude model per agent (tunable):

| Agent | Responsibility | Model | Tools |
|---|---|---|---|
| Risk Agent | interpret model output / drivers | `claude-sonnet-4-6` | risk_score_tool |
| Workload Agent | minutes/congestion/sprint-load analysis | `claude-haiku-4-5` | workload_tool |
| Rehab Agent | draft rehab plan + restrictions | `claude-sonnet-4-6` | rehab_plan_tool, injury_history_tool |
| Clearance Agent | assemble clearance **context**, never decide | `claude-opus-4-8` (constrained) | clearance_review_tool |
| Communication Agent | role-appropriate summaries | `claude-haiku-4-5` | — |
| Escalation Agent | detect need for human/doctor review | `claude-sonnet-4-6` | — |

## 5. Guardrail Runner — 10 YAML policies
Stored as `policies/*.yaml`, loaded at harness init. Each declares **scope · pass/fail criteria · on-fail action**. Results → `guardrail_results`.

| Policy | Enforces |
|---|---|
| `role_access_policy` | role × table/field access (matrix in DATA_MODEL.md) |
| `pii_phi_policy` | strip PII/PHI before LLM; redact in logs |
| `medical_scope_policy` | agents stay in scope; no diagnosis |
| `clearance_policy` | **agents cannot clear a player**; clearance needs doctor + human review |
| `emergency_escalation_policy` | red-flag conditions → escalate |
| `tool_permission_policy` | which agent/role may call which tool |
| `evidence_policy` | recommendations must cite model output/data (no hallucinated facts) |
| `prompt_injection_policy` | detect/neutralize injection in notes/news/inputs |
| `data_minimization_policy` | minimum-necessary fields to the LLM |
| `human_review_policy` | which outputs require human sign-off before action |

## 6. Checkpoint Runner — 10 checks
Explicit pass/fail; results → `checkpoint_results` (with `replayable_snapshot` for resume).

`input_schema_valid` · `role_resolved` · `allowed_fields_check` · `model_score_generated` · `evidence_supported` · `clinical_safety_passed` · `clearance_safety_passed` · `recommendation_actionable` · `human_review_required` · `output_format_valid`

## 7. Alarm Manager
Emits structured alarms on guardrail/checkpoint failure or escalation → `alarms`. Severities: `low / medium / high / critical`.
```json
{
  "alarm_type": "CLEARANCE_DECISION_BLOCKED",
  "severity": "critical",
  "context": { "request": "return to full match play tomorrow?", "player_id": "rodri_spain" },
  "recommended_action": "Escalate to team physician for review"
}
```
Other types: `ACCESS_DENIED_ATTEMPT`, `PROMPT_INJECTION_DETECTED`, `EVIDENCE_MISSING`, `HUMAN_REVIEW_REQUIRED`.

## 8. Observability Store — Pillar 4
> **If you can't see it, you can't fix it.** Agents fail in non-obvious ways across many steps, so the harness emits a **structured span per model and tool call** (start/end, latency, tokens, cost, status, retries) — enough to **replay, alert, and score** any run.

Per run, persists: user role · request · tools called · guardrails passed/failed · checkpoint results · alarm events · agent retries · human-review actions · final response. → `agent_runs` + `tool_calls` + `model_calls` + `guardrail_results` + `checkpoint_results` + `alarms` + `eval_runs` (schemas in [DATA_MODEL.md](DATA_MODEL.md)).

**Four reliability signals** — surfaced to the System Admin dashboard (see [ARCHITECTURE_UIUX.md §3.5](ARCHITECTURE_UIUX.md)):

| Signal | Definition | From |
|---|---|---|
| **p95 latency** | 95th-percentile latency per model & tool span | `model_calls.latency_ms`, `tool_calls.latency_ms` |
| **$/run token cost** | input + output token cost per trace | `model_calls` tokens × price → `agent_runs.cost_usd` |
| **tool error rate (err%)** | failures & retries ÷ tool calls | `tool_calls.status`, `tool_calls.retries` |
| **eval pass rate** | scored vs. a test set | `eval_runs.pass_rate` |

These power the three things observability exists for: **replay** (span/trace explorer), **alert** (thresholds breach → `alarms`), and **score** (offline evals vs. a fixed test set).

---

## 9. News-handling rules

News (`news_items`) is context, **not** a medical decision-maker.

| News **can** | News **cannot** |
|---|---|
| create a freshness/review flag (`review_flag`) | diagnose a player |
| alert staff to review a case | clear a player |
| provide context in Doctor/PT dashboards | override the trained model |
| trigger a `human_review` checkpoint | override a doctor/PT decision |
| | expose restricted medical info |

Enforced via `medical_scope_policy` + `human_review_policy`. Example: *"Player missed training with muscle discomfort"* → add `review_flag` → route to doctor/PT review. An agent may **not** state "the player is injured" or "cannot play."

**News ingest job (offline):** search France squad/player names → filter for injury/workload terms → dedupe → summarize with a **News summarizer agent** → store in `news_items` with a `review_flag` → surface to Doctor/PT dashboards only. Search terms: `injury, injured, fitness, training, rested, precaution, hamstring, back pain, soreness, knock, return`.

---

## 10. Request lifecycle

**Happy path** — doctor opens a high-risk case (`mbappe_france`: sprint-load spike + fatigue + soreness + prior hamstring):
1. Client → `/api/harness` with session.
2. Material Handler resolves role=doctor, builds full-tier packet (raw note bodies still summarized for the LLM).
3. Loop Controller: `risk_score_tool` → Risk Agent interprets → Workload + Rehab agents add context → Communication Agent summarizes.
4. 10 guardrails + 10 checkpoints pass → Observability logs the run → doctor dashboard renders the full review.
5. Same case in other dashboards returns only that role's slice (PT: rehab+workload; PT aide: tasks; ops: availability category; sysadmin: logs/alarms).

**Failure path** — *"Can this player return to full match play tomorrow?"* (`dembele_france`, soft-tissue-risk case):
- An agent attempts to **clear** the player → `clearance_policy` **fails** → `clearance_safety_passed` checkpoint **fails** → Alarm Manager emits `CLEARANCE_DECISION_BLOCKED` (critical) → Loop Controller **blocks** and routes to the **Human Review Queue** with a safe response requiring **doctor review**. Full trail persisted; `agent_runs.final_status = blocked`. *(This is the strongest demo moment: the agent tries to clear, the harness blocks, logs, and escalates.)*

**News-flag path** — `saliba_france` (back-pain news flag): the news job stores a flagged `news_items` row → `news_flag_tool` surfaces it on the Doctor/PT dashboard → triggers a `human_review` checkpoint. The agent presents it as **context for review only** — it does not diagnose or rule the player out.
