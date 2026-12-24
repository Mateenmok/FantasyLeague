begin;

-- Reject a collision with either public profile before reserving either code.
alter table public.flash_family_guest_accounts
  add constraint guest_hot_code_reserved check (access_code <> 'HOT'),
  add constraint guest_rbull_code_reserved check (access_code <> 'RBULL');
alter table public.league_teams
  add constraint team_hot_code_reserved check (upper(trim(team_access_code)) <> 'HOT'),
  add constraint team_rbull_code_reserved check (upper(trim(team_access_code)) <> 'RBULL');

commit;
