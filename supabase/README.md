# supabase/ — data layer

SQL for the prehab data layer, faithful to [`docs/DATA_MODEL.md`](../docs/DATA_MODEL.md).

```
migrations/
  20260613090000_schema.sql   all tables (PUBLIC/SENSITIVE/DERIVED/TASK/AUTH/OBS) + indexes + model_training_view
  20260613090100_rls.sql      RLS: app_role() helper + per-table policies (role × table matrix §5)
  20260613162000_harness_persistence.sql  compatibility migration for trace_id + training view
seed.sql                      France 26-squad + Featured-10 data + demo staff profiles
```

> **Status: written, not yet applied to any project.** Creating/linking a Supabase
> project is an outward-facing action on your account — left to you to trigger.

## Applying it

**Option A — Supabase CLI (local or linked project):**
```bash
supabase init           # if not already initialized
supabase db reset       # runs migrations/ then seed.sql against the local stack
# or, against a linked remote project:
supabase db push        # applies migrations
```

**Option B — SQL editor:** paste `migrations/*.sql` (in order) then `seed.sql` into the
Supabase SQL editor.

## Notes

- **Service role bypasses RLS.** The harness/server uses the service key to write
  observability and run inference; the RLS policies govern client (authenticated) reads.
- **Harness persistence env:** set `NEXT_PUBLIC_SUPABASE_URL` and
  `SUPABASE_SERVICE_ROLE_KEY` in Vercel or `.env.local`. The service key must never be
  exposed to client components.
- **Column-level minimization** (player name-only for PT Aide, risk-level-only for PT,
  availability-category-only for Team Ops) is enforced by the harness **Material Handler**,
  not RLS. RLS here gates which roles touch which *tables*.
- **`profiles.id`** is standalone (no `auth.users` FK) so the demo can seed staff. Add the
  FK when wiring real Supabase Auth.
- **Slugs:** the DB and current UI mock both use canonical `*_france` ids
  (e.g. `mbappe_france`). Legacy short links are still accepted by the mock lookup.
- **`model_training_view`** is included as a structured feature surface for the ML phase.
  Clinical note free text is intentionally excluded.
