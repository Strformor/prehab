-- prehab — Row-Level Security (the data-layer half of role gating).
-- Source: docs/DATA_MODEL.md §5. Column-level minimization (name-only,
-- risk-level-only, availability-category-only) is the harness Material Handler's
-- job; RLS here gates which roles may touch which TABLES.
--
-- The server/harness uses the Supabase service role, which bypasses RLS, so it
-- can write observability + run inference. These policies govern client access.

-- Resolve the caller's role from their profile.
create or replace function public.app_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role::text from public.profiles where id = auth.uid()
$$;

-- Enable RLS everywhere
alter table profiles                   enable row level security;
alter table players                    enable row level security;
alter table public_player_stats        enable row level security;
alter table injury_history             enable row level security;
alter table news_items                 enable row level security;
alter table synthetic_workload_signals enable row level security;
alter table clinical_notes             enable row level security;
alter table rehab_plans                enable row level security;
alter table rehab_tasks                enable row level security;
alter table risk_scores                enable row level security;
alter table agent_runs                 enable row level security;
alter table tool_calls                 enable row level security;
alter table model_calls                enable row level security;
alter table guardrail_results          enable row level security;
alter table checkpoint_results         enable row level security;
alter table alarms                     enable row level security;
alter table eval_runs                  enable row level security;

-- profiles: own row, or System Admin sees all
drop policy if exists p_profiles_self on profiles;
create policy p_profiles_self on profiles for select
  using (id = auth.uid() or app_role() = 'system_admin');

-- players: any authenticated staff (pt_aide name-only is column-level/app)
drop policy if exists p_players_read on players;
create policy p_players_read on players for select
  using (auth.uid() is not null);

-- public_player_stats: doctor, pt, team_ops
drop policy if exists p_stats_read on public_player_stats;
create policy p_stats_read on public_player_stats for select
  using (app_role() in ('doctor', 'pt', 'team_ops_admin'));

-- injury_history: doctor, pt
drop policy if exists p_injuries_read on injury_history;
create policy p_injuries_read on injury_history for select
  using (app_role() in ('doctor', 'pt'));

-- news_items: doctor, pt, team_ops
drop policy if exists p_news_read on news_items;
create policy p_news_read on news_items for select
  using (app_role() in ('doctor', 'pt', 'team_ops_admin'));

-- synthetic_workload_signals: doctor, pt (team_ops gets availability category only — column-level/app)
drop policy if exists p_workload_read on synthetic_workload_signals;
create policy p_workload_read on synthetic_workload_signals for select
  using (app_role() in ('doctor', 'pt', 'team_ops_admin'));
drop policy if exists p_workload_write on synthetic_workload_signals;
create policy p_workload_write on synthetic_workload_signals for insert
  with check (app_role() in ('doctor', 'pt'));

-- clinical_notes: doctor, pt (read + write)
drop policy if exists p_notes_read on clinical_notes;
create policy p_notes_read on clinical_notes for select
  using (app_role() in ('doctor', 'pt'));
drop policy if exists p_notes_write on clinical_notes;
create policy p_notes_write on clinical_notes for insert
  with check (app_role() in ('doctor', 'pt'));

-- risk_scores: doctor (full), pt (level only — column-level/app)
drop policy if exists p_risk_read on risk_scores;
create policy p_risk_read on risk_scores for select
  using (app_role() in ('doctor', 'pt'));

-- rehab_plans: doctor, pt read+write; pt_aide read (restrictions)
drop policy if exists p_plans_read on rehab_plans;
create policy p_plans_read on rehab_plans for select
  using (app_role() in ('doctor', 'pt', 'pt_aide'));
drop policy if exists p_plans_write on rehab_plans;
create policy p_plans_write on rehab_plans for all
  using (app_role() in ('doctor', 'pt'))
  with check (app_role() in ('doctor', 'pt'));

-- rehab_tasks: doctor read; pt read+write; pt_aide read+write (assigned)
drop policy if exists p_tasks_read on rehab_tasks;
create policy p_tasks_read on rehab_tasks for select
  using (app_role() in ('doctor', 'pt', 'pt_aide'));
drop policy if exists p_tasks_write on rehab_tasks;
create policy p_tasks_write on rehab_tasks for all
  using (app_role() in ('pt', 'pt_aide'))
  with check (app_role() in ('pt', 'pt_aide'));

-- observability: System Admin read only
do $$
declare t text;
begin
  foreach t in array array[
    'agent_runs','tool_calls','model_calls','guardrail_results',
    'checkpoint_results','alarms','eval_runs'
  ] loop
    execute format('drop policy if exists p_obs_read on %I;', t);
    execute format(
      'create policy p_obs_read on %I for select using (app_role() = %L);',
      t, 'system_admin'
    );
  end loop;
end $$;
