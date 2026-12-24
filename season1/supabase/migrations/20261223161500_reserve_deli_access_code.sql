begin;

-- Keep existing passes distinct from the public Emboar's Head card.
alter table public.flash_family_guest_accounts
  add constraint guest_deli_code_reserved check (access_code <> 'DELI');
alter table public.league_teams
  add constraint team_deli_code_reserved check (upper(trim(team_access_code)) <> 'DELI');

commit;
