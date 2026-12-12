begin;

-- Fail safely if this code is already in use by a guest or league team.
alter table public.flash_family_guest_accounts
  add constraint guest_ohko_code_reserved check (access_code <> 'OHKO');
alter table public.league_teams
  add constraint team_ohko_code_reserved check (upper(trim(team_access_code)) <> 'OHKO');

commit;
