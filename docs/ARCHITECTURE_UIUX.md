# prehab (InjuryShield AI) — Architecture for UI/UX

> **Audience:** Design / UI / UX team.
> **Purpose:** everything you need to design the product without reading the engineering specs. This is the design-facing companion to the technical docs ([ARCHITECTURE.md](ARCHITECTURE.md), [DATA_MODEL.md](DATA_MODEL.md), [ML_MODEL.md](ML_MODEL.md), [HARNESS.md](HARNESS.md)).
> **Status:** design phase. One screen exists so far (Doctor dashboard, [design/doctor-dashboard.png](../design/doctor-dashboard.png)); the other 4 dashboards + data-entry forms are what we need from you.
> _Last updated: 2026-06-13_

---

## 1. What we're building (in plain terms)

A **soccer sports-medicine web app** for the **France national team**. Staff (doctors, physios, aides, ops, admins) open a player and get an **AI-assisted injury-risk review**: how likely a player is to pick up a **soft-tissue injury** (hamstring, calf, thigh — the kind tied to workload and fatigue), what's driving that risk, and what to do about it.

There's an AI assistant under the hood, **but the headline is safety, not the chatbot**. The product is designed so the AI can *advise* but can never *decide* — it can never clear a player to play, never diagnose. A human always signs off. **A lot of the UX work is making that boundary visible and trustworthy.**

Two kinds of data sit behind every screen, and the UI should never blur them:
- **Public football data** — identity, club, appearances, minutes, past injuries, news. Factual, refreshed automatically.
- **Private medical/training signals** — fatigue, soreness, sleep, sprint load, clinical notes, clearance status. Sensitive. Entered by staff, shown only to roles allowed to see it.

---

## 2. The core design idea: one player, five different views

This is the most important concept for design. **The same player record looks different depending on who's logged in.** Each role sees only the slice of data their job needs — and the UI should make the hidden parts feel intentional, not broken.

```
                       ┌─────────────────────────────────────┐
                       │   Kylian Mbappé — France #10        │
                       │   (one underlying player record)     │
                       └─────────────────────────────────────┘
                                       │
        ┌──────────────┬───────────────┼───────────────┬──────────────┐
        ▼              ▼               ▼               ▼              ▼
   ┌─────────┐   ┌──────────┐   ┌───────────┐   ┌───────────┐  ┌────────────┐
   │ Doctor  │   │ Physio   │   │ PT Aide   │   │ Team Ops  │  │ Sys Admin  │
   │ full    │   │ rehab +  │   │ exercises │   │ schedule  │  │ logs,      │
   │ clinical│   │ workload │   │ + tasks   │   │ + avail.  │  │ alarms,    │
   │ review  │   │ subset   │   │ only      │   │ category  │  │ users      │
   └─────────┘   └──────────┘   └───────────┘   └───────────┘  └────────────┘
        see          see            see              see            see
       most         a lot         very little     scheduling     no clinical
                                                     only          detail
```

So you are not designing one app — you're designing **five role experiences over a shared design system**. Same visual language, navigation, and components; different content density and permissions per role.

---

## 3. The five dashboards

For each role below: what they **see**, what's **hidden**, and what they can **do** (their actions/buttons). The "hidden" column matters as much as "sees" — designers decide how absent data reads (locked, omitted, or "you don't have access").

### 3.1 Doctor — the most complete view
*The reference screen already designed: [design/doctor-dashboard.png](../design/doctor-dashboard.png).*

| Sees | Hidden | Can do |
|---|---|---|
| Full clinical case: risk score + level, full injury history, medical notes, clearance status, the AI's recommendation, news flags | Nothing meaningful is hidden from the doctor | **Approve / Reject / Modify** an AI-drafted plan or recommendation; clear/return-to-play decisions (with required review); write clinical notes |

Components on this screen: profile header, **injury-risk card** (score + level + top risk factors), **injury-history timeline**, **medical notes**, **clearance-status card with the AI recommendation + Approve / Reject / Modify** controls.

### 3.2 Physical Therapist (Physio)

| Sees | Hidden | Can do |
|---|---|---|
| Rehab-relevant injury history, workload, **risk level** (not the full score breakdown), AI rehab suggestions, PT notes, news flags | Full diagnosis and the clearance reasoning the doctor sees | Create/edit **rehab plans**; write PT notes; **assign tasks to a PT aide** |

