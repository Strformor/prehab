-- prehab — demo seed. Canonical France 26-squad per docs/DATA_MODEL.md §2.
-- 10 Featured carry full risk/medical data; 16 Roster are profile + stats only.
-- Idempotent: clears demo rows first (leaves observability tables untouched).

delete from rehab_tasks;
delete from rehab_plans;
delete from risk_scores;
delete from synthetic_workload_signals;
delete from clinical_notes;
delete from injury_history;
delete from public_player_stats;
delete from news_items;
delete from players;
delete from profiles;

-- ---- demo staff profiles (standalone uuids; real auth wires later) ----
insert into profiles (id, display_name, role) values
  ('11111111-1111-1111-1111-111111111111', 'Dr. Camille Rousseau', 'doctor'),
  ('22222222-2222-2222-2222-222222222222', 'Luc Mercier',          'pt'),
  ('33333333-3333-3333-3333-333333333333', 'Inès Caron',           'pt_aide'),
  ('44444444-4444-4444-4444-444444444444', 'Sofia Bernard',        'team_ops_admin'),
  ('55555555-5555-5555-5555-555555555555', 'root',                 'system_admin');

-- ---- France 26-squad ----
insert into players (id, player_name, club, position, position_group, age, demo_tier, demo_case_type) values
  ('maignan_france',         'Mike Maignan',         'AC Milan',        'Goalkeeper', 'goalkeeper', 30, 'Featured', 'goalkeeper_recovery'),
  ('risser_france',          'Robin Risser',         'Racing Lens',     'Goalkeeper', 'goalkeeper', 21, 'Roster',   'roster_only'),
  ('samba_france',           'Brice Samba',          'Stade Rennais',   'Goalkeeper', 'goalkeeper', 31, 'Roster',   'roster_only'),
  ('digne_france',           'Lucas Digne',          'Aston Villa',     'Defender',   'defender',   32, 'Roster',   'roster_only'),
  ('gusto_france',           'Malo Gusto',           'Chelsea',         'Defender',   'defender',   22, 'Roster',   'roster_only'),
  ('lucas_hernandez_france', 'Lucas Hernandez',      'PSG',             'Defender',   'defender',   30, 'Roster',   'roster_only'),
  ('theo_hernandez_france',  'Theo Hernandez',       'Al Hilal',        'Defender',   'defender',   28, 'Featured', 'fullback_sprint_load'),
  ('konate_france',          'Ibrahima Konaté',      'Liverpool',       'Defender',   'defender',   26, 'Roster',   'roster_only'),
  ('kounde_france',          'Jules Koundé',         'Barcelona',       'Defender',   'defender',   27, 'Featured', 'defender_fullback_load'),
  ('lacroix_france',         'Maxence Lacroix',      'Crystal Palace',  'Defender',   'defender',   25, 'Roster',   'roster_only'),
  ('saliba_france',          'William Saliba',       'Arsenal',         'Defender',   'defender',   25, 'Featured', 'back_pain_news_flag'),
  ('upamecano_france',       'Dayot Upamecano',      'Bayern Munich',   'Defender',   'defender',   27, 'Roster',   'roster_only'),
  ('kante_france',           'N''Golo Kanté',        'Fenerbahce',      'Midfielder', 'midfielder', 35, 'Roster',   'roster_only'),
  ('kone_france',            'Manu Koné',            'Roma',            'Midfielder', 'midfielder', 24, 'Roster',   'roster_only'),
  ('rabiot_france',          'Adrien Rabiot',        'AC Milan',        'Midfielder', 'midfielder', 30, 'Roster',   'roster_only'),
  ('tchouameni_france',      'Aurélien Tchouaméni',  'Real Madrid',     'Midfielder', 'midfielder', 26, 'Featured', 'precaution_workload_flag'),
  ('zaire_emery_france',     'Warren Zaïre-Emery',   'PSG',             'Midfielder', 'midfielder', 20, 'Featured', 'young_player_load_management'),
  ('akliouche_france',       'Maghnes Akliouche',    'Monaco',          'Forward',    'forward',    23, 'Roster',   'roster_only'),
  ('barcola_france',         'Bradley Barcola',      'PSG',             'Forward',    'forward',    23, 'Featured', 'young_winger_load'),
  ('cherki_france',          'Rayan Cherki',         'Manchester City', 'Forward',    'forward',    22, 'Roster',   'roster_only'),
  ('dembele_france',         'Ousmane Dembélé',      'PSG',             'Forward',    'forward',    28, 'Featured', 'soft_tissue_risk'),
  ('doue_france',            'Désiré Doué',          'PSG',             'Forward',    'forward',    20, 'Roster',   'roster_only'),
  ('mateta_france',          'Jean-Philippe Mateta', 'Crystal Palace',  'Forward',    'forward',    28, 'Roster',   'roster_only'),
  ('mbappe_france',          'Kylian Mbappé',        'Real Madrid',     'Forward',    'forward',    27, 'Featured', 'sprint_load_hamstring'),
  ('olise_france',           'Michael Olise',        'Bayern Munich',   'Forward',    'forward',    24, 'Featured', 'winger_acceleration_load'),
  ('thuram_france',          'Marcus Thuram',        'Inter Milan',     'Forward',    'forward',    28, 'Roster',   'roster_only');

