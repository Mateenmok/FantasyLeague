const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { analyzeRoster } = require("../home/hq-analysis.js");
const { pool } = require("../home/data/waivers.json");
const dex = require("../home/data/waiver-details.json");
const byId = new Map(pool.map(row => [row.id, row]));
const analyze = (...roster) => analyzeRoster(byId, dex, roster);

assert.deepEqual(analyze(), { points: 0, megaCount: 0, types: [], weak: [], resist: [], immune: [] });
const mascot = analyze("orthworm");
assert.equal(mascot.points, 3);
assert.equal(mascot.megaCount, 0);
assert.deepEqual(mascot.types, [{ type: "Steel", count: 1 }]);
assert.deepEqual(mascot.weak.map(entry => entry.type), ["Fighting", "Fire", "Ground"]);
assert.deepEqual(mascot.immune, [{ type: "Poison", count: 1 }]);
assert.equal(mascot.resist.length, 10);

const linked = analyze("dondozo", "tatsugiri");
assert.equal(linked.points, 17);
assert.equal(linked.megaCount, 1);
assert.deepEqual(linked.types, [{ type: "Water", count: 2 }, { type: "Dragon", count: 1 }]);
assert.deepEqual(linked.resist.find(entry => entry.type === "Fire"), { type: "Fire", count: 2 });
const unpriced = new Map([["orthworm", { ...byId.get("orthworm"), points: null }]]);
assert.equal(analyzeRoster(unpriced, dex, ["orthworm"]).points, null);

// Exercise the full pool against the same Champions chart used by OHKO.
const bundle = fs.readFileSync(require.resolve("../../season1/js/vendor/ohko.js"), "utf8");
const chart = vm.runInNewContext(bundle + "\nChampionsCalc.TYPE_CHART[0]");
for (const row of pool) {
  const types = dex.pokemon[row.forms[0]].types;
  const summary = analyze(row.id);
  const expected = { weak: [], resist: [], immune: [] };
  for (const [attack, damage] of Object.entries(chart)) {
    const multiplier = damage[types[0]] * (types[1] ? damage[types[1]] : 1);
    if (multiplier === 1) continue;
    const key = multiplier === 0 ? "immune" : multiplier > 1 ? "weak" : "resist";
    expected[key].push(attack);
  }
  for (const [key, attacks] of Object.entries(expected)) {
    assert.deepEqual(summary[key], attacks.sort().map(type => ({ type, count: 1 })), row.name + " " + key);
  }
}
console.log("Corporate HQ roster, points, Mega eligibility and all " + pool.length + " type profiles passed.");
