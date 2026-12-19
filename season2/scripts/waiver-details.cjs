// Generate the static M-D lookup with Node 24:
// node season2/scripts/waiver-details.cjs <pokemon-showdown>/data
// Use the same Pokémon Showdown revision as season1/scripts/build-ohko.cjs
// (24c80eefdadc02bbcac1d3a3e69c9f89dad244f7). Its MIT license and the
// damage calculator's license are distributed in /js/vendor/ohko.LICENSE.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { species, moves: legalMoves } = require('../../season1/data/ohko-md.json');
const season1 = path.resolve(__dirname, '../../season1');
assert(process.argv[2], 'Pass the path to the matching Pokémon Showdown data directory.');
const data = path.resolve(process.argv[2]);
const { MovesText } = require(path.join(data, 'text/moves.ts'));
const { AbilitiesText } = require(path.join(data, 'text/abilities.ts'));
const { Moves } = require(path.join(data, 'moves.ts'));
const champions = require(path.join(data, 'mods/champions/moves.ts')).Moves;
const calculator = fs.readFileSync(path.join(season1, 'js/vendor/ohko.js'), 'utf8');
const gen = vm.runInNewContext(calculator + '\nChampionsCalc').Generations.get(0);
const id = name => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

function description(text) {
  const value = text.champions?.shortDesc || text.shortDesc;
  assert(value && !value.startsWith('#'), text.name);
  return value.replaceAll('Pokemon', 'Pokémon');
}

// Each official eligible entry has a portrait on the bundled M-D sheet. Reuse
// an individual sprite when its form matches, otherwise use the sheet's icon.
function sprite(name, num) {
  const form = {
    'Greninja-Bond': '', 'Aegislash-Shield': '', 'Kommo-o': '', 'Maushold-Four': '',
    'Indeedee-F': 'Female',
  }[name] ?? name.split('-').slice(1).join(' ');
  const code = String(num).padStart(4, '0') + (form ? '-' + form : '');
  const file = '/images/sprites/champions/Menu CP ' + code + '.png';
  return fs.existsSync(path.join(season1, file)) ? file : null;
}

const pokemon = {};
const abilities = {};
const moves = {};
for (const [name, entry] of Object.entries(species)) {
  const key = id(name);
  const { num, icon, base, stone } = entry;
  const { types, baseStats: s } = gen.species.get(key);
  const stats = { hp: s.hp, attack: s.atk, defense: s.def, sp_atk: s.spa, sp_def: s.spd, speed: s.spe };
  const bst = Object.values(stats).reduce((sum, n) => sum + n, 0);
  assert(!pokemon[key] && bst > 0 && types.length && entry.moves.length && entry.abilities.length, name);
  assert(icon.length === 2 && icon.every(p => p >= 0 && p <= 100), name);
  pokemon[key] = {
    name, num, icon, sprite: sprite(base || name, num), types, stats, bst,
    abilities: entry.abilities, moves: entry.moves, formes: [], base: base && id(base), stone,
  };
  for (const ability of entry.abilities) abilities[ability] = description(AbilitiesText[id(ability)]);
  for (const move of entry.moves) assert(legalMoves[move], name + ' / ' + move);
}

// Only Mega Evolutions and in-battle changes attach here. Grouping eligible
// base forms into a single draft slot is the separate league pool's job.
for (const [key, entry] of Object.entries(pokemon)) {
  if (entry.base) pokemon[entry.base].formes.push(key);
}

for (const [name, legal] of Object.entries(legalMoves)) {
  const key = id(name);
  const move = { ...Moves[key], ...champions[key] };
  assert.equal(move.basePower, legal.power, name);
  assert.equal(move.type, legal.type, name);
  assert.equal(move.category, legal.category, name);
  assert(move.pp && move.accuracy && Number.isInteger(move.priority), name);
  const target = move.target[0].toUpperCase() + move.target.slice(1).replace(/[A-Z]/g, c => ' ' + c.toLowerCase());
  moves[name] = {
    ...legal, accuracy: move.accuracy === true ? null : move.accuracy, pp: move.pp,
    priority: move.priority, target, description: description(MovesText[key]),
  };
}

const entries = Object.values(pokemon);
assert.equal(entries.filter(x => !x.base).length, 288);
assert.equal(entries.filter(x => x.stone).length, 88);
assert.equal(entries.filter(x => x.base && !x.stone).length, 7);
const directory = path.join(__dirname, '../home/data');
fs.mkdirSync(directory, { recursive: true });
fs.writeFileSync(path.join(directory, 'waiver-details.json'), JSON.stringify({ pokemon, moves, abilities }) + '\n');
console.log(entries.length, 'forms,', Object.keys(moves).length, 'moves,', Object.keys(abilities).length, 'abilities');
