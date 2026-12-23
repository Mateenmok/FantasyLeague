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

// Weight each visible pixel by the alpha coverage in a 13px square around it.
// A thin tail still counts, but much less than the same ink inside a torso.
// The summed-area table keeps this independent of the neighborhood size.
function body(mask) {
  const stride = tile + 1;
  const prefix = new Float64Array(stride * stride);
  for (let y = 0; y < tile; y++) {
    let row = 0;
    for (let x = 0; x < tile; x++) {
      row += mask[y * tile + x];
      prefix[(y + 1) * stride + x + 1] = prefix[y * stride + x + 1] + row;
    }
  }
  const columns = new Float64Array(tile), rows = new Float64Array(tile);
  let weight = 0, moment = 0;
  for (let y = 0; y < tile; y++) {
    const t = Math.max(0, y - 6) * stride, b = Math.min(tile, y + 7) * stride;
    for (let x = 0; x < tile; x++) {
      const alpha = mask[y * tile + x];
      if (!alpha) continue;
      const l = Math.max(0, x - 6), r = Math.min(tile, x + 7);
      const density = (prefix[b + r] - prefix[b + l] - prefix[t + r] + prefix[t + l]) / (13 * 13);
      const ink = alpha * (.25 + .75 * density);
      weight += ink;
      moment += ink * (x + .5);
      columns[x] += ink;
      rows[y] += ink;
    }
  }
  // Measure aspect on the middle 90% of the silhouette, away from the tips.
  function span(axis) {
    let lo = 0, hi = tile - 1, trim = weight * .05;
    while (axis[lo] < trim) trim -= axis[lo++];
    trim = weight * .05;
    while (axis[hi] < trim) trim -= axis[hi--];
    return { start: lo, length: hi - lo + 1 };
  }
  const vertical = span(rows);
  return { weight, cx: moment / weight, width: span(columns).length, height: vertical.length, top: vertical.start };
}

// Ignore transparent padding, compression fringes and the faint baked shadow.
// Keep the occupied span of every row so a wing can extend under a corner
// without budgeting that space for the whole rectangular tile.
function measure(icon) {
  const [u, v] = icon.map(percent => Math.round(percent / 100 * (sheet.width - tile)));
  let left = tile, right = 0, mass = 0;
  const mask = new Float64Array(tile * tile);
  const edges = [];
  for (let y = 0; y < tile; y++) {
    let l = tile, r = 0, count = 0, sum = 0;
    for (let x = 0; x < tile; x++) {
      const alpha = sheet.data[((v + y) * sheet.width + u + x) * 4 + 3];
      if (alpha < 48) continue;
      mask[y * tile + x] = alpha / 255;
      l = Math.min(l, x);
      r = x + 1;
      count += alpha / 255;
      sum += (x + .5) * alpha / 255;
    }
    if (!count) continue;
    mass += count;
    edges.push({ l, r, y, count, sum });
    left = Math.min(left, l);
    right = Math.max(right, r);
  }
  assert(mass > 0);
  const top = edges[0].y, bottom = edges.at(-1).y + 1;
  const w = right - left, h = bottom - top;
  const core = body(mask);
  const center = (left + right) * .2 + core.cx * .6;
  const base = edges.filter(row => row.y >= bottom - h * .17);
  const foot = base.reduce((n, e) => n + e.sum, 0) / base.reduce((n, e) => n + e.count, 0);
  return { edges, center, foot, top, bottom, w, h, mass, core };
}

// Card width is 100. The cost and Mega marks have independent safe areas.
// Keep the larger of both possible prices for paired roster entries.
function frame(row, pose) {
  const { w, h, top, bottom, mass, core, center, foot, edges } = pose;
  const floats = airborne.has(row.id);
  const anchor = floats ? (top + bottom) / 2 : bottom;
  // Include breathing room beyond the unboxed one- or two-digit price.
  const priceRight = Math.max(row.points, row.conditional?.points || 0) >= 10 ? 35 : 28;
  // A typical M-D body occupies ~4500 weighted pixels. Give it 49 card
  // units per 100 source pixels. Use a softer correction than square root
  // to preserve natural variation, with a small adjustment for broad poses.
  const shape = Math.max(.95, Math.min(1.03, (core.height / core.width) ** .075));
  const optical = .49 * (4500 / core.weight) ** .38 * shape;
  // The smallest Champions poses use an 88px frame inside the tile. Keep
  // compact species like Pikachu from matching the bulk of their evolutions.
  const areaLimit = Math.max(w, h) <= 88 ? 1000 : 1390;
  // Leave headroom above a substantial head, but allow ears, tails and
  // other fine tips into the margin. Never cut off the full silhouette.
  const vertical = floats ? 60 / h : Math.min(63.5 / h, 56 / (bottom - core.top));
  const size = Math.min(optical, .57, 72 / w, vertical, Math.sqrt(areaLimit / mass));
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

const areas = new Map();
const lines = pool.map(row => {
  const pose = measure(pokemon[row.forms[0]].icon);
  const placement = frame(row, pose);
  const scale = placement[0] / tile;
  areas.set(row.id, pose.mass * scale ** 2);
  return "  " + row.id + ": [" + placement.join(", ") + "],";
}).sort();
const output = [
  "// Generated from Champions alpha masks by season2/scripts/waiver-framing.cjs.",
  "// Tile width (% card), optical center & anchor (% tile), horizontal shift",
  "// (% card), shadow offset (tiles), contact width (% tile), hover anchor",
  "// (% card width, zero for grounded poses).",
  "export const framing = {", ...lines, "};", "",
].join("\n");
const dest = path.resolve(__dirname, "../home/waiver-framing.js");
if (process.argv.includes("--check")) {
  assert.equal(fs.readFileSync(dest, "utf8"), output);
  // Compare occupied area at the design size, before device rounding.
  // Leave the lightest and heaviest silhouettes free to differ naturally.
  const sorted = [...areas.values()].sort((a, b) => a - b);
  const percentile = p => sorted[Math.round((sorted.length - 1) * p)];
  assert(percentile(.9) / percentile(.1) < 1.7, "Large spread in sprite coverage");
  const ratio = areas.get("pelipper") / areas.get("raichu");
  assert(ratio > .85 && ratio < 1.15, "Check Pelipper and Raichu visual balance");
} else fs.writeFileSync(dest, output);
console.log(lines.length + " Champions sprite placements " + (process.argv.includes("--check") ? "verified." : "written."));
