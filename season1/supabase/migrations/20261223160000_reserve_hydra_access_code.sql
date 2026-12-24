begin;

-- Fail on an existing pass rather than redirecting it to a public card.
alter table public.flash_family_guest_accounts
  add constraint guest_hydra_code_reserved check (access_code <> 'HYDRA');
alter table public.league_teams
  add constraint team_hydra_code_reserved check (upper(trim(team_access_code)) <> 'HYDRA');

commit;