### 3.3 PT Aide — narrowest view

| Sees | Hidden | Can do |
|---|---|---|
| Assigned **exercises**, basic restrictions, today's sessions, player **name only** | Medical notes, imaging, diagnosis, risk scores, clearance — all clinical detail | Mark sessions/exercises **complete**; log session notes (non-clinical) |

This is the simplest, most task-focused screen — think checklist, not clinical record.

### 3.4 Team Ops Admin

| Sees | Hidden | Can do |
|---|---|---|
| Scheduling, a general **availability category** (e.g. Available / Modified / Out — *not* the medical reason), staff assignments, follow-up status, news flags | Detailed medical info, risk scores, notes | Manage scheduling and availability; assign staff |

The key nuance: ops sees *that* a player is limited, never *why* medically.

### 3.5 System Admin

| Sees | Hidden | Can do |
|---|---|---|
| Users, roles, **activity logs**, guardrail/checkpoint results, **alarms**, **observability metrics (Pillar 4)**, system health | Clinical detail (only via explicit "break-glass" access) | Manage users/roles; review the audit trail, alarms, and reliability metrics |

This is an ops/observability console, visually distinct from the clinical dashboards — tables, logs, status indicators, alarm feed.

#### Observability — Pillar 4 (must be visible on the System Admin side)

> **If you can't see it, you can't fix it.** Agents fail in non-obvious ways across many steps. The harness emits a **structured span per model and tool call** so staff can **replay, alert, and score** any run. Surface these **four signals** as a scorecard at the top of the admin view — big-number cards in the house visual language — each filterable by model / tool / role / time window:

| | Card | Meaning | Source |
|---|---|---|---|
| **p95** | Latency | 95th-percentile latency **per model & tool span** | `model_calls.latency_ms`, `tool_calls.latency_ms` |
| **$/run** | Token cost | input + output token cost, **per trace/run** | `agent_runs.cost_usd` (rolled up from `model_calls`) |
| **err%** | Tool error rate | tool **failures & retries** ÷ tool calls | `tool_calls.status`, `tool_calls.retries` |
| **eval** | Pass rate | **pass rate** scored vs. a test set | `eval_runs.pass_rate` |

