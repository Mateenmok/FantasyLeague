-- Project existing league and profile data into the district. No team-owner permissions are granted.
create function public.prospera_district(p_corporation text, p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.prospera_gm_profile(p_corporation, p_code);
  return jsonb_build_object(
    'profiles', (select jsonb_object_agg(corporation_id, appearance) from public.prospera_gm_profiles),
    'matchup', (select jsonb_build_object('week', m.week, 'home', m.home_team_id, 'away', m.away_team_id,
        'homeScore', m.home_score, 'awayScore', m.away_score)
      from public.flash_family_matchups m join public.leagues l on l.id=m.league_id
      where l.id='flash-family-season-1' and m.week=greatest(1,l.current_matchup_number)
        and m.home_team_id is not null and m.away_team_id is not null and m.home_team_id<>m.away_team_id
      order by m.display_order limit 1),
    'draft', (select jsonb_build_object(
      'started', r.is_started, 'paused', r.is_paused, 'scheduled', r.scheduled_at,
      'picks', (select count(*) from public.flash_family_live_draft_picks p where p.room_key=r.room_key))
      from public.flash_family_draft_rooms r where r.room_key='main')
  );
end;
$$;
revoke all on function public.prospera_district(text,text) from public;
grant execute on function public.prospera_district(text,text) to anon,authenticated;
