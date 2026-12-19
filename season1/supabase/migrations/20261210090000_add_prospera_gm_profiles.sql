-- One Season 2 GM profile per corporation. Credentials are provisioned privately.
create table public.prospera_gm_profiles (
  corporation_id text primary key,
  code_hash text not null,
  revision integer not null default 0,
  appearance jsonb,
  updated_at timestamptz not null default now(),
  constraint valid_studio_appearance check (appearance is null or (
    jsonb_typeof(appearance) = 'object'
    and appearance ?& array['version','hat','face','color','outfit']
    and appearance - array['version','hat','face','color','outfit'] = '{}'::jsonb
    and appearance->'version' = '1'::jsonb
    and jsonb_typeof(appearance->'hat') = 'number' and appearance->>'hat' ~ '^[0-5]$'
    and jsonb_typeof(appearance->'face') = 'number' and appearance->>'face' ~ '^[0-5]$'
    and jsonb_typeof(appearance->'color') = 'number' and appearance->>'color' ~ '^[0-8]$'
    and jsonb_typeof(appearance->'outfit') = 'number' and appearance->>'outfit' ~ '^(1[01]|[0-9])$'
  ))
);
alter table public.prospera_gm_profiles enable row level security;
revoke all on public.prospera_gm_profiles from public, anon, authenticated;

create function public.prospera_gm_profile(
  p_corporation text, p_code text, p_appearance jsonb default null, p_revision integer default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  gm public.prospera_gm_profiles%rowtype;
  pass text := upper(btrim(p_code));
begin
  select * into gm from public.prospera_gm_profiles where corporation_id = p_corporation;
  if not found or pass is null or octet_length(pass) not between 1 and 72
    or extensions.crypt(pass, gm.code_hash) is distinct from gm.code_hash then
    raise exception 'Invalid corporation access code' using errcode = '42501';
  end if;
  if p_appearance is not null then
    -- A retry after a lost response can acknowledge the already-saved look.
    if gm.appearance = p_appearance and gm.revision = p_revision + 1 then
      return jsonb_build_object('corporation', gm.corporation_id, 'appearance', gm.appearance, 'revision', gm.revision);
    end if;
    update public.prospera_gm_profiles
       set appearance = p_appearance, revision = revision + 1, updated_at = now()
     where corporation_id = p_corporation and revision = p_revision and code_hash = gm.code_hash
     returning * into gm;
    if not found then raise exception 'Profile changed' using errcode = '40001'; end if;
  end if;
  return jsonb_build_object('corporation', gm.corporation_id, 'appearance', gm.appearance, 'revision', gm.revision);
end;
$$;
revoke all on function public.prospera_gm_profile(text,text,jsonb,integer) from public;
grant execute on function public.prospera_gm_profile(text,text,jsonb,integer) to anon, authenticated;
