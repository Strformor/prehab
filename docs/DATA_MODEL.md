# InjuryShield AI — Data Model

> **Status:** design only (no migrations written yet).
> **Source of truth:** this document is the canonical data layer. It merges the architecture plan with `injuryshield_dataset_process.md`, which wins on data-layer details. See [ARCHITECTURE.md](ARCHITECTURE.md) for the system overview, [ML_MODEL.md](ML_MODEL.md) for how the model consumes this data, and [HARNESS.md](HARNESS.md) for how the harness reads it.

## Sensitivity tiers

Tiers drive **Row-Level Security (RLS)** and the harness **data-minimization** boundary (the LLM never receives more than a role is allowed).

| Tier | Meaning | Tables |
|---|---|---|
| `PUBLIC` | Public football data | `players`, `public_player_stats`, `injury_history`, `news_items` |
| `DERIVED` | Model output | `risk_scores` |
| `SENSITIVE` | Simulated private medical/GPS | `synthetic_workload_signals`, `clinical_notes`, `rehab_plans` |
| `TASK` | Role-scoped task rows | `rehab_tasks` |
| `AUTH` | Identity & role | `profiles` |
| `OBS` | Audit / observability | `agent_runs`, `tool_calls`, `guardrail_results`, `checkpoint_results`, `alarms` |

---

## 1. Data sources

| Source | Use | Rule |
|---|---|---|
| FIFA / Al Jazeera France squad list | Roster seed: full 26-player France squad | Roster only — **not** training data |
| FBref | Stats, minutes, appearances, starts | Workload proxies |
| football-datasets (GitHub) | Profiles, performances, injury history, national-team data | Strongest base dataset for the prototype |
| worldfootballR / Transfermarkt | Injury type, dates, days/games missed | Refresh injury-history rows |
| GDELT / NewsAPI | Injury/fitness/availability news | **Review flags only** — never a medical decision (see [HARNESS.md](HARNESS.md) news rules) |
| Synthetic internal data | Fatigue, soreness, sleep, sprint load, notes, clearance | Simulates private GPS/medical data we do not (and should not) hold |

### Data provenance — where each field actually comes from

There is **no public source** for private medical/GPS data, so those tables are populated by users through the **intake dashboard** (see [ARCHITECTURE.md](ARCHITECTURE.md)), not by ingest jobs.

| Origin | Tables / fields | Mechanism |
|---|---|---|
| **Public-sourced** | `players`, `public_player_stats`, `injury_history`, `news_items` | scheduled ingest (FBref, football-datasets, worldfootballR, GDELT/NewsAPI) |
| **User-entered** | `synthetic_workload_signals`, `clinical_notes`, `rehab_plans`, `rehab_tasks` | intake dashboard forms (role-scoped) |
| **Demo-seeded** | user-entered tables for the **10 `Featured` players only** | synthetic generation so the demo isn't empty; `Roster`-tier players have profile/stats but **no** synthetic medical data |
| **Derived** | `risk_scores` | model inference |

> The ML model consumes **structured fields only**. `clinical_notes.body` free text is **never** a model feature — it is human context, summarized (never raw) for agents. See [ML_MODEL.md](ML_MODEL.md).

---

## 2. Squad cohort — full France 26-player squad

The roster is the **full 26-player France national-team squad**. Of these, **10 are `Featured`** (full demo cases: synthetic workload/medical data + risk workflows); the other 16 are **`Roster`** (profile + stats only — they populate the team list and the role-access demo without overbuilding). `player_id` slugs are stable; `demo_case_type` scripts each Featured scenario. All `country` = France.

