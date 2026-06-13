# prehab (InjuryShield AI) — Design System

> Canonical visual language for the build. Derived from the user's reference mood board + Zone7-style references (2026-06-13). Implemented in `tailwind.config.ts` + `src/app/globals.css`.

## Colour tokens

| Token | Hex | Role |
|---|---|---|
| `pitch` | `#08090b` | App background |
| `surface` | `#111316` | Card / panel |
| `elevation` | `#1a1d23` | Secondary / raised |
| `lime` | `#c8f53c` | Primary accent / brand / primary action |
| `offwhite` | `#eef0ec` | Foreground text |
| `slate` | `#7a8090` | Muted text / hairlines |
| `danger` | `#e84040` | Alert / High risk / Out |
| `aqua` | `#40c8a0` | Data / Low risk / Available |
| `amber` | `#f5a23c` | *(derived)* Moderate risk / Modified |

**Risk & availability mapping:** Low → `aqua`, Moderate → `amber`, High → `danger`. Lime is reserved for brand + primary actions (not risk), so "good" and "go" don't collide.

## Typography

| Use | Font / weight | Tailwind |
|---|---|---|
| Display | Barlow Condensed 900 | `font-display` |
| Heading | Barlow Condensed 700 | `font-display font-bold` |
| Body | DM Sans 400/500 | `font-sans` |
| Data label / numbers | DM Mono 500 | `font-mono` |

Display/headings are condensed + often UPPERCASE. Data readouts (scores, metrics, IDs) use DM Mono, often with a small unit caption.

## Component patterns (from references)

- **Risk score card** — big 0–100 number + level pill + a thin trend sparkline.
- **Body map** — front/back figure with highlighted muscle regions for "highly likely injuries" (severity-colored).
- **Risk-factor charts** — per-factor line charts with 7/14/30-day toggles and flagged points.
- **Top risk factors** — ranked list with directional arrows.
- **Clearance card** — `AI-DRAFTED · PENDING HUMAN REVIEW` block + Approve/Reject/Modify + "The AI advises. Only a doctor decides."
- **Safety-boundary panel** — calm highlighted callout (`SAFETY BOUNDARY · NOT AN ERROR`), never red error, for blocked clearance.
- **Squad summary** — donut by risk band (Med/High, Contained, Low, Injured).
- **Load timeline** — horizontal Medium/Heavy/Rest band per player.
- **Workouts grid** — player cards with injury hotspots + Excluded row.
- **Pillar 4 system-health strip** — `p95 · $/run · err% · eval` chips with green/amber/red dots (System Admin only).

## Numbers

- Risk model emits **0–1**; UI displays **0–100**. Risk scope is **soft-tissue**.
