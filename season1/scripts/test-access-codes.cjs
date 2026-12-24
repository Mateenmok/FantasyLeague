const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const source = file => fs.readFileSync(path.join(root, file), 'utf8');
const storage = map => ({ getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key) });

async function enter(code) {
  const nodes = new Map();
  const get = selector => {
    if (!nodes.has(selector)) nodes.set(selector, {
      value: '', events: {}, action: 'home.html', opened: false,
      addEventListener(event, fn) { this.events[event] = fn; },
      getAttribute() { return null; }, setAttribute() {}, removeAttribute() {}, select() {}, focus() {},
      showModal() { this.opened = true; }, close() {}, querySelector(child) { return get(selector + ' ' + child); },
    });
    return nodes.get(selector);
  };
  get('#accessCodeInput').value = code;
  const local = new Map([['pokeleague.accessCode', 'NETO'], ['pokeleague.accountId', 'neto'], ['pokeleague.adminState.v1', '{"season":1}']]);
  const session = new Map([['pokeleague.accessCode', 'NETO'], ['pokeleague.matchupPrep', 'PREP']]);
  const before = { local: [...local], session: [...session] };
  const requests = [];
  let destination;
  const context = vm.createContext({
    document: { querySelector: get }, localStorage: storage(local), sessionStorage: storage(session),
    window: { location: { assign: url => { destination = url; } }, PokeLeagueGuest: {
      normalize: value => value.trim().toUpperCase(),
      read: async code => { requests.push(code); return null; },
    } },
    fetch: async url => { requests.push(url); return { ok: true, json: async () => JSON.parse(source('data/teams.json')) }; },
  });
  vm.runInContext(source('../season2/home/trainers.js'), context);
  vm.runInContext(source('js/access.js'), context);
  await get('.access-form').events.submit({ preventDefault() {} });
  return { destination, local, session, before, requests, nodes, profiles: context.window.PokeLeagueSeason2 };
}

