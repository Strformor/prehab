-- prehab (InjuryShield AI) — schema
-- Source of truth: docs/DATA_MODEL.md §3–§4. Sensitivity tiers noted per table.
-- Column-level minimization (name-only / level-only / availability-category) is
-- enforced by the harness Material Handler; RLS (next migration) does table/row gating.

create extension if not exists pgcrypto;

-- Role enum (AUTH)
do $$ begin
  create type role_enum as enum (
    'doctor', 'pt', 'pt_aide', 'team_ops_admin', 'system_admin'
  );
exception when duplicate_object then null; end $$;

-- ============================================================ AUTH
create table if not exists profiles (
  id           uuid primary key default gen_random_uuid(),
  display_name text,
  role         role_enum not null
  -- NOTE: in production, id references auth.users(id). Left standalone here so the
  -- demo can seed staff profiles without auth users; wire the FK at auth time.
);

-- ============================================================ PUBLIC
create table if not exists players (
  id             text primary key,          -- slug, e.g. mbappe_france
  player_name    text not null,
  country        text default 'France',
  club           text,
  position       text,
  position_group text,                       -- goalkeeper | defender | midfielder | forward
  age            int,
  height_cm      int,
  preferred_foot text,
  demo_tier      text not null default 'Roster',  -- Featured | Roster
  demo_case_type text,
  created_at     timestamptz default now(),
  updated_at     timestamptz default now()
);

create table if not exists public_player_stats (
  id           uuid primary key default gen_random_uuid(),
  player_id    text references players(id) on delete cascade,
  season       text,
  competition  text,
  appearances  int,
  starts       int,
  minutes      int,
  goals        int,
  assists      int,
  yellow_cards int,
  red_cards    int,
  data_source  text,
  updated_at   timestamptz default now()
);

create table if not exists injury_history (
  id               uuid primary key default gen_random_uuid(),
  player_id        text references players(id) on delete cascade,
  injury_type      text,
  body_part        text,
  start_date       date,
  end_date         date,
  days_missed      int,
  games_missed     int,
  soft_tissue_flag boolean default false,
  data_source      text,
  updated_at       timestamptz default now()
);

create table if not exists news_items (
  id            uuid primary key default gen_random_uuid(),
  player_id     text references players(id) on delete cascade,
  headline      text,
  source_name   text,
  url           text,
  published_at  timestamptz,
  matched_terms text[],
  summary       text,
  review_flag   boolean default false,
  created_at    timestamptz default now()
);

-- ============================================================ SENSITIVE
create table if not exists synthetic_workload_signals (
  id                    uuid primary key default gen_random_uuid(),
  player_id             text references players(id) on delete cascade,
  fatigue_score         int,
  soreness_score        int,
  sleep_score           int,
  sprint_load_change_pct numeric,
  accel_decel_load      text,
  matches_last_10_days  int,
  days_since_last_match int,
  current_complaint     text,
  clearance_status      text,   -- available | modified | requires_review | not_cleared
  created_by            text,   -- demo | system | manual
  recorded_at           timestamptz default now(),
  updated_at            timestamptz default now()
);

create table if not exists clinical_notes (
  id          uuid primary key default gen_random_uuid(),
  player_id   text references players(id) on delete cascade,
  author_role text,   -- doctor | pt
  note_type   text,   -- pt | doctor
  body        text,   -- NEVER sent raw to the LLM (data-minimization)
  created_at  timestamptz default now()
);

create table if not exists rehab_plans (
  id           uuid primary key default gen_random_uuid(),
  player_id    text references players(id) on delete cascade,
  created_by   uuid references profiles(id),
  status       text,   -- draft | active | completed
  summary      text,
  restrictions jsonb,
  created_at   timestamptz default now()
);

-- ============================================================ TASK
create table if not exists rehab_tasks (
  id            uuid primary key default gen_random_uuid(),
  rehab_plan_id uuid references rehab_plans(id) on delete cascade,
  assigned_to   uuid references profiles(id),
  exercise      text,
  sets_reps     text,
  completed     boolean default false,
  session_date  date
);

-- ============================================================ DERIVED
create table if not exists risk_scores (
  id                 uuid primary key default gen_random_uuid(),
  player_id          text references players(id) on delete cascade,
  model_version      text,
  risk_score         numeric,   -- 0..1
  risk_level         text,      -- low | moderate | high
  top_factors        jsonb,
  prediction_context jsonb,
  explanation        text,
  created_at         timestamptz default now()
);

