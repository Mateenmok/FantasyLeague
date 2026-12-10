const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pglite = require.resolve(process.env.PGLITE_PATH || '@electric-sql/pglite');
const { PGlite } = require(pglite);
const { pgcrypto } = require(path.join(path.dirname(pglite), 'contrib/pgcrypto.cjs'));

(async () => {
  const db = new PGlite({ extensions: { pgcrypto } });
  try {
    await db.exec('create role anon; create role authenticated; create schema extensions; create extension pgcrypto with schema extensions;');
    await db.exec(fs.readFileSync(path.join(__dirname, '../supabase/migrations/20261210090000_add_prospera_gm_profiles.sql'), 'utf8'));
    await db.exec(`insert into public.prospera_gm_profiles(corporation_id,code_hash)
      values ('team-a', extensions.crypt('FIRST',extensions.gen_salt('bf',4))),
             ('team-b', extensions.crypt('SECOND',extensions.gen_salt('bf',4)));
      set role anon;`);
    const profile = async (team, code, appearance = null, revision = null) =>
      (await db.query('select public.prospera_gm_profile($1,$2,$3,$4) as profile',
        [team, code, appearance && JSON.stringify(appearance), revision])).rows[0].profile;
    const look = { version: 1, hat: 5, face: 5, color: 8, outfit: 11 };
    await assert.rejects(db.query('select * from public.prospera_gm_profiles'), { code: '42501' });
    await assert.rejects(profile('team-a', 'SECOND'), { code: '42501' });
    await assert.rejects(profile('unknown', 'FIRST'), { code: '42501' });
    assert.equal((await profile('team-a', ' first ')).appearance, null);
    for (const bad of [{ ...look, hat: 6 }, { ...look, face: null }, { ...look, outfit: '0' }, { version: 2 }]) {
      await assert.rejects(profile('team-a', 'FIRST', bad, 0), { code: '23514' });
    }
    const saved = await profile('team-a', 'FIRST', look, 0);
    assert.deepEqual(saved, { corporation: 'team-a', appearance: look, revision: 1 });
    assert.deepEqual(await profile('team-a', 'FIRST', look, 0), saved);
    await assert.rejects(profile('team-a', 'FIRST', { ...look, hat: 0 }, 0), { code: '40001' });
    await assert.rejects(profile('team-a', 'SECOND', look, 1), { code: '42501' });
    assert.deepEqual(await profile('team-a', 'FIRST'), saved);
    assert.equal((await profile('team-b', 'SECOND')).appearance, null);
    console.log('Passed corporation access, isolation, appearance validation, saves, retries and concurrent edits.');
  } finally { await db.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
