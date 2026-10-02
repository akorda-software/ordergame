-- Order Game results. Works as-is on Postgres and on Supabase (paste into the SQL editor).
-- The table is deliberately NOT called game_results so it can't clash with an older table of that name.

create table if not exists order_game_results (
  id           uuid primary key default gen_random_uuid(),
  player_id    text        not null,
  player_name  text        not null,
  user_id      text,
  mode         text        not null check (mode in ('free', 'daily')),
  daily_key    text,
  won          boolean     not null,
  attempts     smallint    not null check (attempts between 1 and 7),
  scores       smallint[]  not null,
  created_at   timestamptz not null default now(),
  check ((mode = 'daily') = (daily_key is not null)),
  -- one daily result per player and day (NULL daily_keys of free games never collide)
  unique (player_id, daily_key)
);

create index if not exists order_game_results_daily_idx on order_game_results (mode, daily_key);
create index if not exists order_game_results_player_idx on order_game_results (player_id, created_at desc);

-- Supabase only: let anyone read the ranking and any signed-in or anonymous client add results.
-- Tighten this (e.g. require auth.uid()) if you add real anti-cheat. Skip these lines on plain Postgres.
-- alter table order_game_results enable row level security;
-- create policy "results are public to read" on order_game_results for select using (true);
-- create policy "anyone can add results" on order_game_results for insert with check (true);
