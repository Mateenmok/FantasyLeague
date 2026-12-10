begin;

-- The title menu shares the login form with guests and teams.
do $$
begin
  if exists (select 1 from public.league_teams where upper(trim(team_access_code)) = 'SEASON2') then
    raise exception 'SEASON2 is already assigned to a team';
  end if;
end $$;

alter table public.flash_family_guest_accounts
  add constraint guest_company_town_code_reserved check (access_code <> 'SEASON2');

commit;
