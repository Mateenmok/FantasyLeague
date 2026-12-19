begin;

-- Fail on a pre-existing identity conflict rather than reassigning a league pass.
alter table public.flash_family_guest_accounts
  add constraint guest_worm_code_reserved check (access_code <> 'WORM');
alter table public.league_teams
  add constraint team_worm_code_reserved check (upper(trim(team_access_code)) <> 'WORM');

commit;
