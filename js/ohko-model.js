const calc = window.ChampionsCalc;
export const gen = calc.Generations.get(0); // Champions uses its own mechanics and SP formula.
const response = await fetch(new URL('../data/ohko-md.json', import.meta.url));
if (!response.ok) throw new Error('Could not load Regulation M-D.');
export const { species, moves, items, stones } = await response.json();
export const stats = {hp:'HP', atk:'Atk', def:'Def', spa:'SpA', spd:'SpD', spe:'Spe'};
export const natures = [...gen.natures];
export const names = Object.keys(species).sort((a,b) => a.localeCompare(b, 'en'));
export const id = calc.toID;
export const info = name => gen.species.get(id(name));
export const moveInfo = name => gen.moves.get(id(name));
export const sum = values => Object.values(values).reduce((a,b) => a + b, 0);
export const display = name => name.replace(/^(.+)-Mega(?:-([XYZ]))?$/, (_,base,suffix) =>
  'Mega ' + base + (suffix ? ' ' + suffix : ''));
export const activeByDefault = ['Intimidate', 'Slow Start'];
export const weather = {'Sand Stream':'Sand', 'Snow Warning':'Snow', Drought:'Sun', Drizzle:'Rain'};
export const terrain = {'Electric Surge':'Electric', 'Psychic Surge':'Psychic', 'Grassy Surge':'Grassy', 'Misty Surge':'Misty'};
export const adjustable = {
  'Rage Fist': ['Hits taken', 0, 6], 'Last Respects': ['Fainted allies', 0, 5],
  'Spit Up': ['Stockpiles', 1, 3],
  'Counter': ['Physical HP lost', 0], 'Mirror Coat': ['Special HP lost', 0],
  'Metal Burst': ['HP lost', 0], 'Comeuppance': ['HP lost', 0],
};

export function heldItems(name) {
  if (species[name].stone) return [species[name].stone];
  return ['', ...items.filter(item => !stones[item] || stones[item][name])];
}

function starterMoves(name) {
  const mon = info(name);
  const preferred = mon.baseStats.atk > mon.baseStats.spa ? 'Physical' : 'Special';
  function score(move) {
    const m = moves[move];
    return Math.min(110, m.power) + (m.category === preferred ? 30 : 0) + (mon.types.includes(m.type) ? 40 : 0);
  }
  const ranked = species[name].moves.filter(move => moves[move].power)
    .sort((a,b) => score(b) - score(a));
  const coverage = new Map();
  for (const move of ranked) {
    const type = moves[move].type;
    if (!coverage.has(type)) coverage.set(type, move);
  }
  return [...new Set([...coverage.values(), ...ranked, ...species[name].moves])].slice(0,4);
}

export function side(name, set = {}) {
  const entry = species[name];
  const ability = set.ability || entry.abilities[0];
  const chosen = set.moves || starterMoves(name);
  return {
    name, ability, abilityOn:activeByDefault.includes(ability), gender:entry.gender || set.gender || 'M',
    nature:set.nature || 'Hardy', item:entry.stone || set.item || '', evs:{...set.evs},
    moves:Array.from({length:4}, (_,i) => chosen[i] || ''),
    options:Array.from({length:4}, () => ({})), boosts:{}, hp:null, status:'', toxicCounter:1,
    alliesFainted:0, conditions:{}, preset:set.label || '',
  };
}

export function initialSides() {
  return [
    side('Garchomp', {ability:'Rough Skin', item:'Life Orb', nature:'Jolly', evs:{hp:2, atk:32, spe:32},
      moves:['Earthquake','Dragon Claw','Rock Slide','Protect']}),
    side('Incineroar', {ability:'Intimidate', item:'Sitrus Berry',
      nature:'Careful', evs:{hp:32, def:12, spd:22}, moves:['Flare Blitz','Knock Off','Fake Out','Parting Shot']}),
  ];
}

export function pokemon(s) {
  return new calc.Pokemon(gen, s.name, {
    ability:s.ability, abilityOn:s.abilityOn, alliesFainted:s.alliesFainted, item:s.item, gender:s.gender,
    nature:s.nature, evs:s.evs, boosts:s.boosts, curHP:s.hp || undefined, status:s.status,
    toxicCounter:s.status === 'tox' ? s.toxicCounter : 0, moves:s.moves.filter(Boolean),
  });
}

export function battleMove(s, index, contributor) {
  const name = s.moves[index];
  const opts = s.options[index];
  const options = {ability:s.ability, item:s.item, isCrit:opts.crit, hits:opts.hits,
    timesUsed:opts.turns || 1, timesUsedWithMetronome:opts.metronome || 1};
  if (name === 'Rage Fist' || name === 'Last Respects') options.overrides = {basePower:50 * (1 + (opts.count || 0))};
  if (name === 'Spit Up') options.overrides = {basePower:100 * (opts.count || 1)};
  if (name === 'Beat Up') {
    const member = contributor || species[s.name].base || s.name;
    options.overrides = {basePower:5 + Math.floor(info(member).baseStats.atk / 10)};
  }
  return new calc.Move(gen, name, options);
}

