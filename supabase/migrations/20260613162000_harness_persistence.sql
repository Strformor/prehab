-- Compatibility migration for projects that already applied the initial schema.
-- New installs also receive this from 20260613090000_schema.sql.

alter table agent_runs add column if not exists trace_id text;
create index if not exists idx_runs_trace on agent_runs(trace_id);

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