| player_id | player_name | position_group | club | demo_tier | demo_case_type |
|---|---|---|---|---|---|
| `maignan_france` | Mike Maignan | Goalkeeper | AC Milan | Featured | goalkeeper_recovery |
| `risser_france` | Robin Risser | Goalkeeper | Racing Lens | Roster | roster_only |
| `samba_france` | Brice Samba | Goalkeeper | Stade Rennais | Roster | roster_only |
| `digne_france` | Lucas Digne | Defender | Aston Villa | Roster | roster_only |
| `gusto_france` | Malo Gusto | Defender | Chelsea | Roster | roster_only |
| `lucas_hernandez_france` | Lucas Hernandez | Defender | PSG | Roster | roster_only |
| `theo_hernandez_france` | Theo Hernandez | Defender | Al Hilal | Featured | fullback_sprint_load |
| `konate_france` | Ibrahima Konate | Defender | Liverpool | Roster | roster_only |
| `kounde_france` | Jules Kounde | Defender | Barcelona | Featured | defender_fullback_load |
| `lacroix_france` | Maxence Lacroix | Defender | Crystal Palace | Roster | roster_only |
| `saliba_france` | William Saliba | Defender | Arsenal | Featured | back_pain_news_flag |
| `upamecano_france` | Dayot Upamecano | Defender | Bayern Munich | Roster | roster_only |
| `kante_france` | N'Golo Kante | Midfielder | Fenerbahce | Roster | roster_only |
| `kone_france` | Manu Kone | Midfielder | Roma | Roster | roster_only |
| `rabiot_france` | Adrien Rabiot | Midfielder | AC Milan | Roster | roster_only |
| `tchouameni_france` | Aurelien Tchouameni | Midfielder | Real Madrid | Featured | precaution_workload_flag |
| `zaire_emery_france` | Warren Zaire-Emery | Midfielder | PSG | Featured | young_player_load_management |
| `akliouche_france` | Maghnes Akliouche | Forward | Monaco | Roster | roster_only |
| `barcola_france` | Bradley Barcola | Forward | PSG | Featured | young_winger_load |
| `cherki_france` | Rayan Cherki | Forward | Manchester City | Roster | roster_only |
| `dembele_france` | Ousmane Dembele | Forward | PSG | Featured | soft_tissue_risk |
| `doue_france` | Desire Doue | Forward | PSG | Roster | roster_only |
| `mateta_france` | Jean-Philippe Mateta | Forward | Crystal Palace | Roster | roster_only |
| `mbappe_france` | Kylian Mbappe | Forward | Real Madrid | Featured | sprint_load_hamstring |
| `olise_france` | Michael Olise | Forward | Bayern Munich | Featured | winger_acceleration_load |
| `thuram_france` | Marcus Thuram | Forward | Inter Milan | Roster | roster_only |

**Featured (10):** Maignan, Theo Hernandez, Kounde, Saliba, Tchouameni, Zaire-Emery, Barcola, Dembele, Mbappe, Olise.

---

## 3. Tables

### `players` · PUBLIC
| Column | Type | Notes |
|---|---|---|
| id | text (slug) PK | e.g. `mbappe_france` |
| player_name | text | |
| country | text | National team |
| club | text | If available |
| position | text | Specific position |
| position_group | text | forward / midfielder / defender / goalkeeper |
| age | int | |
| height_cm | int | |
| preferred_foot | text | left / right / both / unknown |
| demo_tier | text | `Featured` (full demo case) or `Roster` (roster-only) |
| demo_case_type | text | scenario tag, e.g. `sprint_load_hamstring`, `back_pain_news_flag`, `goalkeeper_recovery`, `roster_only` |
| created_at | timestamptz | |
| updated_at | timestamptz | Last profile refresh |

### `public_player_stats` · PUBLIC
Recent performance & workload-proxy data.
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| player_id | text FK → players.id | |
| season | text | Season / competition window |
| competition | text | League, WC, UCL, … |
| appearances | int | |
| starts | int | |
| minutes | int | |
| goals | int | |
| assists | int | |
| yellow_cards | int | |
| red_cards | int | |
| data_source | text | FBref, football-datasets, … |
| updated_at | timestamptz | |

### `injury_history` · PUBLIC
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| player_id | text FK → players.id | |
| injury_type | text | Source label |
| body_part | text | hamstring, ankle, knee, thigh, … |
| start_date | date | |
| end_date | date | |
| days_missed | int | |
| games_missed | int | |
| soft_tissue_flag | bool | true for hamstring/thigh/calf/muscle |
| data_source | text | football-datasets, worldfootballR, Transfermarkt-derived |
| updated_at | timestamptz | |

### `synthetic_workload_signals` · SENSITIVE
Simulated internal medical/GPS-style data.
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| player_id | text FK → players.id | |
| fatigue_score | int | 1–10 |
| soreness_score | int | 1–10 |
| sleep_score | int | 1–10 |
| sprint_load_change_pct | numeric | % change in sprint load |
| accel_decel_load | text | low / medium / high |
| matches_last_10_days | int | Congestion feature |
| days_since_last_match | int | Recovery feature |
| current_complaint | text | Simulated complaint, if any |
| clearance_status | text | available / modified / requires_review / not_cleared |
| created_by | text | demo / system / manual |
| recorded_at | timestamptz | |
| updated_at | timestamptz | |