function sideField(s, doubles) {
  const conditions = {...s.conditions};
  if (!doubles) {
    conditions.isHelpingHand = false;
    conditions.isFriendGuard = false;
  }
  conditions.isFireBoost = s.ability === 'Flash Fire' && s.abilityOn;
  return conditions;
}

export function calculate(sides, field, index, slot) {
  const user = sides[index], target = sides[1-index], name = user.moves[slot];
  if (!name) return null;
  const doubles = field.gameType === 'Doubles';
  const context = new calc.Field({...field, attackerSide:sideField(user,doubles), defenderSide:sideField(target,doubles)});
  const attacker = pokemon(user), defender = pokemon(target);
  const move = battleMove(user, slot);
  const result = calc.calculate(gen, attacker, defender, move, context);
  const opts = user.options[slot];
  const count = opts.count || 0;
  if (name === 'Beat Up' && opts.party?.length && result.range()[1]) {
    const hits = window.PrepKO.hitRolls(result.damage);
    const laterTarget = defender.clone();
    if (result.rawDesc.defenderItem?.endsWith(' Berry')) laterTarget.item = '';
    laterTarget.originalCurHP = Math.max(1, defender.curHP() - hits[0][0]);
    for (const teammate of opts.party.slice(0,doubles ? 3 : 2)) {
      const hit = calc.calculate(gen, attacker, laterTarget, battleMove(user,slot,teammate), context);
      hits.push(...window.PrepKO.hitRolls(hit.damage));
    }
    result.damage = hits;
    result.move.hits = result.rawDesc.hits = hits.length;
  }
  const hp = defender.curHP();
  const meta = moves[name];
  let note = '';
  // The upstream engine reports zero for some moves whose damage is independent of stats.
  // Probe with a nonzero BP to retain the engine's Protect, typing and ability checks.
  const counter = adjustable[name]?.length === 2;
  if (meta.ohko || name === 'Super Fang' || name === 'Endeavor' || counter) {
    const probe = new calc.Move(gen, name, {overrides:{basePower:1}});
    const connects = calc.calculate(gen, attacker, defender, probe, context).range()[1] > 0;
    if (connects && meta.ohko) {
      const blocked = result.defender.hasAbility('Sturdy') || (name === 'Sheer Cold' && defender.hasType('Ice'));
      result.damage = blocked ? 0 : hp;
      if (!blocked) note = 'OHKO on hit';
    } else if (connects && counter) {
      result.damage = Math.floor(count * (['Counter','Mirror Coat'].includes(name) ? 2 : 1.5));
      note = count ? 'Return damage' : 'Set the HP lost on this move';
    } else if (connects) {
      result.damage = name === 'Super Fang' ? Math.max(1, Math.floor(hp/2)) : Math.max(0,hp-attacker.curHP());
      if (result.damage) note = 'Based on current HP';
    }
  }
  if (meta.category === 'Status') note = 'Status move';
  const [min,max] = result.range();
  const percent = value => Math.floor(1000 * value / defender.maxHP()) / 10;
  const range = min === max ? percent(min) + '%' : `${percent(min)}–${percent(max)}%`;
  const points = min === max ? `${min} HP` : `${min}–${max} HP`;
  const label = meta.category === 'Status' ? 'Status' : range;
  if (!max && !note) note = result.rawDesc.isProtected ? 'Protected' : 'No damage';
  return {result, name, label, points, note, min, max};
}

export function damageLabel(hit, notation) {
  if (notation === '%' || hit.result.move.category === 'Status') return hit.label;
  const pixels = value => Math.floor(value * 48 / hit.result.defender.maxHP());
  return pixels(hit.min) + '–' + pixels(hit.max) + '/48';
}

function koText(result) {
  const {attacker, defender, move, field, damage} = result;
  const sitrus = defender.hasItem('Sitrus Berry') && !attacker.hasAbility('Unnerve');
  const sash = defender.hasItem('Focus Sash');
  const sturdy = defender.hasAbility('Sturdy');
  if ((!sitrus && !sash && !sturdy) || move.timesUsed > 1) {
    return result.kochance(false).text || 'Damage on hit';
  }
  const hazards = calc.getHazards(gen,defender,field.defenderSide);
  const hp = defender.curHP() - hazards.damage;
  if (hp <= 0) return 'KO on entry';
  const residual = calc.getEndOfTurn(gen,attacker,defender,move,field);
  const toxic = defender.status === 'tox' && !defender.hasAbility('Magic Guard','Poison Heal');
  const ko = window.PrepKO.evaluate({
    damage, hp, maxHP:defender.maxHP(), sitrus, ripen:defender.hasAbility('Ripen'), sash, sturdy,
    endOfTurn:residual.damage, toxic:toxic ? defender.toxicCounter : 0,
    maxTurns:move.name === 'Final Gambit' ? 1 : 4,
  });
  const effects = [...hazards.texts, ...residual.texts];
  if (sitrus && ko.turns !== 1) effects.push('Sitrus Berry');
  if ((sash || sturdy) && hp === defender.maxHP() && window.PrepKO.hitRolls(damage)[0].at(-1) >= hp) {
    effects.push(sash ? 'Focus Sash' : 'Sturdy');
  }
  return ko.label + (effects.length ? ' after ' + effects.join(', ') : '');
}

