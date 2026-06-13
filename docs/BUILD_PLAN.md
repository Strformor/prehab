# prehab (InjuryShield AI) — Build Plan & Order

> **As of:** 2026-06-13. Read with [BUILD_CHECKLIST.md](BUILD_CHECKLIST.md) (what's left) and [ARCHITECTURE.md](ARCHITECTURE.md) (how it fits).

## 🧒 The simple version (explained like you're little)

We're building a **pretend hospital for soccer players**, with a **robot helper** that gives the doctor ideas. The big rule: the robot can *suggest*, but it can **never** decide if a player is allowed to play — a real doctor always decides that. We have to build it in the right order, like making a sandwich: you can't put the toppings on before the bread.

Here's the order, and why you can't skip ahead:

1. **Get the table ready.** 🧱 First we set up an empty workspace and a place to keep all our facts (a database). *You need a table before you can build anything on it.*
2. **Fill the filing cabinet.** 🗄️ We write down all the players on the France team and their pretend health info (how tired they are, old injuries). *The robot can't talk about players if no players are written down.*
3. **Teach the guessing game.** 🤔 We teach the computer to **guess how likely a player is to get a muscle injury** by showing it lots of past soccer data. Then it gives each player a score from 0 to 100. *It needs the filing cabinet first, because that's what it reads.*
4. **Build the safety cage around the robot.** 🛡️ This is the **most important part** and our secret sauce. The robot helper can read facts and give ideas, but the cage:
   - hides info a person isn't allowed to see,
   - **stops the robot** if it tries to do something it shouldn't (like clearing a player to play),
   - rings an **alarm** and calls a human when that happens,
   - and **writes down everything** the robot did. *The cage wraps around the robot and uses the cabinet + the guessing game, so those come first.*
5. **Build the rooms people walk into.** 🚪 Five rooms (screens), one per job: Doctor, Physio, Helper, Team-Organizer, and Boss/Admin. **Each person only sees their own room's stuff.** *The rooms show what the caged robot makes, so the cage comes first.*
6. **Practice the show.** 🎬 Last, we rehearse the demo: open star player **Mbappé**, then show the robot getting **blocked** when someone asks "can he play tomorrow?", then show the news alert, then show the log of everything. *You can only practice once the rooms work.*

**One-line takeaway:** Table → Cabinet → Guessing game → Safety cage → Rooms → Show. 🥪

---

## 🧑‍💻 The grown-up version (phases, dependencies, critical path)

| Phase | What | Depends on | Can start when |
|---|---|---|---|
| **P0 · Foundation** | Next.js scaffold, Tailwind, Vercel project, Supabase project + env wiring | — | now |
| **P1 · Data layer** | Migrations (all tables + observability), RLS policies, seed France 26 + Featured-10 synthetic + news, `model_training_view` | P0 | after P0 |
| **P2 · ML model** | Train LR→RF→XGBoost, export `risk_model.pkl`, `/api/score`, precompute `risk_scores` | P1 (needs `model_training_view` + data) | after P1 (training can prototype on broader data in parallel with P1) |
| **P3 · Harness core** | `/api/harness`, Material Handler, Loop Controller, Tool Registry + `risk_score_tool` first | P1 + P2 | after P2 (skeleton can start with P1) |
| **P4 · Harness safety** | 6 agents, 9 tools, 10 guardrails, 10 checkpoints, Alarm Manager, Observability writes, Human Review Queue | P3 | after P3 |
| **P5 · Frontend** | Auth + role resolution, role router, 5 dashboards, intake forms, review queue, wire to harness/data | P1 (read) + P4 (full) | shell after P1; full after P4 |
| **P6 · Demo & polish** | Happy path, blocked-clearance, news-flag, sample alarm, architecture graph | P5 | last |

### Critical path (the chain that sets the timeline)
**P0 → P1 → P2 → P3 → P4 → P5 → P6.** The longest unavoidable chain runs through **Data → Model → Harness → Frontend**. Speeding up anything *off* this chain won't make the demo arrive sooner; speeding up the harness will.

### What can run in parallel
- **Model training (P2)** can be prototyped on broader football data while the **data seed (P1)** is being finished — they only meet at scoring time.
- The **frontend shell (P5)** (layout, role router, the Doctor screen from the existing design) can be scaffolded against mocked data right after **P1**, then swapped onto the real harness once **P4** lands.
- **Guardrail YAML policies (P4)** can be written as text early since they're declarative.

### Suggested first 3 moves
1. **P0** — scaffold the Next.js app + create the Supabase project (no secrets in repo).
2. **P1** — write the migrations and seed the France roster + Featured-10 data. This unblocks *everything*.
3. **P3 skeleton** — stand up `/api/harness` with just the Material Handler + `risk_score_tool`, returning a role-filtered payload. This proves the spine end-to-end early; agents and guardrails layer on after.

> Note: the documented "4.5-hour build" (H1 data → H2 model+risk tool → H3 harness → H4 dashboards → polish) is the time-boxed compression of P1–P6 above.