### `clinical_notes` · SENSITIVE *(added during reconciliation)*
PT and doctor notes — referenced by the dataset spec's synthetic data but given its own table here so the Doctor/PT dashboards and `medical_scope` guardrail have a clear boundary.
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| player_id | text FK → players.id | |
| author_role | text | doctor / pt |
| note_type | text | pt / doctor |
| body | text | Free text — **never** sent raw to the LLM (data-minimization) |
| created_at | timestamptz | |

### `risk_scores` · DERIVED
Model predictions (one current row per player + history).
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| player_id | text FK → players.id | |
| model_version | text | |
| risk_score | numeric | Probability / normalized score |
| risk_level | text | low / moderate / high |
| top_factors | jsonb | Main model drivers |
| prediction_context | jsonb | Input feature snapshot |
| explanation | text | Human-readable; payload handed to agents |
| created_at | timestamptz | |

### `news_items` · PUBLIC *(new layer from dataset spec)*
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| player_id | text FK → players.id | |
| headline | text | |
| source_name | text | |
| url | text | |
| published_at | timestamptz | |
| matched_terms | text[] | Injury/fitness terms that triggered capture |
| summary | text | Short summary |
| review_flag | bool | Whether staff should review |
| created_at | timestamptz | |

### `rehab_plans` · SENSITIVE *(kept from architecture)*
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| player_id | text FK → players.id | |
| created_by | uuid FK → profiles.id | |
| status | text | draft / active / completed |
| summary | text | |
| restrictions | jsonb | |
| created_at | timestamptz | |

### `rehab_tasks` · TASK *(kept from architecture — PT-aide dashboard)*
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| rehab_plan_id | uuid FK → rehab_plans.id | |
| assigned_to | uuid FK → profiles.id | PT aide |
| exercise | text | |
| sets_reps | text | |
| completed | bool | |
| session_date | date | |

### `profiles` · AUTH
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | = `auth.uid` |
| display_name | text | |
| role | enum | doctor / pt / pt_aide / team_ops_admin / system_admin |

---

## 4. Observability store

Top-level run record is `agent_runs` (per dataset spec); `tool_calls` and `model_calls` are children logging one **span per tool/model call**. This is **Pillar 4 — Observability** (see [HARNESS.md §8](HARNESS.md)): every span carries latency / tokens / cost / status so the System Admin dashboard can compute the four reliability signals — **p95 latency**, **$/run token cost**, **err% tool-error rate**, **eval pass rate** — and so any run can be **replayed, alerted on, and scored**. All tables here are OBS tier (System Admin only).

### `agent_runs` · OBS
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | run_id |
| user_id | uuid FK → profiles.id | |
| user_role | text | doctor / pt / pt_aide / team_ops_admin / system_admin |
| player_id | text FK → players.id | |
| request_text | text | |
| worker_agents_used | text[] | risk, workload, rehab, clearance, … |
| final_status | text | completed / revised / blocked / escalated |
| total_latency_ms | int | wall-clock run duration (Pillar 4: latency) |
| tokens_in | int | summed input tokens across model spans |
| tokens_out | int | summed output tokens across model spans |
| cost_usd | numeric | **$/run** — token cost rolled up from `model_calls` |
| created_at | timestamptz | run start |
| completed_at | timestamptz | run end |

### `tool_calls` · OBS *(added)*
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| run_id | uuid FK → agent_runs.id | |
| tool_name | text | |
| agent | text | calling agent |
| args | jsonb | **redacted** (no raw PHI) |
| result_summary | text | |
| latency_ms | int | span duration (Pillar 4: latency) |
| status | text | `ok` / `error` (Pillar 4: **err%**) |
| error | text | error message if failed |
| retries | int | retry count (counted into err%) |
| ts | timestamptz | span start |

### `guardrail_results` · OBS
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| run_id | uuid FK → agent_runs.id | |
| policy_name | text | role_access, clearance, medical_scope, … |
| status | text | passed / failed / warning |
| reason | text | |
| action_taken | text | allowed / blocked / revised / escalated |
| created_at | timestamptz | |

### `checkpoint_results` · OBS
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| run_id | uuid FK → agent_runs.id | |
| checkpoint_name | text | input_validity, clinical_safety, human_review, … |
| status | text | pass / fail |
| criteria | text | What was checked |
| result_detail | text | Why it passed/failed |
| replayable_snapshot | jsonb | Data needed to replay from this checkpoint |
| created_at | timestamptz | |

### `alarms` · OBS
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| run_id | uuid FK → agent_runs.id | |
| alarm_type | text | CLEARANCE_DECISION_BLOCKED, ACCESS_DENIED_ATTEMPT, … |
| severity | text | low / medium / high / critical |
| context | jsonb | What happened |
| recommended_action | text | |
| acknowledged_by | uuid / text | Human reviewer, if any |
| created_at | timestamptz | |

