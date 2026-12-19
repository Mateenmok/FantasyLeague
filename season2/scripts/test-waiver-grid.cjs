const assert = require("node:assert/strict");
const { pool, unvalued } = require("../home/data/waivers.json");
const dex = require("../home/data/waiver-details.json");
const { buildIndex, search, total, pickupOptions, openWindow } = require("../home/waiver-rules.js");
const byId = new Map(pool.map(row => [row.id, row]));
const index = buildIndex(pool, dex);
const results = (query = "", options = {}, roster = []) =>
  search(index, {query, ...options}, new Set(roster), roster);

assert.equal(byId.size, 275);
assert.deepEqual(unvalued, []);
assert.equal(results().length, 275);
assert.equal(results("", {mega: true}).length, 80);
assert.equal(results("", {type: "Fire"}).every(item => dex.pokemon[item.row.id].types.includes("Fire")), true);
assert.equal(results("", {sort: "low"})[0].pricing.points, 1);
assert.equal(results("", {sort: "dex"})[0].row.dex, 3);
assert.equal(results("", {sort: "name"})[0].row.name, "Abomasnow");
for (const [id, data] of Object.entries(dex.pokemon)) {
  assert.equal(index.filter(row => row.ids.includes(id)).length, 1);
  assert.ok(data.moves.every(move => dex.moves[move]) && data.abilities.every(name => dex.abilities[name]));
  assert.equal(data.icon.length, 2);
}
for (const row of pool) assert.ok(results(row.name).some(match => match.row.id === row.id), row.name);
for (const text of ["Fake Out", "Intimidate", "Heat Wave"]) {
  const hits = results(text);
  assert(hits.length > 0);
  for (const {initialForm} of hits) {
    const p = dex.pokemon[initialForm];
    assert([...p.moves, ...p.abilities].includes(text), text + " / " + initialForm);
  }
}
assert.equal(results("battle bond")[0].initialForm, "greninjabond");
assert.equal(results("mega charizard x")[0].initialForm, "charizardmegax");
assert.equal(results("Alolan Raichu")[0].row.id, "raichualola");
assert.equal(results("Dondozo", {tier: "Diamond", points: "8"})[0].pricing.points, 8);
assert.equal(results("Dondozo", {tier: "Gold", points: "5"})[0].pricing.points, 5);
assert.equal(results("Dondozo", {tier: "Gold", points: "8"}).length, 0);
assert.equal(results("1 pt").some(item => item.row.points === 10), false);
assert.equal(results("Dondozo", {}, ["tatsugiri"])[0].pricing.points, 8);
assert.equal(results("Dondozo", {}, ["dondozo"]).length, 0);
assert.equal(total(byId, ["tatsugiri", "dondozo"]), 17);
const state = {
  serverTime: "2026-01-02T00:00:00Z", settings: {startAt: null, endAt: null, pointCap: 16, rosterCap: 2},
  rosters: {pufferz: ["dondozo"], other: ["absol"]}, mascot: null,
  managerConfigured: true, allowance: {used: 0, limit: 1},
};
const options = () => pickupOptions(byId, state, "pufferz", "tatsugiri");
assert(!openWindow(state));
assert.deepEqual(options(), []);
Object.assign(state.settings, {startAt: "2026-01-01T00:00:00Z", endAt: "2026-01-03T00:00:00Z"});
assert.deepEqual(pickupOptions(byId, state, "pufferz", "absol"), []);
assert.deepEqual(options(), [{drop: "dondozo", points: 9}]);
state.mascot = "dondozo";
assert.deepEqual(options(), []);
state.settings.pointCap = 17;
assert.deepEqual(options(), [{drop: null, points: 17}]);
state.allowance.used = 1;
assert.deepEqual(options(), []);
console.log("Season 2 grid, search, linked forms, shared ownership and roster totals passed.");