export function details(hit, notation = '%') {
  const {result} = hit;
  let verdict = hit.note || koText(result);
  if (hit.note === 'OHKO on hit' && result.defender.hasItem('Focus Sash') &&
      result.defender.curHP() === result.defender.maxHP() && !calc.getHazards(gen,result.defender,result.field.defenderSide).damage) {
    verdict = 'Survives with Focus Sash';
  }
  const text = result.fullDesc(notation, false).split(' -- ')[0];
  const effects = [result.recoil().text, result.recovery().text].filter(Boolean).join(' · ');
  const rolls = window.PrepKO.hitRolls(result.damage);
  return {verdict, effects, rolls, text:`${text} — ${verdict}${effects ? ' · ' + effects : ''}`};
}

const speciesById = new Map(names.flatMap(n => [[id(n),n], [id(display(n)),n]]));
for (const [alias, name] of Object.entries({
  aegislash:'Aegislash-Shield', greninjabattlebond:'Greninja-Bond', vivillon:'Vivillon-Fancy',
  maushold:'Maushold-Four', floette:'Floette-Eternal', tatsugiricurly:'Tatsugiri', tatsugirimega:'Tatsugiri-Curly-Mega',
  megatatsugiri:'Tatsugiri-Curly-Mega', meowsticm:'Meowstic', indeedeem:'Indeedee',
})) speciesById.set(alias, name);

function match(options, value, label) {
  const found = options.find(option => id(option) === id(value));
  if (!found) throw new Error(`${value} is not a legal ${label} in Regulation M-D.`);
  return found;
}

// Revalidate imports and browser-saved sets against the same whitelist as the editors.
export function parseSet(text) {
  const lines = text.trim().split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const [first, held] = (lines.shift() || '').split(/\s+@\s+/);
  const gender = first.match(/\(([MF])\)$/)?.[1];
  const title = first.replace(/\s*\([MF]\)$/, '');
  let name = speciesById.get(id(title.match(/\(([^()]+)\)$/)?.[1] || title));
  if (!name) throw new Error(`${title || 'This Pokémon'} is outside Regulation M-D.`);
  const set = {moves:[], evs:{}, gender};
  for (const line of lines) {
    if (/^Ability:/i.test(line)) set.ability = line.split(':')[1].trim();
    else if (/^Level:/i.test(line)) {
      if (!/^Level:\s*50$/i.test(line)) throw new Error('Champions uses level 50.');
    } else if (/^(EVs|SPs|Stat Points):/i.test(line)) {
      for (const part of line.slice(line.indexOf(':')+1).split('/')) {
        const pair = part.trim().match(/^(\d+)\s+(HP|Atk|Def|SpA|SpD|Spe)$/i);
        if (!pair || +pair[1] > 32) throw new Error('Use 0–32 stat points per stat.');
        const key = id(pair[2]);
        if (key in set.evs) throw new Error('Duplicate stat allocation.');
        set.evs[key] = +pair[1];
      }
      if (sum(set.evs) > 66) throw new Error('Use at most 66 stat points.');
    } else if (/ Nature$/i.test(line)) set.nature = match(natures.map(n=>n.name), line.slice(0,-7), 'nature');
    else if (/^[-~]\s*/.test(line)) set.moves.push(line.slice(1).trim());
    else if (!/^Shiny:\s*(Yes|No)$/i.test(line)) throw new Error(`Unsupported Champions setting “${line}”.`);
  }
  if (name === 'Greninja' && id(set.ability) === 'battlebond') name = 'Greninja-Bond';
  const entry = species[name];
  if (entry.gender && gender && gender !== entry.gender) throw new Error(`Invalid gender for ${name}.`);
  if (held) set.item = match(heldItems(name), held, `item for ${name}`);
  if (set.ability) set.ability = match(entry.abilities, set.ability, `ability for ${name}`);
  if (!set.moves.length || set.moves.length > 4) throw new Error('Include one to four moves per set.');
  set.moves = set.moves.map(move => match(entry.moves, move, `move for ${name}`));
  if (new Set(set.moves).size !== set.moves.length) throw new Error('Each move must be unique.');
  return side(name, set);
}

export function exportSet(s) {
  const points = Object.entries(stats).filter(([key]) => s.evs[key]).map(([key,label]) => `${s.evs[key]} ${label}`);
  const gender = species[s.name].gender ? '' : ` (${s.gender})`;
  return [s.name + gender + (s.item ? ' @ ' + s.item : ''), 'Ability: ' + s.ability, 'Level: 50',
    points.length ? 'EVs: ' + points.join(' / ') : '', s.nature + ' Nature',
    ...s.moves.filter(Boolean).map(move => '- ' + move)].filter(Boolean).join('\n');
}
