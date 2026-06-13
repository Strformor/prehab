# InjuryShield AI — ML Risk Model

> **Status:** design only (no training code yet).
> Reads from `model_training_view` in [DATA_MODEL.md](DATA_MODEL.md); served to the harness as `risk_score_tool` (see [HARNESS.md](HARNESS.md)).

## Purpose & boundary

Predict **soft-tissue injury risk** as `Low / Moderate / High`. The model is **decision support only** — it never diagnoses, prescribes, or clears a player. That boundary is enforced downstream by the `clearance_policy` guardrail and the `clinical_safety` / `clearance_safety` checkpoints, not by the model itself.

The goal is a **reliable, explainable demo**, not a clinically perfect model: public data supplies identity/performance/injury context, synthetic data simulates private GPS/medical signals.

---

## 1. Features (~15, from `model_training_view`)

| Feature | Source | Type |
|---|---|---|
| age | players | int |
| position_group | players | categorical |
| recent_minutes | public_player_stats | int |
| appearances | public_player_stats | int |
| starts | public_player_stats | int |
| prior_injury_count | injury_history | int |
| prior_soft_tissue_injury | injury_history | bool |
| days_missed_last_12_months | injury_history | int |
| fatigue_score | synthetic_workload_signals | 1–10 |
| soreness_score | synthetic_workload_signals | 1–10 |
| sleep_score | synthetic_workload_signals | 1–10 |
| sprint_load_change_pct | synthetic_workload_signals | numeric |
| matches_last_10_days | synthetic_workload_signals | int |
| days_since_last_match | synthetic_workload_signals | int |
| (derived) congestion_flag | matches_last_10_days threshold | bool |

**Target:** `soft_tissue_injury_risk = Low / Moderate / High` (`injury_risk_label`).

---

## 2. Data strategy

- **Training scope:** the model is trained on a **broader football/injury dataset**, *not* just the 26-player France squad. This avoids overfitting to a tiny cohort and is an explicit defense point ("the model is trained on broader football data, not only 26 players"). The trained model is then used to **score** the squad's `Featured` players (those with synthetic workload data).
- **Public layers** (FBref, football-datasets, worldfootballR/Transfermarkt) → identity, performance, injury history. Real, refreshable.
- **Synthetic layer** (Featured players only) → fatigue/soreness/sleep/sprint-load/complaint/clearance. Generated to be **label-consistent**: workload + prior-injury signals are correlated with the synthetic risk label so the model learns a sensible, explainable relationship.
- **Goalkeepers** (e.g. `maignan_france`) have a different risk profile — minimal sprint load, more contact/landing-driven. `position_group` is a model feature, so the model **differentiates keepers from field players** (expect lower sprint-driven soft-tissue risk and a goalkeeper-appropriate factor mix). This is a deliberate demo point: the model handles non-field players differently.
- **Labeling:** for the demo, the target is a synthetic label derived from a transparent rule set (e.g. high sprint-load spike + high fatigue + prior soft-tissue history → higher risk), optionally blended with historical injury outcomes where available. The rule set is documented so the model's behavior is defensible.

---

## 3. Training pipeline

```
model_training_view (joined, never raw tables)
  → feature engineering (encode position_group, derive congestion_flag, scale numerics)
  → train/test split (stratified on risk label)
  → Model A: Logistic Regression (baseline, interpretable)
  → Model B: Random Forest
  → Model C: XGBoost
  → select by cross-validated macro-F1 / balanced accuracy
  → export artifact: risk_model.pkl (+ model_version)
```

- **Baseline first** (Logistic Regression) establishes a readable benchmark; **Random Forest** and **XGBoost** added for lift. XGBoost is optional-if-time per the dataset spec, but is the target production model.
- **Explainability:** `top_factors` via tree feature importance / SHAP; a templated `explanation` string is generated per prediction and is the payload handed to the agents.

---

## 4. Outputs (written to `risk_scores`)

| Output | Description |
|---|---|
| `risk_score` | probability / normalized 0–1 |
| `risk_level` | low / moderate / high |
| `top_factors` (jsonb) | ranked drivers, e.g. `[{"feature":"sprint_load_change_pct","impact":0.31}, …]` |
| `prediction_context` (jsonb) | input feature snapshot (for replay/audit) |
| `explanation` (text) | human-readable summary fed to the harness |
| `model_version` | artifact version |

---

## 5. Serving

Two paths, with the function as source of truth and the table as cache:

1. **`/api/score`** — Python serverless function on Vercel running `risk_model.pkl` inference. Surfaced to the harness as **`risk_score_tool`**.
2. **Precompute** — because the cohort is fixed and small, scores are batch-computed into `risk_scores` after each data update (see the update pipeline in [DATA_MODEL.md](DATA_MODEL.md)) for instant dashboard reads.

Inference is **not** in the chat request path beyond the tool call; dashboards read precomputed `risk_scores` directly.

---

## 6. Retraining

Weekly or manual, **only after a validated dataset refresh** (per cadence in [DATA_MODEL.md](DATA_MODEL.md)). Each artifact bumps `model_version`, recorded on every `risk_scores` row for auditability.

---

## 7. Build steps (model portion)

1. Build `model_training_view`.
2. Train baseline (Logistic Regression / Random Forest).
3. Add XGBoost if time allows; select best by CV.
4. Save artifact `risk_model.pkl`.
5. Implement `/api/score` + `risk_score_tool`.
6. Wire score output into the harness and dashboards.
