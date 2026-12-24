begin;

-- Keep the public ZapChat card separate from guest and Season 1 team codes.
alter table public.flash_family_guest_accounts
  add constraint guest_snarl_code_reserved check (access_code <> 'SNARL');
alter table public.league_teams
  add constraint team_snarl_code_reserved check (upper(trim(team_access_code)) <> 'SNARL');

commit;
