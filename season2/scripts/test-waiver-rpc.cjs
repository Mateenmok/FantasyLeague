// No network or persistent database. The test credentials and extra team exist
// only for this in-memory PGlite instance.
const { PGlite } = require(process.env.PGLITE_PATH || '@electric-sql/pglite');
const { randomBytes, createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { seedSql, poolFile, sqlFile } = require('./seed-waivers.cjs');

const migration = path.join(path.dirname(sqlFile), '20261219010000_season2_waivers.sql');
const mascotMigration = path.join(path.dirname(sqlFile), '20261224220000_season2_worm_depot_mascot.sql');
const publicTeams = [
  { id: 'shdwemp', code: 'HYDRA', migration: '20261223160100_season2_shdwemp.sql' },
  { id: 'flan', code: 'DELI', migration: '20261223161600_season2_flan.sql' },
  { id: 'chorizo', code: 'SALAZ', migration: '20261224180100_season2_chorizo.sql' },
  { id: 'omen', code: 'OMEN', migration: '20261224190100_season2_omen.sql' },
  { id: 'norfiril', code: 'SNARL', migration: '20261224200100_season2_norfiril.sql' },
  { id: 'fear', code: 'HOT', migration: '20261224210100_season2_fear_letsnot.sql' },
  { id: 'letsnot', code: 'RBULL', migration: '20261224210100_season2_fear_letsnot.sql' },
];
const { pool } = JSON.parse(fs.readFileSync(poolFile, 'utf8'));
const prices = fs.readFileSync(sqlFile, 'utf8');
assert.equal(prices, seedSql(pool));
assert.throws(() => seedSql([pool[0], pool[0]]), /Duplicate/);
assert.throws(() => seedSql([{id: 'invalid id', points: 2}]));
assert.throws(() => seedSql([{id: 'ok', points: 2, conditional: {with: 'absent', points: 3}}]), /partner/);

(async () => {
  const db = new PGlite();
  const code = randomBytes(32).toString('hex');
  const digest = createHash('sha256').update(code).digest('hex');
  const rpc = async (sql, args) => (await db.query('select public.' + sql + ' as data', args)).rows[0].data;
  const read = (id = 'pufferz', before = null, limit = 30) =>
    rpc('read_season2_waivers($1, $2, $3)', [id, before, limit]);
  const move = (add, drop = null, token = code, id = 'pufferz') =>
    rpc('submit_season2_waiver($1, $2, $3, $4)', [id, token, add, drop]);
  const admin = sql => db.exec('reset role; ' + sql + '; set role anon;');
  const open = "start_at = now() - interval '1 hour', end_at = now() + interval '1 hour'";
  const rules = values => admin('update season2_waivers.settings set ' + values);
  const snapshot = async () => {
    const { serverTime, ...state } = await read();
    return state;
  };
  try {
    // No Season 1 tables, functions or accounts exist in this database.
    await db.exec('create role anon; create role authenticated; grant usage on schema public to anon, authenticated');
    await db.exec(fs.readFileSync(migration, 'utf8'));
    await db.exec(prices);
    for (const file of new Set(publicTeams.map(team => team.migration))) {
      await db.exec(fs.readFileSync(path.join(path.dirname(sqlFile), file), 'utf8'));
    }
    const seeded = await db.query('select count(*)::int as n from season2_waivers.prices');
    assert.equal(seeded.rows[0].n, pool.length);
    for (const role of ['anon', 'authenticated']) {
      await db.exec('reset role; set role ' + role);
      for (const table of ['teams', 'prices', 'rosters', 'weekly_usage', 'settings', 'transactions']) {
        await assert.rejects(db.query('select * from season2_waivers.' + table), /permission denied/);
        await assert.rejects(db.query('delete from season2_waivers.' + table), /permission denied/);
      }
      assert.ok(Number.isFinite(Date.parse((await read()).serverTime)));
      assert.deepEqual(await snapshot(), {
        settings: {currentWeek: 0, pointCap: 50, rosterCap: 10, startAt: null, endAt: null},
        teams: {
          pufferz: 'The Worm Depot', shdwemp: "Hydrapplebee's", flan: "Emboar's Head",
          chorizo: 'Salazzler Steakhouse', omen: 'RuneBalance', norfiril: 'ZapChat',
          fear: "Flamin' Hot Typhlos", letsnot: 'Rage Bull',
        },
        rosters: {pufferz: [], shdwemp: [], flan: [], chorizo: [], omen: [], norfiril: [], fear: [], letsnot: []},
        managerConfigured: false, mascot: null, allowance: {used: 0, limit: 1},
        transactions: [], hasMore: false,
      });
      await assert.rejects(read('not_a_team'), /Unknown Season 2/);
      await assert.rejects(move('dondozo'), /authorization/);
    }

    await db.exec('reset role');
    await db.query("update season2_waivers.teams set manager_hash = decode($1, 'hex') where id = 'pufferz'", [digest]);
    await admin(`
      insert into season2_waivers.teams (id, name) values ('test_team', 'Test');
      insert into season2_waivers.prices (id, points) values ('unpriced', null);
      insert into season2_waivers.rosters(team_id, slot_number, pokemon_slug)
        values ('test_team', 1, 'absol')`);
    const state = await read();
    assert.equal(state.managerConfigured, true);
    assert.equal((await read('test_team')).managerConfigured, false);
    assert.deepEqual(state.rosters.test_team, ['absol']);
    assert.ok(!JSON.stringify(state).includes(digest));
    for (const token of [null, '', 'WORM', code + 'x']) {
      await assert.rejects(move('dondozo', null, token), /authorization/);
    }
    await assert.rejects(move('dondozo', null, code, 'test_team'), /authorization/);
    await assert.rejects(move('dondozo'), /closed/);
    await rules("start_at = now() + interval '1 hour', end_at = now() + interval '2 hours'");
    await assert.rejects(move('dondozo'), /closed/);
    await rules("start_at = now() - interval '2 hours', end_at = now() - interval '1 hour'");
    await assert.rejects(move('dondozo'), /closed/);
    await rules(open);
    // Verify the real mascot registration, then restore the empty-roster fixture.
    const empty = await snapshot();
    await db.exec('reset role; begin;');
    await db.exec(fs.readFileSync(mascotMigration, 'utf8'));
    await db.exec('set role anon');
    assert.deepEqual(await snapshot(), {
      ...empty, mascot: 'orthworm', rosters: { ...empty.rosters, pufferz: ['orthworm'] },
    });
    const other = await read('shdwemp');
    assert.equal(other.mascot, null);
    assert.deepEqual(other.rosters.pufferz, ['orthworm']);
    await assert.rejects(move(null, 'orthworm'), /mascot/);
    await db.exec('rollback; set role anon');
    assert.deepEqual(await snapshot(), empty);

    for (const team of publicTeams) {
      assert.equal((await read(team.id)).managerConfigured, false);
      await assert.rejects(move('dondozo', null, team.code, team.id), /authorization/);
      await assert.rejects(move('dondozo', null, code, team.id), /authorization/);
    }
    await assert.rejects(move(null), /valid roster move/);
    await assert.rejects(move('dondozo', 'dondozo'), /valid roster move/);
    await assert.rejects(move('missing'), /no Season 2 price/);
    await assert.rejects(move('unpriced'), /no Season 2 price/);
    await assert.rejects(move('absol'), /already on a roster/);
    await assert.rejects(move(null, 'absol'), /not on your roster/);

    const first = await move('dondozo');
    assert.deepEqual(first.rosters.pufferz, ['dondozo']);
    for (const team of publicTeams) assert.deepEqual(first.rosters[team.id], []);
    assert.equal(first.mascot, null);
    assert.deepEqual(first.allowance, {used: 1, limit: 1});
    assert.equal(first.transactions[0].action, 'added');
    await assert.rejects(move('tatsugiri', 'dondozo'), /Weekly pickup limit/);
    const dropped = await move(null, 'dondozo');
    assert.deepEqual(dropped.rosters.pufferz, []);
    assert.equal(dropped.allowance.used, 1);
    await rules(open);
    await assert.rejects(move('tatsugiri'), /Weekly pickup limit/);

    await admin(`
      update season2_waivers.settings set current_week = 1, point_cap = 16, roster_cap = 3;
      insert into season2_waivers.weekly_usage(team_id, week, pickup_limit) values ('pufferz', 1, 2);
      insert into season2_waivers.rosters(team_id, slot_number, pokemon_slug, is_mascot)
        values ('pufferz', 1, 'abomasnow', true), ('pufferz', 2, 'dondozo', false),
               ('pufferz', 4, 'aerodactyl', false)`);
    const before = await snapshot();
    assert.equal(before.mascot, 'abomasnow');
    assert.deepEqual(before.allowance, {used: 0, limit: 2});
    await assert.rejects(move(null, 'abomasnow'), /mascot/);
    await assert.rejects(move('tatsugiri', 'abomasnow'), /mascot/);
    await assert.rejects(move('absol', 'aerodactyl'), /already on a roster/);
    await assert.rejects(move('tatsugiri'), /Roster is full/);
    // 2 + 5 + 9 initially appears legal, but Dondozo is worth 8 with Tatsugiri.
    await assert.rejects(move('tatsugiri', 'aerodactyl'), /point cap/);
    assert.deepEqual(await snapshot(), before, 'Failed moves must not alter usage, roster or log');
    await rules('point_cap = 19');
    const swap = await move('tatsugiri', 'aerodactyl');
    assert.deepEqual(swap.rosters.pufferz, ['abomasnow', 'dondozo', 'tatsugiri']);
    assert.equal(swap.allowance.used, 1);
    assert.deepEqual(swap.transactions.slice(0, 2).map(m => [m.pokemon_slug, m.action, m.source]),
      [['tatsugiri', 'added', 'waiver'], ['aerodactyl', 'dropped', 'waiver']]);
    await rules('point_cap = 7');
    const solo = await move(null, 'tatsugiri');
    assert.deepEqual(solo.rosters.pufferz, ['abomasnow', 'dondozo']);
    assert.equal(solo.allowance.used, 1);
    await rules('point_cap = 19');
    await move('tatsugiri', 'dondozo');
    await assert.rejects(move('dondozo'), /Weekly pickup limit/);
    await rules('current_week = 2, point_cap = 16');
    await assert.rejects(move('dondozo'), /point cap/);
    const page = await read('pufferz', null, 2);
    assert.equal(page.hasMore, true);
    assert.equal(page.transactions.length, 2);
    const next = await read('pufferz', page.transactions[1].id);
    assert.equal(next.hasMore, false);
    assert.deepEqual([...page.transactions, ...next.transactions], (await read()).transactions);
    assert.deepEqual((await read()).allowance, {used: 0, limit: 1});
    await rules('current_week = 1');
    assert.deepEqual((await read()).allowance, {used: 2, limit: 2});
    console.log('Season 2 waiver RPC checks passed in memory.');
  } finally {
    await db.close();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