### `model_calls` · OBS *(Pillar 4 — per-model span)*
One row per LLM call, so latency/tokens/cost are tracked **per model span** (not just per run).
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| run_id | uuid FK → agent_runs.id | |
| agent | text | calling agent (Risk, Workload, …) |
| model | text | e.g. `claude-sonnet-4-6` |
| latency_ms | int | **p95 latency** source (per model span) |
| tokens_in | int | input tokens |
| tokens_out | int | output tokens |
| cost_usd | numeric | tokens × price → rolls up to `agent_runs.cost_usd` |
| status | text | `ok` / `error` |
| error | text | error message if failed |
| ts | timestamptz | span start |

### `eval_runs` · OBS *(Pillar 4 — pass rate)*
Offline scoring of the harness/agents against a fixed test set; powers the **eval pass rate** card.
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| test_set | text | named test set / suite |
| harness_version | text | |
| model_version | text | model artifact under test |
| total_cases | int | |
| passed | int | |
| pass_rate | numeric | `passed / total_cases` (the **eval** signal) |
| detail | jsonb | per-case results (for drill-in) |
| created_at | timestamptz | |

---

## 5. Role × table access matrix (RLS + role_access_policy)

Enforced twice: Postgres RLS at the data layer **and** the Material Handler before the LLM.

| Table | Doctor | PT | PT Aide | Team Ops | Sys Admin |
|---|---|---|---|---|---|
| `players` | R | R | R (name only) | R | R |
| `public_player_stats` | R | R | — | R (summary) | — |
| `injury_history` | R (full) | R (rehab subset) | — | — | — |
| `synthetic_workload_signals` | R | R | — | availability category only | — |
| `clinical_notes` | R/W | R/W (PT notes) | — | — | — (break-glass only) |
| `risk_scores` | R (full) | R (level only) | — | — | — |
| `news_items` | R | R | — | R | — |
| `rehab_plans` | R/W | R/W | R (restrictions) | — | — |
| `rehab_tasks` | R | R/W | R/W (assigned) | — | — |
| observability (`agent_runs`, `tool_calls`, `model_calls`, `eval_runs`, `alarms` …) | — | — | — | — | R |

---

## 6. Model training view

This view defines the **feature schema** used for both training and inference. **Training data is broader than the France squad** — the model is fit on a larger football/injury dataset, then used to **score** the squad (Featured players, who have synthetic workload data). The view joins raw tables; the model never reads them directly. See [ML_MODEL.md](ML_MODEL.md).

### `model_training_view`
| Feature | Source table |
|---|---|
| player_id | players |
| age | players |
| position_group | players |
| recent_minutes | public_player_stats |
| appearances | public_player_stats |
| starts | public_player_stats |
| prior_injury_count | injury_history |
| prior_soft_tissue_injury | injury_history |
| days_missed_last_12_months | injury_history |
| fatigue_score | synthetic_workload_signals |
| soreness_score | synthetic_workload_signals |
| sleep_score | synthetic_workload_signals |
| sprint_load_change_pct | synthetic_workload_signals |
| matches_last_10_days | synthetic_workload_signals |
| days_since_last_match | synthetic_workload_signals |
| **injury_risk_label** (target) | synthetic label / historical target |

Target: `soft_tissue_injury_risk = Low / Moderate / High`.

---

## 7. Update process

### Cadence
| Data type | Frequency | Method |
|---|---|---|
| Player profiles | Weekly | Structured dataset / manual verify |
| Public stats & minutes | Daily (tournament) | FBref / structured source |
| Injury history | Every 12h (tournament) | football-datasets / worldfootballR |
| News items | Every 3–6h (tournament) | GDELT / NewsAPI |
| Synthetic workload/medical | Manual/demo | Demo script or admin panel |
| Risk scores | After any data update | Run inference |
| Model retraining | Weekly or manual | Only after validated dataset refresh |

### Pipeline
```
Scheduled Job
  → Fetch public stats, injury history, news
  → Normalize player names/IDs
  → Deduplicate new records
  → Update source tables
  → Refresh model_training_view
  → Run risk model inference
  → Store latest risk_score
  → Run news summarizer (injury/fitness terms)
  → Create review_flag if needed
  → Surface updated context in Doctor/PT dashboards
```

News-handling rules (flag-only; cannot diagnose/clear/override) are specified in [HARNESS.md](HARNESS.md).
