const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pglite = require.resolve(process.env.PGLITE_PATH || '@electric-sql/pglite');
const { PGlite } = require(pglite);
const { pgcrypto } = require(path.join(path.dirname(pglite), 'contrib/pgcrypto.cjs'));
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
(async()=>{
  const {lots,bounds,walkable,step,nearestDoor,entrance,clearSight,fromLot}=await import('../company-town/hub/plaza.js');
  for(const lot of lots){
    const door=entrance(lot);
    assert.ok(walkable(door.x,door.z));
    assert.equal(nearestDoor(door.x,door.z)?.id,lot.reserved?undefined:lot.id);
    assert.equal(walkable(lot.x,lot.z),false);
    const pos={...door};step(pos,lot.x-door.x,lot.z-door.z);
    assert.ok(walkable(pos.x,pos.z));
    assert.ok(Math.hypot(pos.x-lot.x,pos.z-lot.z)>lot.d/2);
    const eye=fromLot(lot,0,lot.d/2+4);
    assert.ok(clearSight({...door,y:1.8},{x:lot.x,y:2,z:lot.z})<1);
    assert.equal(clearSight({...door,y:1.8},{...eye,y:4}),1);
  }
  const pos={x:0,z:0};step(pos,0,200);assert.ok(pos.z<bounds.south);
  step(pos,200,0);assert.ok(pos.x<bounds.x);
  assert.equal(nearestDoor(0,4.6),null);
  const db=new PGlite({extensions:{pgcrypto}});
  try{
    await db.exec(`create role anon;create role authenticated;create schema extensions;create extension pgcrypto with schema extensions;
      create table public.flash_family_draft_rooms(room_key text,is_started boolean,is_paused boolean,scheduled_at timestamptz);
      create table public.flash_family_live_draft_picks(room_key text);
      create table public.leagues(id text, current_matchup_number int);
      create table public.flash_family_matchups(league_id text,week int,display_order int,home_team_id text,away_team_id text,home_score int,away_score int);`);
    await db.exec(read('supabase/migrations/20261210090000_add_prospera_gm_profiles.sql'));
    await db.exec(read('supabase/migrations/20261210101500_prospera_district.sql'));
    await db.exec(`insert into public.prospera_gm_profiles(corporation_id,code_hash) values('a',extensions.crypt('TEST',extensions.gen_salt('bf',4)));
      insert into public.flash_family_draft_rooms values('main',true,false,null);
      insert into public.flash_family_live_draft_picks values('main'),('test');
      insert into public.leagues values('flash-family-season-1',2);
      insert into public.flash_family_matchups values('flash-family-season-1',2,1,'home','away',2,1);
      set role anon;`);
    await assert.rejects(db.query("select public.prospera_district('a','wrong')"),{code:'42501'});
    const {snapshot}= (await db.query("select public.prospera_district('a','TEST') as snapshot")).rows[0];
    assert.deepEqual(snapshot.profiles,{a:null});assert.deepEqual(snapshot.draft,{started:true,paused:false,scheduled:null,picks:1});
    assert.deepEqual(snapshot.matchup,{week:2,home:'home',away:'away',homeScore:2,awayScore:1});
    console.log('Passed entrances, footprints, sliding, boundary and camera clearance, GM access and shared district data.');
  }finally{await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
