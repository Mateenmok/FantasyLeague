begin;

-- Season 2 owns all of its state. Only the two public RPCs expose it.
create schema season2_waivers;
revoke all on schema season2_waivers from public, anon, authenticated;

create table season2_waivers.settings (
  singleton boolean primary key default true check (singleton),
  current_week integer not null default 0 check (current_week >= 0),
  start_at timestamptz,
  end_at timestamptz,
  point_cap integer not null default 50 check (point_cap > 0),
  roster_cap integer not null default 10 check (roster_cap > 0),
  check ((start_at is null and end_at is null) or
         (start_at is not null and end_at is not null and start_at < end_at))
);
insert into season2_waivers.settings default values;

-- WORM only selects a public card. A trusted operator may provision the
-- digest of a separate, random high-entropy manager token. NULL disables writes.
create table season2_waivers.teams (
  id text primary key,
  name text not null,
  manager_hash bytea unique check (octet_length(manager_hash) = 32)
);
insert into season2_waivers.teams (id, name) values ('pufferz', 'The Worm Depot');

-- One row per draftable entry, not per Mega or linked appearance.
create table season2_waivers.prices (
  id text primary key,
  points integer check (points > 0),
  partner text references season2_waivers.prices(id),
  paired_points integer check (paired_points > 0),
  check ((partner is null and paired_points is null) or
         (partner is not null and partner <> id and paired_points is not null and points is not null))
);
create table season2_waivers.rosters (
  team_id text not null references season2_waivers.teams(id),
  slot_number integer not null check (slot_number > 0),
  pokemon_slug text not null unique references season2_waivers.prices(id),
  -- An ordinary first pickup must not become a mascot on an empty roster.
  is_mascot boolean not null default false check (not is_mascot or slot_number = 1),
  primary key (team_id, slot_number)
);
create table season2_waivers.weekly_usage (
  team_id text not null references season2_waivers.teams(id),
  week integer not null check (week >= 0),
  pickup_limit integer not null default 1 check (pickup_limit >= 0),
  pickup_count integer not null default 0 check (pickup_count between 0 and pickup_limit),
  primary key (team_id, week)
);
create table season2_waivers.transactions (
  id bigint generated always as identity primary key,
  team_id text not null references season2_waivers.teams(id),
  pokemon_slug text not null references season2_waivers.prices(id),
  action text not null check (action in ('added', 'dropped')),
  source text not null default 'waiver' check (source in ('waiver', 'trade')),
  created_at timestamptz not null default clock_timestamp()
);

revoke all on all tables in schema season2_waivers from public, anon, authenticated;
revoke all on all sequences in schema season2_waivers from public, anon, authenticated;
alter table season2_waivers.settings enable row level security;
alter table season2_waivers.teams enable row level security;
alter table season2_waivers.prices enable row level security;
alter table season2_waivers.rosters enable row level security;
alter table season2_waivers.weekly_usage enable row level security;
alter table season2_waivers.transactions enable row level security;

create function public.read_season2_waivers(
  p_team_id text, p_before bigint default null, p_limit integer default 30
) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  page_size integer := greatest(1, least(coalesce(p_limit, 30), 50));
begin
  if not exists (select from season2_waivers.teams where id = p_team_id) then
    raise exception 'Unknown Season 2 trainer';
  end if;
  return (
    with moves as (
      select id, team_id, pokemon_slug, action, source, created_at
      from season2_waivers.transactions where p_before is null or id < p_before
      order by id desc limit page_size + 1
    )
    select jsonb_build_object(
      'serverTime', statement_timestamp(),
      'managerConfigured', (select manager_hash is not null from season2_waivers.teams where id = p_team_id),
      'mascot', (select pokemon_slug from season2_waivers.rosters where team_id = p_team_id and is_mascot),
      'settings', jsonb_build_object('currentWeek', s.current_week, 'startAt', s.start_at,
        'endAt', s.end_at, 'pointCap', s.point_cap, 'rosterCap', s.roster_cap),
      'teams', (select jsonb_object_agg(id, name) from season2_waivers.teams),
      'rosters', (select jsonb_object_agg(t.id, array(
          select pokemon_slug from season2_waivers.rosters where team_id = t.id order by slot_number
        )) from season2_waivers.teams t),
      'allowance', jsonb_build_object('used', coalesce(u.pickup_count, 0), 'limit', coalesce(u.pickup_limit, 1)),
      'transactions', coalesce((select jsonb_agg(m order by m.id desc)
        from (select * from moves order by id desc limit page_size) m), '[]'::jsonb),
      'hasMore', (select count(*) > page_size from moves)
    )
    from season2_waivers.settings s left join season2_waivers.weekly_usage u
      on u.team_id = p_team_id and u.week = s.current_week
  );