Beneath the scorecard: a **span / trace explorer** (drill into a single run's model + tool spans to replay it step by step), the severity-colored **alarm feed**, and the guardrail/checkpoint results table. All of this is OBS-tier data — System Admin only (see [DATA_MODEL.md §4](DATA_MODEL.md)).

**System-health strip (top bar).** For System Admin only, mirror the four signals as a compact strip in the top bar — four tiny chips (`p95` · `$/run` · `err%` · `eval`), each showing the current value plus a **green / amber / red** status dot against its alert threshold — so overall health is visible at a glance from any admin screen. Clicking the strip opens the full observability console. It's an at-a-glance summary, not a replacement for the scorecard. (Visible only to System Admin; other roles never see it.)

> Full field-by-field permission matrix lives in [DATA_MODEL.md §5](DATA_MODEL.md). Use it when a screen needs an exact answer on "can this role see this field."

---

## 4. Data entry (intake) — built into each dashboard

Private data (workload signals, clinical notes, rehab plans) has no public source — **staff type it in.** Rather than a separate 6th "data entry" role, **each dashboard has the forms for the data that role is allowed to write.** You can only log what you can see.

Design principles to honor:
- **Humans author medical data via forms; the AI only reads and drafts.** The AI never silently writes a clinical record. When the AI proposes something, it lands in an *editable draft* a human approves — never a saved fact.
- Logging a new workload entry **triggers a fresh risk score** behind the scenes — so design for a "recalculating / updated" state on the risk card.
- Forms are **role-scoped**: a physio's intake form ≠ a doctor's ≠ an aide's.

(The exact placement — inline panels vs. modal vs. a dedicated tab per dashboard — is still open; propose what fits your layout.)

---

## 5. Reusable components / surfaces to design

These recur across roles. Designing them once as system components will save the most time:

| Component | Where it appears | Notes for design |
|---|---|---|
| **Risk card** | Doctor (full), Physio (level only) | Score + level + ranked **top risk factors**. See display rules in §7. |
| **Injury-history timeline** | Doctor, Physio (subset) | Chronological past injuries; flag soft-tissue ones. |
| **Clearance-status card** | Doctor | Shows status + the AI recommendation + **Approve / Reject / Modify**. The decision is the human's. |
| **AI recommendation block** | Doctor, Physio | Always visibly labeled as *AI-drafted, pending human review* — never presented as a final answer. |
| **News flag** | Doctor, Physio, Ops | A "something in the news to review" chip/banner — *review prompt only*, never a diagnosis. |
| **Blocked / escalated state** | Doctor (mainly) | When the AI is stopped from overstepping (e.g. tries to clear a player) — see §6. |
| **Human Review Queue** | Doctor, Physio | A list of cases the system flagged for human sign-off. |
| **Availability badge** | Ops, all | Available / Modified / Out — the medically-neutral version of status. |
| **Observability scorecard (Pillar 4)** | System Admin | Four big-number cards — `p95` latency · `$/run` token cost · `err%` tool-error rate · `eval` pass rate — over a span/trace explorer. |
| **System-health strip** | System Admin (top bar) | Compact `p95` · `$/run` · `err%` · `eval` chips with green/amber/red status dots; click → full console. At-a-glance only. |
| **Audit/alarm feed** | System Admin | Log rows + severity-colored alarm entries. |
| **Empty / no-access state** | Everywhere | How a hidden field or empty section reads per role. |

---

## 6. The states that make this product special

The differentiator is **safety behavior**, so these states deserve real design attention — they're the "hero moments," not edge cases.

1. **AI recommendation, pending review** — the normal case. The AI has drafted advice; a human must Approve / Reject / Modify. Must never look like a settled decision.

2. **Blocked clearance (the signature moment).** Someone asks *"Can this player return to full match play tomorrow?"* The AI is **not allowed to answer that** — the system blocks it, logs it, and routes it to a human (doctor). The UI should show a calm, trustworthy "this needs a doctor's review — the assistant can't make this call" state, **not** an error. This is the single most important screen for the product story.

3. **News flag → review.** A news item (e.g. "player missed training with back discomfort") surfaces as a **review prompt**. It must clearly read as *worth a look*, never as *the player is injured*.

4. **Restricted / hidden data.** When a role can't see something, design the intentional absence (e.g. an aide opening a player sees tasks, not diagnosis).

5. **Recalculating risk.** After new workload data is entered, the risk score updates — show the transition.

6. **Empty states.** Roster-only players (see §8) have profile + stats but **no** medical/workload data — those sections should read as "no data," cleanly.

---

## 7. Data display rules designers must follow

- **Risk score:** the model emits **0–1**; **display it as 0–100** in the UI (a 0.42 → "42"). Pair the number with the **level** (Low / Moderate / High) and a consistent color scale.
- **Risk is about soft-tissue injuries** (hamstring/calf/thigh, workload-driven). Past injuries of other types (e.g. a ligament/ACL) can appear as *historical context* in the timeline, but the **live risk reads as soft-tissue**. Don't let a historical ACL note imply the current risk is about ligaments.
- **The AI never decides.** Anywhere AI output appears, it's labeled as a draft/recommendation pending human sign-off.
- **Respect the data boundary visually.** Public vs. private/sensitive data shouldn't be visually indistinguishable — sensitive medical data lives in clearly clinical contexts, never leaks into ops/aide views.
- **Top risk factors** come ranked (e.g. "sprint-load change," "fatigue," "prior hamstring") — design them as a short, scannable list, strongest first.

---

## 8. Players to use in mockups

Use **real France squad players**, not invented names. The squad is the full 26; **10 are "Featured"** (they have full demo data — use these in any screen showing risk/medical detail). The rest are "Roster" (profile + stats only — good for list/empty-state examples).

**Featured players (use these for rich screens):**

| Player | Use them to show… |
|---|---|
| **Kylian Mbappé** | the flagship high-risk case (sprint-load + hamstring) — the happy-path full review |
| **Ousmane Dembélé** | the **blocked-clearance** moment (soft-tissue risk, "can he play tomorrow?") |
| **William Saliba** | the **news-flag** review state (back-pain news) |
| Mike Maignan | a **goalkeeper** (different risk profile — lower sprint-driven risk) |
| Olise, Barcola, Théo Hernández, Koundé, Tchouaméni, Zaïre-Emery | additional Featured cases for variety |

Full roster + scenario tags in [DATA_MODEL.md §2](DATA_MODEL.md).

---

## 9. The demo journey (the screens that must exist)

Design around this narrative — it's how the product gets shown:

1. **Open a Featured player (Mbappé)** as a **Doctor** → full review: risk card, factors, history, notes, clearance card with AI rec + Approve/Reject/Modify. *(This screen exists.)*
2. **Same player, other roles** → physio sees rehab+workload; aide sees tasks; ops sees an availability category; admin sees the logs. *Shows the "five views of one player" idea.*
3. **Ask the blocked question** ("return to full match play tomorrow?" on Dembélé) → the **blocked-clearance** state → routed to human review. *The signature safety moment.*
4. **News flag** (Saliba) → review prompt on the doctor/physio dashboard.
5. **System Admin view** → the whole thing was logged: who asked what, what the AI did, what got blocked. *Closes the trust loop.*

---

## 10. Reference prototype (visual reference only)

A full interactive prototype exists. Use it as a **visual / UX reference** only — look-and-feel, layout, and the role-aware states. It is **not** the product, and its **data is not canonical** (use the original [DATA_MODEL.md §2](DATA_MODEL.md) squad — the prototype's roster was a throwaway placeholder). Final UI is **designed in Pencil** (`.pen` + PNG in `design/`), then built in **Next.js**.

🔗 **`https://vivid-display-workshop.lovable.app`** (built in Lovable — reference only)

**Route map:**
| Route | Screen |
|---|---|
| `/` | Marketing / mood-board / visual-language page |
| `/app` → `/app/players` | Staff console — France squad list (role-aware) |
| `/app/players/:id` | Player detail, role-aware (e.g. `/app/players/dembele_france`, `/mbappe_france`, `/saliba_france`) |
| `/app/queue` | Human Review Queue |

**Role switcher** (top-right "Viewing as"): Doctor · Physical Therapist · PT Aide · Team Ops · System Admin — re-renders the same player per role, including the "Not visible to your role" no-access states.

What's already built there: the "five views of one player," the **blocked-clearance** safety state, AI-drafted rec + Approve/Reject/Modify, the risk card (0–1→0–100), per-role intake forms, and the squad list (10 Featured + 16 Roster). _Note: data is mocked and the safety/harness behavior is simulated in the front-end — it gets re-implemented server-side in the real build._

### Status

| Status | Item |
|---|---|
| ✅ Done | Interactive prototype (all 5 role views, key states) — the spec above |
| ✅ Done | Doctor dashboard concept ([design/doctor-dashboard.png](../design/doctor-dashboard.png)) |
| ⬜ Next | Generate the 5 dashboards + intake forms + blocked-clearance view in **Pencil** (original DATA_MODEL.md Featured players) |
| ⬜ Next | Build the screens in Next.js wired to real Supabase data + the server-side harness |
| ⬜ Polish | News-flag review state, additional empty/error states as they come up |

---

## 11. Out of scope (don't design these)

- A patient/player-facing app — this is **staff-only**.
- A general medical-records (EHR) system — scope is injury-risk review, rehab, and scheduling.
- A real-time chat/messaging product — the AI works inside structured reviews, not a chat thread.
- Anything that lets the AI make a final clinical decision — by design, that doesn't exist.

---

## 12. Mini-glossary (for designers)

- **Soft-tissue injury** — muscle injuries (hamstring/calf/thigh) tied to workload/fatigue; what the risk model is about.
- **Clearance** — the medical OK for a player to return to full play. **Only a doctor decides; the AI never can.**
- **Risk level** — Low / Moderate / High bucket that accompanies the 0–100 score.
- **Featured vs. Roster player** — Featured = full demo data (use for rich screens); Roster = profile/stats only (use for lists/empty states).
- **Guardrail / blocked / escalated** — the safety system stopping the AI from overstepping and routing to a human. Surfaces as the §6.2 state.
- **Human Review Queue** — cases parked for a human to sign off on.
- **Intake** — staff entering the private workload/medical data by hand.
</content>
</invoke>
