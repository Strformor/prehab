# prehab

France national-team sports-medicine demo for a role-aware injury-risk agent harness.

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, or use another port if 3000 is occupied:

```bash
npm run dev -- --port 3100
```

## Demo Flow

1. Open `/app/players`.
2. Open `mbappe_france` for a high-risk featured case.
3. Use the **Viewing as** selector to switch roles and compare the data slices.
4. Open `dembele_france`, click **Replay block**, and verify the `CLEARANCE_DECISION_BLOCKED` harness response.
5. Switch to **System Admin** to view observability signals, model spans, tool spans, and the alarm.
6. Open `/app/queue` for the human review queue.

## Live Integrations

The app runs without secrets by using deterministic demo output. To enable real Claude output and Supabase observability persistence, set the server-side environment variables from `.env.example` in Vercel or `.env.local`.

Required for persistence:

```bash
NEXT_PUBLIC_SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
```

Required for Claude:

```bash
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-sonnet-4-6
```

Apply the Supabase SQL before enabling persistence:

```bash
supabase db push
```

Then run `supabase/seed.sql` if the project is not already seeded.

## Safety Notes

- The service-role key and Anthropic API key are server-only. Never commit `.env.local`.
- `.claude/`, `.next/`, `node_modules/`, local env files, and build artifacts are ignored.
- Clinical note free text is visible to the Doctor UI but withheld from Claude prompts by the harness Material Handler.

## Build

```bash
npm run typecheck
npm run build
```
