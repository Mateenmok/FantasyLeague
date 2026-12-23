// Offline only. Run with pngjs 7 on NODE_PATH after updating the Champions
// sheet or eligible pool. No image processing or downloads in the browser.
// node season2/scripts/waiver-framing.cjs [--check]
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { PNG } = require("pngjs");
const { pool } = require("../home/data/waivers.json");
const { pokemon } = require("../home/data/waiver-details.json");

const sheet = PNG.sync.read(fs.readFileSync(path.resolve(__dirname, "../../season1/images/sprites/ohko-md.png")));
assert.equal(sheet.width, 2208);
assert.equal(sheet.height, 2208);
const tile = 128;
const airborne = new Set([
  "aegislashshield", "aerodactyl", "altaria", "banette", "basculegion", "beedrill",
  "castform", "chandelure", "chimecho", "cofagrigus", "cryogonal", "dragapult",
  "eelektross", "flapple", "floetteeternal", "froslass", "glalie", "glimmora",
  "gliscor", "gyarados", "hydreigon", "klefki", "latias", "latios", "metagross",
  "porygonz", "qwilfish", "regieleki", "reuniclus", "rotom", "rotomwash", "rotomheat",
  "rotomfan", "rotomfrost", "rotommow", "salamence", "sharpedo", "vanilluxe",
  "vivillonfancy", "volcarona",
]);

// Ignore transparent padding, compression fringes and the faint baked shadow.
// Keep the occupied span of every row so a wing can extend under a corner
// without budgeting that space for the whole rectangular tile.
function measure(icon) {
  const [u, v] = icon.map(percent => Math.round(percent / 100 * (sheet.width - tile)));
  let left = tile, right = 0, mass = 0, moment = 0;
  const edges = [];
  for (let y = 0; y < tile; y++) {
    let l = tile, r = 0, count = 0, sum = 0;
    for (let x = 0; x < tile; x++) {
      const alpha = sheet.data[((v + y) * sheet.width + u + x) * 4 + 3];
      if (alpha < 48) continue;
      l = Math.min(l, x);
      r = x + 1;
      count += alpha / 255;
      sum += (x + .5) * alpha / 255;
    }
    if (!count) continue;
    mass += count;
    moment += sum;
    edges.push({ l, r, y, count, sum });
    left = Math.min(left, l);
    right = Math.max(right, r);
  }
  assert(mass > 0);
  const top = edges[0].y, bottom = edges.at(-1).y + 1;
  const w = right - left, h = bottom - top;
  const center = (left + right) * .33 + moment / mass * .34;
  const base = edges.filter(row => row.y >= bottom - h * .17);
  const foot = base.reduce((n, e) => n + e.sum, 0) / base.reduce((n, e) => n + e.count, 0);
  return { edges, center, foot, top, bottom, w, h, mass };
}

// Card width is 100. The cost and Mega marks have independent safe areas.
// Keep the larger of both possible prices for paired roster entries.
function frame(row) {
  const { w, h, top, bottom, mass, center, foot, edges } = measure(pokemon[row.forms[0]].icon);
  const floats = airborne.has(row.id);
  const anchor = floats ? (top + bottom) / 2 : bottom;
  // Preserve the existing corner clearances even without the badge backing.
  const priceRight = Math.max(row.points, row.conditional?.points || 0) >= 10 ? 49 : 43.5;
  // The sheet gives smaller species less space in the tile. Preserve some
  // of that difference, balancing height, breadth and ink coverage.
  // Thin silhouettes (including Rotom) can reach native resolution on
  // typical desktop cards without magnifying dense, compact forms like Ditto.
  const natural = .57 * Math.pow(Math.max(w, h) / 124, mass < 3200 ? 0 : .27);
  const size = Math.min(natural, 71 / w, 60 / h, Math.sqrt(1875 / mass));
  let best;
  for (let step = 0; step < 40; step++) {
    const scale = size - step * .006;
    if (best && best.score > scale * tile) break;
    // Let short airborne silhouettes approach the arch without dropping
    // tall ones. Floette's thin legs can overlap the arch like a foot.
    const hoverY = row.id === "floetteeternal" ? 44.5
      : Math.max(41, Math.min(46, 65 - h * scale / 2));
    const y = floats ? hoverY : 68.5;
    for (let shift = -5; shift <= 5; shift++) {
      const x = 50 + shift;
      const score = scale * tile - Math.abs(shift) * .73;
      if (best && best.score >= score) continue;
      const blocked = edges.some(edge => {
        const high = y + (edge.y - anchor) * scale;
        if (high >= 20.5) return false;
        const l = x + (edge.l - center) * scale;
        const r = x + (edge.r - center) * scale;
        return (high < 19 && l < priceRight) || (row.megaForms.length && r > 79);
      });
      if (!blocked) best = { scale, shift, score, y };
    }
  }
  assert(best, row.id + " needs a clear pose");
  // When the 128px cap kicks in, let the extra space open mostly above
  // short floaters. Pin their lower quarter instead of their midpoint.
  const pin = floats && best.y > 41 ? h / 4 : 0;
  const contact = Math.max(24, w * (floats ? .56 : .8));
  const offset = floats ? 0 : (foot - center) * .6 / tile;
  return [
    best.scale * tile, center / tile * 100, (anchor + pin) / tile * 100,
    best.shift, offset, contact / tile * 100, floats ? best.y + pin * best.scale : 0
  ].map(n => Number(n.toFixed(3)));
}

const lines = pool.map(row => "  " + row.id + ": [" + frame(row).join(", ") + "],").sort();
const output = [
  "// Generated from Champions alpha masks by season2/scripts/waiver-framing.cjs.",
  "// Tile width (% card), optical center & anchor (% tile), horizontal shift",
  "// (% card), shadow offset (tiles), contact width (% tile), hover anchor",
  "// (% card width, zero for grounded poses).",
  "export const framing = {", ...lines, "};", "",
].join("\n");
const dest = path.resolve(__dirname, "../home/waiver-framing.js");
if (process.argv.includes("--check")) assert.equal(fs.readFileSync(dest, "utf8"), output);
else fs.writeFileSync(dest, output);
console.log(lines.length + " Champions sprite placements " + (process.argv.includes("--check") ? "verified." : "written."));
