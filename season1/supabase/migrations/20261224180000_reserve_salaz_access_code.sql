begin;

-- Keep existing passes distinct from the public Salazzler Steakhouse card.
alter table public.flash_family_guest_accounts
  add constraint guest_salaz_code_reserved check (access_code <> 'SALAZ');
alter table public.league_teams
  add constraint team_salaz_code_reserved check (upper(trim(team_access_code)) <> 'SALAZ');

commit;
