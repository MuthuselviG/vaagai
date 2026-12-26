-- Daily Boss Battle: one ranked score per player per (Indian) day.
-- Written only by /api/boss-battle/score with the service role, after the
-- server has marked the answers itself. Browsers get no direct access.

create table if not exists public.boss_battle_scores (
  user_id uuid not null references public.users(id) on delete cascade,
  battle_date date not null,
  score int not null check (score between 0 and 2050),
  correct_count int not null check (correct_count between 0 and 10),
  best_combo int not null check (best_combo between 0 and 10),
  seconds int not null check (seconds >= 0),
  won boolean not null,
  lang text not null check (lang in ('en', 'ta')),
  created_at timestamptz not null default now(),
  primary key (user_id, battle_date)
);

create index if not exists idx_boss_battle_scores_date
  on public.boss_battle_scores (battle_date);

alter table public.boss_battle_scores enable row level security;
revoke all on public.boss_battle_scores from anon, authenticated;
grant select, insert on public.boss_battle_scores to service_role;

-- Totals since a date, best first. Null means all time.
create or replace function public.boss_battle_totals(p_from date default null)
returns table (user_id uuid, name text, total bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select s.user_id, u.name, sum(s.score)::bigint as total
  from public.boss_battle_scores s
  join public.users u on u.id = s.user_id
  where p_from is null or s.battle_date >= p_from
  group by s.user_id, u.name
  order by total desc, min(s.created_at)
  limit 1000;
$$;

revoke all on function public.boss_battle_totals(date) from public, anon, authenticated;
grant execute on function public.boss_battle_totals(date) to service_role;