end;
$$;

create function public.submit_season2_waiver(
  p_team_id text, p_manager_code text, p_add_slug text default null, p_drop_slug text default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  rules season2_waivers.settings%rowtype;
  add_id text := nullif(lower(trim(p_add_slug)), '');
  drop_id text := nullif(lower(trim(p_drop_slug)), '');
  slot integer;
  protected_slot boolean;
  total_points bigint;
  size_after integer;
  unpriced integer;
begin
  perform 1 from season2_waivers.teams
    where id = p_team_id and length(p_manager_code) >= 32
      and manager_hash = sha256(convert_to(p_manager_code, 'UTF8'))
    for share;
  if not found then raise exception 'Manager authorization required'; end if;

  -- Serialize claims across teams and keep the current week and window fixed
  -- until the roster, pickup count and history have all committed together.
  select * into strict rules from season2_waivers.settings for update;
  if rules.start_at is null or rules.end_at is null
     or clock_timestamp() not between rules.start_at and rules.end_at then
    raise exception 'The waiver period is currently closed';
  end if;
  if add_id is not distinct from drop_id then raise exception 'Choose a valid roster move'; end if;

  if drop_id is not null then
    select slot_number, is_mascot into slot, protected_slot from season2_waivers.rosters
      where team_id = p_team_id and pokemon_slug = drop_id for update;
    if not found then raise exception 'That Pokémon is not on your roster'; end if;
    if protected_slot then raise exception 'Your mascot cannot be dropped'; end if;
    delete from season2_waivers.rosters where team_id = p_team_id and slot_number = slot;
    insert into season2_waivers.transactions(team_id, pokemon_slug, action)
      values (p_team_id, drop_id, 'dropped');
  end if;

  if add_id is not null then
    if not exists (select from season2_waivers.prices where id = add_id and points is not null) then
      raise exception 'That Pokémon has no Season 2 price';
    end if;
    if exists (select from season2_waivers.rosters where pokemon_slug = add_id) then
      raise exception 'That Pokémon is already on a roster';
    end if;
    if slot is null then
      select coalesce(max(slot_number), 0) + 1 into slot from season2_waivers.rosters where team_id = p_team_id;
    end if;
    insert into season2_waivers.rosters(team_id, slot_number, pokemon_slug) values (p_team_id, slot, add_id);
    insert into season2_waivers.weekly_usage as u (team_id, week, pickup_count)
      values (p_team_id, rules.current_week, 1)
      on conflict (team_id, week) do update set pickup_count = u.pickup_count + 1
        where u.pickup_count < u.pickup_limit;
    if not found then raise exception 'Weekly pickup limit reached'; end if;
    insert into season2_waivers.transactions(team_id, pokemon_slug, action)
      values (p_team_id, add_id, 'added');
  end if;

  -- Reprice the entire resulting roster, including either direction of a
  -- Dondozo/Tatsugiri pairing. A failed check rolls back all changes above.
  select count(*), count(*) filter (where p.points is null),
    coalesce(sum(case when partner.team_id is not null then p.paired_points else p.points end), 0)
    into size_after, unpriced, total_points
    from season2_waivers.rosters r
    join season2_waivers.prices p on p.id = r.pokemon_slug
    left join season2_waivers.rosters partner on partner.team_id = r.team_id and partner.pokemon_slug = p.partner
    where r.team_id = p_team_id;
  if size_after > rules.roster_cap then raise exception 'Roster is full'; end if;
  if unpriced > 0 then raise exception 'A roster price is missing'; end if;
  if total_points > rules.point_cap then raise exception 'Move exceeds the team point cap'; end if;
  return public.read_season2_waivers(p_team_id);
end;
$$;

revoke all on function public.read_season2_waivers(text, bigint, integer) from public;
revoke all on function public.submit_season2_waiver(text, text, text, text) from public;
grant execute on function public.read_season2_waivers(text, bigint, integer) to anon, authenticated;
grant execute on function public.submit_season2_waiver(text, text, text, text) to anon, authenticated;

commit;
