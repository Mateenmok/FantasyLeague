begin;

-- Keep the public RuneBalance card separate from guest and Season 1 team codes.
alter table public.flash_family_guest_accounts
  add constraint guest_omen_code_reserved check (access_code <> 'OMEN');
alter table public.league_teams
  add constraint team_omen_code_reserved check (upper(trim(team_access_code)) <> 'OMEN');

commit;