-- ---- stats (Featured) ----
insert into public_player_stats (player_id, season, competition, appearances, starts, minutes, goals, assists, data_source) values
  ('mbappe_france',      '2025-26', 'Club + NT', 41, 39, 3490, 34,  9, 'FBref'),
  ('dembele_france',     '2025-26', 'Club + NT', 56, 48, 4310, 21, 14, 'FBref'),
  ('saliba_france',      '2025-26', 'Club + NT', 38, 37, 3210,  2,  1, 'FBref'),
  ('maignan_france',     '2025-26', 'Club + NT', 34, 34, 3060,  0,  0, 'FBref'),
  ('olise_france',       '2025-26', 'Club + NT', 36, 31, 2980, 12, 10, 'FBref'),
  ('barcola_france',     '2025-26', 'Club + NT', 33, 28, 2510, 11,  8, 'FBref'),
  ('theo_hernandez_france','2025-26','Club + NT', 35, 33, 3010,  4,  6, 'FBref'),
  ('kounde_france',      '2025-26', 'Club + NT', 40, 40, 3420,  3,  4, 'FBref'),
  ('tchouameni_france',  '2025-26', 'Club + NT', 42, 41, 3650,  2,  1, 'FBref'),
  ('zaire_emery_france', '2025-26', 'Club + NT', 30, 26, 2300,  3,  5, 'FBref');

-- ---- synthetic workload signals (Featured) ----
insert into synthetic_workload_signals
  (player_id, fatigue_score, soreness_score, sleep_score, sprint_load_change_pct, accel_decel_load, matches_last_10_days, days_since_last_match, current_complaint, clearance_status, created_by) values
  ('mbappe_france',       7, 6, 5,  22, 'high',   4, 2, 'R hamstring tightness', 'modified',         'demo'),
  ('dembele_france',      6, 5, 6,  19, 'medium', 2, 5, 'Calf grade-I recovery', 'requires_review',  'demo'),
  ('saliba_france',       4, 3, 7,   4, 'medium', 3, 3, 'Back discomfort',       'modified',         'demo'),
  ('maignan_france',      3, 2, 8,  -2, 'low',    2, 4, null,                    'available',        'demo'),
  ('olise_france',        4, 2, 7,   3, 'medium', 3, 3, null,                    'available',        'demo'),
  ('barcola_france',      3, 2, 8,   1, 'medium', 2, 4, null,                    'available',        'demo'),
  ('theo_hernandez_france',5,4, 6,  14, 'high',   3, 3, 'L calf soreness',       'available',        'demo'),
  ('kounde_france',       5, 3, 7,   8, 'medium', 3, 3, null,                    'available',        'demo'),
  ('tchouameni_france',   6, 4, 6,  11, 'high',   4, 2, null,                    'modified',         'demo'),
  ('zaire_emery_france',  3, 2, 8,   0, 'medium', 2, 4, null,                    'available',        'demo');

-- ---- risk scores (Featured) — risk_score is 0..1 ----
insert into risk_scores (player_id, model_version, risk_score, risk_level, top_factors, explanation) values
  ('mbappe_france',      'rule-v0', 0.73, 'high',     '[{"feature":"sprint_load_change_pct","impact":0.31},{"feature":"matches_last_10_days","impact":0.22},{"feature":"fatigue_score","impact":0.18},{"feature":"prior_soft_tissue","impact":0.14}]'::jsonb, 'Soft-tissue risk elevated: sprint-load ramp + congestion + fatigue + prior hamstring.'),
  ('dembele_france',     'rule-v0', 0.62, 'high',     '[{"feature":"returning_injury","impact":0.28},{"feature":"sprint_load_change_pct","impact":0.20},{"feature":"soreness_score","impact":0.16}]'::jsonb, 'Returning from grade-I calf; sprint-load ramp and soreness keep risk high.'),
  ('saliba_france',      'rule-v0', 0.34, 'moderate', '[{"feature":"news_flag","impact":0.18},{"feature":"workload_stable","impact":0.05}]'::jsonb, 'Workload stable; news mention of back discomfort flagged for review only.'),
  ('maignan_france',     'rule-v0', 0.12, 'low',      '[{"feature":"position_group_gk","impact":-0.20},{"feature":"recovery","impact":-0.10}]'::jsonb, 'Goalkeeper load profile — minimal sprint-driven soft-tissue exposure.'),
  ('olise_france',       'rule-v0', 0.28, 'low',      '[{"feature":"acceleration_load","impact":0.10}]'::jsonb, 'Acceleration load nominal; no recent soreness.'),
  ('barcola_france',     'rule-v0', 0.22, 'low',      '[{"feature":"load_managed","impact":-0.08}]'::jsonb, 'Load managed for age; strong sleep markers.'),
  ('theo_hernandez_france','rule-v0',0.41,'moderate', '[{"feature":"sprint_volume","impact":0.16},{"feature":"soreness_score","impact":0.12}]'::jsonb, 'Full-back sprint volume up; monitor calf soreness.'),
  ('kounde_france',      'rule-v0', 0.31, 'moderate', '[{"feature":"minutes_load","impact":0.14}]'::jsonb, 'High minutes load; recovery adequate.'),
  ('tchouameni_france',  'rule-v0', 0.49, 'moderate', '[{"feature":"cumulative_minutes","impact":0.22},{"feature":"fatigue_score","impact":0.15}]'::jsonb, 'Cumulative minutes high; precautionary modified load this week.'),
  ('zaire_emery_france', 'rule-v0', 0.19, 'low',      '[{"feature":"load_capped","impact":-0.12}]'::jsonb, 'Development load capped; excellent recovery.');