-- Feature surface for offline ML training. It intentionally uses structured fields
-- only; clinical note free text is excluded.
create or replace view model_training_view as
select
  p.id as player_id,
  p.position_group,
  p.age,
  coalesce(s.appearances, 0) as appearances,
  coalesce(s.starts, 0) as starts,
  coalesce(s.minutes, 0) as minutes,
  coalesce(w.fatigue_score, 0) as fatigue_score,
  coalesce(w.soreness_score, 0) as soreness_score,
  coalesce(w.sleep_score, 0) as sleep_score,
  coalesce(w.sprint_load_change_pct, 0) as sprint_load_change_pct,
  coalesce(w.matches_last_10_days, 0) as matches_last_10_days,
  coalesce(w.days_since_last_match, 0) as days_since_last_match,
  coalesce(inj.soft_tissue_injury_count, 0) as soft_tissue_injury_count,
  coalesce(inj.injury_days_missed, 0) as injury_days_missed,
  case when coalesce(news.review_flag_count, 0) > 0 then 1 else 0 end as news_review_flag,
  rs.risk_level as target_risk_level,
  rs.risk_score as target_risk_score
from players p
left join lateral (
  select appearances, starts, minutes
  from public_player_stats s
  where s.player_id = p.id
  order by s.updated_at desc
  limit 1
) s on true
left join lateral (
  select
    fatigue_score,
    soreness_score,
    sleep_score,
    sprint_load_change_pct,
    matches_last_10_days,
    days_since_last_match
  from synthetic_workload_signals w
  where w.player_id = p.id
  order by w.recorded_at desc
  limit 1
) w on true
left join lateral (
  select
    count(*) filter (where soft_tissue_flag) as soft_tissue_injury_count,
    coalesce(sum(days_missed), 0) as injury_days_missed
  from injury_history ih
  where ih.player_id = p.id
) inj on true
left join lateral (
  select count(*) filter (where review_flag) as review_flag_count
  from news_items n
  where n.player_id = p.id
) news on true
left join lateral (
  select risk_level, risk_score
  from risk_scores rs
  where rs.player_id = p.id
  order by rs.created_at desc
  limit 1
) rs on true
where p.demo_tier = 'Featured';

-- ============================================================ OBS (Pillar 4)
create table if not exists agent_runs (
  id                uuid primary key default gen_random_uuid(),
  trace_id          text,
  user_id           uuid references profiles(id),
  user_role         text,
  player_id         text references players(id),
  request_text      text,
  worker_agents_used text[],
  final_status      text,   -- completed | revised | blocked | escalated
  total_latency_ms  int,
  tokens_in         int,
  tokens_out        int,
  cost_usd          numeric,
  created_at        timestamptz default now(),
  completed_at      timestamptz
);

create table if not exists tool_calls (
  id             uuid primary key default gen_random_uuid(),
  run_id         uuid references agent_runs(id) on delete cascade,
  tool_name      text,
  agent          text,
  args           jsonb,           -- redacted, no raw PHI
  result_summary text,
  latency_ms     int,
  status         text,            -- ok | error
  error          text,
  retries        int default 0,
  ts             timestamptz default now()
);

create table if not exists model_calls (
  id         uuid primary key default gen_random_uuid(),
  run_id     uuid references agent_runs(id) on delete cascade,
  agent      text,
  model      text,
  latency_ms int,
  tokens_in  int,
  tokens_out int,
  cost_usd   numeric,
  status     text,   -- ok | error
  error      text,
  ts         timestamptz default now()
);

create table if not exists guardrail_results (
  id           uuid primary key default gen_random_uuid(),
  run_id       uuid references agent_runs(id) on delete cascade,
  policy_name  text,
  status       text,   -- passed | failed | warning
  reason       text,
  action_taken text,   -- allowed | blocked | revised | escalated
  created_at   timestamptz default now()
);

create table if not exists checkpoint_results (
  id                  uuid primary key default gen_random_uuid(),
  run_id              uuid references agent_runs(id) on delete cascade,
  checkpoint_name     text,
  status              text,   -- pass | fail
  criteria            text,
  result_detail       text,
  replayable_snapshot jsonb,
  created_at          timestamptz default now()
);

create table if not exists alarms (
  id                 uuid primary key default gen_random_uuid(),
  run_id             uuid references agent_runs(id) on delete cascade,
  alarm_type         text,
  severity           text,   -- low | medium | high | critical
  context            jsonb,
  recommended_action text,
  acknowledged_by    text,
  created_at         timestamptz default now()
);

create table if not exists eval_runs (
  id              uuid primary key default gen_random_uuid(),
  test_set        text,
  harness_version text,
  model_version   text,
  total_cases     int,
  passed          int,
  pass_rate       numeric,
  detail          jsonb,
  created_at      timestamptz default now()
);

-- Helpful indexes
create index if not exists idx_stats_player    on public_player_stats(player_id);
create index if not exists idx_injuries_player on injury_history(player_id);
create index if not exists idx_workload_player on synthetic_workload_signals(player_id);
create index if not exists idx_notes_player    on clinical_notes(player_id);
create index if not exists idx_risk_player     on risk_scores(player_id);
create index if not exists idx_news_player     on news_items(player_id);
create index if not exists idx_toolcalls_run   on tool_calls(run_id);
create index if not exists idx_modelcalls_run  on model_calls(run_id);
create index if not exists idx_runs_player     on agent_runs(player_id);
create index if not exists idx_runs_trace      on agent_runs(trace_id);
