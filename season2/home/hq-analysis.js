import { total } from "./waiver-rules.js";

// Non-neutral Champions attack → defense multipliers. The test checks these
// against OHKO's TYPE_CHART[0] without loading the calculator in Corporate HQ.
const chart = {
  Bug: { Dark: 2, Grass: 2, Psychic: 2, Fairy: 0.5, Fighting: 0.5, Fire: 0.5, Flying: 0.5, Ghost: 0.5, Poison: 0.5, Steel: 0.5 },
  Dark: { Ghost: 2, Psychic: 2, Dark: 0.5, Fairy: 0.5, Fighting: 0.5 },
  Dragon: { Dragon: 2, Steel: 0.5, Fairy: 0 },
  Electric: { Flying: 2, Water: 2, Dragon: 0.5, Electric: 0.5, Grass: 0.5, Ground: 0 },
  Fairy: { Dark: 2, Dragon: 2, Fighting: 2, Fire: 0.5, Poison: 0.5, Steel: 0.5 },
  Fighting: { Dark: 2, Ice: 2, Normal: 2, Rock: 2, Steel: 2, Bug: 0.5, Fairy: 0.5, Flying: 0.5, Poison: 0.5, Psychic: 0.5, Ghost: 0 },
  Fire: { Bug: 2, Grass: 2, Ice: 2, Steel: 2, Dragon: 0.5, Fire: 0.5, Rock: 0.5, Water: 0.5 },
  Flying: { Bug: 2, Fighting: 2, Grass: 2, Electric: 0.5, Rock: 0.5, Steel: 0.5 },
  Ghost: { Ghost: 2, Psychic: 2, Dark: 0.5, Normal: 0 },
  Grass: { Ground: 2, Rock: 2, Water: 2, Bug: 0.5, Dragon: 0.5, Fire: 0.5, Flying: 0.5, Grass: 0.5, Poison: 0.5, Steel: 0.5 },
  Ground: { Electric: 2, Fire: 2, Poison: 2, Rock: 2, Steel: 2, Bug: 0.5, Grass: 0.5, Flying: 0 },
  Ice: { Dragon: 2, Flying: 2, Grass: 2, Ground: 2, Fire: 0.5, Ice: 0.5, Steel: 0.5, Water: 0.5 },
  Normal: { Rock: 0.5, Steel: 0.5, Ghost: 0 },
  Poison: { Fairy: 2, Grass: 2, Ghost: 0.5, Ground: 0.5, Poison: 0.5, Rock: 0.5, Steel: 0 },
  Psychic: { Fighting: 2, Poison: 2, Psychic: 0.5, Steel: 0.5, Dark: 0 },
  Rock: { Bug: 2, Fire: 2, Flying: 2, Ice: 2, Fighting: 0.5, Ground: 0.5, Steel: 0.5 },
  Steel: { Fairy: 2, Ice: 2, Rock: 2, Electric: 0.5, Fire: 0.5, Steel: 0.5, Water: 0.5 },
  Water: { Fire: 2, Ground: 2, Rock: 2, Dragon: 0.5, Grass: 0.5, Water: 0.5 },
};

function counts(types) {
  const result = new Map();
  for (const type of types) result.set(type, (result.get(type) || 0) + 1);
  return Array.from(result, ([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type, "en"));
}

// Use base forms only. A double weakness still counts as one roster member.
export function analyzeRoster(byId, dex, roster) {
  const points = total(byId, roster);
  const rows = roster.map(id => byId.get(id));
  const members = rows.map(row => dex.pokemon[row.forms[0]].types);
  const weak = [], resist = [], immune = [];
  for (const [attack, damage] of Object.entries(chart)) {
    for (const types of members) {
      const factor = types.reduce((value, type) => value * (damage[type] ?? 1), 1);
      if (factor === 0) immune.push(attack);
      else if (factor < 1) resist.push(attack);
      else if (factor > 1) weak.push(attack);
    }
  }
  return {
    points: Number.isFinite(points) ? points : null,
    megaCount: rows.filter(row => row.megaForms.length).length,
    types: counts(members.flat()),
    weak: counts(weak),
    resist: counts(resist),
    immune: counts(immune),
  };
}
