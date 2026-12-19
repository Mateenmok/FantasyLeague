begin;

-- Retire both API entry points before taking their data out of the public schema.
drop function public.prospera_district(text, text);
drop function public.prospera_gm_profile(text, text, jsonb, integer);

-- Keep existing GM saves recoverable, with no access from the website.
create schema retired_20261218;
revoke all on schema retired_20261218 from public, anon, authenticated;
alter table public.prospera_gm_profiles set schema retired_20261218;

commit;