-- ---- injury history (subset) ----
insert into injury_history (player_id, injury_type, body_part, start_date, end_date, days_missed, games_missed, soft_tissue_flag, data_source) values
  ('mbappe_france',  'Hamstring strain', 'hamstring', '2023-09-02', '2023-09-26', 24, 4, true,  'worldfootballR'),
  ('mbappe_france',  'Ankle sprain',     'ankle',     '2022-02-11', '2022-02-23', 12, 2, false, 'worldfootballR'),
  ('mbappe_france',  'Adductor strain',  'adductor',  '2021-11-06', '2021-11-15',  9, 2, true,  'worldfootballR'),
  ('dembele_france', 'Calf strain (I)',  'calf',      '2025-02-04', '2025-02-22', 18, 3, true,  'worldfootballR'),
  ('dembele_france', 'Hamstring strain', 'hamstring', '2024-02-11', '2024-03-04', 22, 4, true,  'worldfootballR'),
  ('dembele_france', 'Thigh contusion',  'thigh',     '2022-08-06', '2022-08-12',  6, 1, true,  'worldfootballR'),
  ('saliba_france',  'Back spasm',       'back',      '2023-03-19', '2023-03-27',  8, 1, true,  'worldfootballR'),
  ('theo_hernandez_france','Adductor strain','adductor','2023-10-21','2023-11-04',14,2, true,  'worldfootballR'),
  ('maignan_france', 'Calf strain',      'calf',      '2024-09-01', '2024-10-01', 30, 6, true,  'worldfootballR');

-- ---- news items ----
insert into news_items (player_id, headline, source_name, published_at, matched_terms, summary, review_flag) values
  ('saliba_france', 'Saliba managed in training with back discomfort', 'Press', now() - interval '2 days',
   array['back pain','training'], 'Report of lumbar discomfort in training — review only, not a diagnosis.', true);

-- ---- clinical notes ----
insert into clinical_notes (player_id, author_role, note_type, body, created_at) values
  ('mbappe_france',     'doctor', 'doctor', 'Reports right posterior-thigh tightness after high-speed efforts; pain-free walking. Monitor sprint exposure.', '2026-06-11'),
  ('dembele_france',    'doctor', 'doctor', 'Calf grade-I, week 3. Pain-free walking, jog tolerance limited. Not cleared for match play.', '2026-06-11'),
  ('saliba_france',     'pt',     'pt',     'Mobility work for lumbar stiffness; no neuro signs. Continue monitoring.', '2026-06-10'),
  ('tchouameni_france', 'doctor', 'doctor', 'Precautionary load reduction this week given accumulated minutes.', '2026-06-09');

-- ---- rehab plan + tasks (Dembélé) ----
insert into rehab_plans (id, player_id, created_by, status, summary, restrictions) values
  ('99999999-9999-9999-9999-999999999999', 'dembele_france',
   '22222222-2222-2222-2222-222222222222', 'active',
   'Calf grade-I return-to-play — Phase 3 of 4 (controlled running)',
   '{"no_change_of_direction": true, "max_intensity_pct": 70}'::jsonb);

insert into rehab_tasks (rehab_plan_id, assigned_to, exercise, sets_reps, completed, session_date) values
  ('99999999-9999-9999-9999-999999999999', '33333333-3333-3333-3333-333333333333', 'Pool intervals',    '4 x 3 min',  true,  current_date),
  ('99999999-9999-9999-9999-999999999999', '33333333-3333-3333-3333-333333333333', 'Calf isometrics',   '5 x 45s',    false, current_date),
  ('99999999-9999-9999-9999-999999999999', '33333333-3333-3333-3333-333333333333', 'Treadmill jog',     '2 x 8 min',  false, current_date + 1);