(async () => {
  for (const code of ['Season1', ' season1 ', 'SEASON1', 'season2', ' SEaSoN2 ', 'SEASON2']) {
    const result = await enter(code);
    assert.equal(result.destination, undefined);
    assert.equal(result.nodes.get('[data-access-status]').textContent, 'That access code is not on the league list.');
    assert.deepEqual([...result.local], result.before.local);
    assert.deepEqual([...result.session], result.before.session);
    assert.deepEqual(result.requests, ['data/teams.json?v=teams8', code.trim().toUpperCase()]);
  }
  for (const code of ['OHKO', ' OhKo ']) {
    const result = await enter(code);
    assert.equal(result.destination, 'ohko.html');
    assert.deepEqual([...result.local], result.before.local);
    assert.deepEqual([...result.session], [...result.before.session, ['pokeleague.ohko', 'OHKO']]);
    assert.deepEqual(result.requests, []);
  }
  assert.equal((await enter('NETO')).destination, 'home.html');
  const season1Omen = await enter('REGAL');
  assert.equal(season1Omen.destination, 'home.html');
  assert.equal(season1Omen.local.get('pokeleague.accessCode'), 'REGAL');
  assert.equal(season1Omen.local.get('pokeleague.accountId'), 'omen');
  assert.equal(season1Omen.profiles.current(), undefined);
  assert.equal((await enter('DRAFTTEST1')).destination, 'home.html');
  assert.equal((await enter('PREP')).destination, 'matchup-prep.html');
  for (const { code, id, name, company } of [
    { code: 'WoRm', id: 'pufferz', name: 'Pufferz', company: 'The Worm Depot' },
    { code: 'HyDrA', id: 'shdwemp', name: 'SHDWEMP', company: "Hydrapplebee's" },
    { code: 'DeLi', id: 'flan', name: 'FLAN', company: "Emboar's Head" },
    { code: 'SaLaZ', id: 'chorizo', name: 'CHORIZO', company: 'Salazzler Steakhouse' },
    { code: 'OmEn', id: 'omen', name: 'OMEN', company: 'RuneBalance' },
    { code: 'SnArL', id: 'norfiril', name: 'NORFIRIL', company: 'ZapChat' },
    { code: 'HoT', id: 'fear', name: 'FEAR', company: "Flamin' Hot Typhlos" },
    { code: 'RbUlL', id: 'letsnot', name: 'LETSNOT', company: 'Rage Bull' },
  ]) {
    for (const input of [code.toUpperCase(), '  ' + code + ' ']) {
      const result = await enter(input);
      assert.equal(result.destination, 'season2/');
      assert.deepEqual(result.requests, []);
      assert.deepEqual([...result.local], result.before.local);
      assert.deepEqual([...result.session], [...result.before.session, ['pokeleague.season2.trainerId', id]]);
      const profile = result.profiles.current();
      assert.equal(profile.name, name);
      assert.equal(profile.corporation.name, company);
      assert.equal(profile.isAdmin, undefined);
      assert.equal(profile.teamId, undefined);
      result.profiles.clear();
      assert.equal(result.profiles.current(), undefined);
      assert.deepEqual([...result.session], result.before.session);
    }
    const guest = await enter('GUEST1');
    assert.equal(guest.nodes.get('[data-guest-dialog]').opened, true);
    assert.equal(guest.destination, undefined);
    const guestForm = guest.nodes.get('[data-guest-form]');
    guestForm.querySelector('input').value = code;
    await guestForm.events.submit({ preventDefault() {} });
    assert.match(guestForm.querySelector('[data-guest-status]').textContent, /reserved/);
  }
  const invalid = await enter('not-an-account');
  assert.equal(invalid.destination, undefined);
  assert.deepEqual([...invalid.local], invalid.before.local);

  console.log('PASS: Retired access codes are rejected and existing access routes still work.');

  const { PGlite } = require(process.env.PGLITE_PATH || '@electric-sql/pglite');
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create table league_teams(league_id text,team_access_code text,owner_name text);');
    await db.exec(source('supabase/migrations/20261006190000_add_guest_accounts.sql').split('-- Deliberately separate')[0] + 'commit;');
    await db.exec(source('supabase/migrations/20261019210000_reserve_prep_access_code.sql'));
    await db.exec(source('supabase/migrations/20261101170000_reserve_season_two_workspace_code.sql'));
    await assert.rejects(db.query('select register_flash_family_guest($1,$2)', ['GUEST1', 'Season1']), /reserved/);
    await assert.rejects(db.query("insert into flash_family_guest_accounts(nickname) values('Season1')"), /guest_season_two_workspace_code_reserved/);
    await db.exec(source('supabase/migrations/20261210064000_reserve_company_town_code.sql'));
    await assert.rejects(db.query('select register_flash_family_guest($1,$2)', ['GUEST1', 'Season2']), /guest_company_town_code_reserved/);
    await db.exec(source('supabase/migrations/20261211201500_reserve_ohko_access_code.sql'));
    await assert.rejects(db.query('select register_flash_family_guest($1,$2)', ['GUEST1', 'OHKO']), /guest_ohko_code_reserved/);
    await assert.rejects(db.query("insert into league_teams(team_access_code) values(' ohko ')"), /team_ohko_code_reserved/);
    await db.exec(source('supabase/migrations/20261218220000_reserve_worm_access_code.sql'));
    await assert.rejects(db.query('select register_flash_family_guest($1,$2)', ['GUEST1', 'Worm']), /guest_worm_code_reserved/);
    await assert.rejects(db.query("insert into league_teams(team_access_code) values(' worm ')"), /team_worm_code_reserved/);
    await db.exec(source('supabase/migrations/20261223160000_reserve_hydra_access_code.sql'));
    await assert.rejects(db.query('select register_flash_family_guest($1,$2)', ['GUEST1', 'Hydra']), /guest_hydra_code_reserved/);
    await assert.rejects(db.query("insert into league_teams(team_access_code) values(' hydra ')"), /team_hydra_code_reserved/);
    await db.exec(source('supabase/migrations/20261223161500_reserve_deli_access_code.sql'));
    await assert.rejects(db.query('select register_flash_family_guest($1,$2)', ['GUEST1', 'Deli']), /guest_deli_code_reserved/);
    await assert.rejects(db.query("insert into league_teams(team_access_code) values(' deli ')"), /team_deli_code_reserved/);
    await db.exec(source('supabase/migrations/20261224180000_reserve_salaz_access_code.sql'));
    await assert.rejects(db.query('select register_flash_family_guest($1,$2)', ['GUEST1', 'Salaz']), /guest_salaz_code_reserved/);
    await assert.rejects(db.query("insert into league_teams(team_access_code) values(' salaz ')"), /team_salaz_code_reserved/);
    await db.exec(source('supabase/migrations/20261224190000_reserve_omen_access_code.sql'));
    // Season 1 guest registration already reserves Omen as an account name.
    await assert.rejects(db.query('select register_flash_family_guest($1,$2)', ['GUEST1', 'Omen']), /That nickname is reserved/);
    await assert.rejects(db.query("insert into flash_family_guest_accounts(nickname) values('Omen')"), /guest_omen_code_reserved/);
    await assert.rejects(db.query("insert into league_teams(team_access_code) values(' omen ')"), /team_omen_code_reserved/);
    await db.exec(source('supabase/migrations/20261224200000_reserve_snarl_access_code.sql'));
    await assert.rejects(db.query('select register_flash_family_guest($1,$2)', ['GUEST1', 'Snarl']), /guest_snarl_code_reserved/);
    await assert.rejects(db.query("insert into league_teams(team_access_code) values(' snarl ')"), /team_snarl_code_reserved/);
    await db.exec(source('supabase/migrations/20261224210000_reserve_hot_rbull_access_codes.sql'));
    for (const code of ['hot', 'rbull']) {
      await assert.rejects(db.query('select register_flash_family_guest($1,$2)', ['GUEST1', code]), new RegExp('guest_' + code + '_code_reserved'));
      await assert.rejects(db.query("insert into league_teams(team_access_code) values($1)", [' ' + code + ' ']), new RegExp('team_' + code + '_code_reserved'));
    }
    const account = (await db.query('select register_flash_family_guest($1,$2) as account', ['GUEST1', 'Viewer Test'])).rows[0].account;
    assert.equal(account.isAdmin, false);
    assert.equal(account.teamId, null);
    assert.equal((await db.query("select read_flash_family_guest_account('Season1') as account")).rows[0].account, null);
    console.log('PASS: Retired access codes remain reserved; regular guest registration still works.');
  } finally { await db.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
