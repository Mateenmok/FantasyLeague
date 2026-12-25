-- Initial mascot registration does not use a pickup or record a waiver.
-- An occupied first slot or existing owner must fail rather than displace a Pokémon.
insert into season2_waivers.rosters (team_id, slot_number, pokemon_slug, is_mascot)
values ('pufferz', 1, 'orthworm', true);
