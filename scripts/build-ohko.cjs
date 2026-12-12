// Run with Node 24, esbuild 0.25.10 and ts-chacha20 1.2.0 on NODE_PATH.
// node scripts/build-ohko.cjs <pokemon-showdown> <damage-calc> <pokemon.html> <item.html> <sprite_poke_4.css> <sprite_poke_4.png>
// The two input pages are linked from https://news.pokemon-home.com/en/page/878.html
// https://web-view.app.pokemonchampions.jp/battle/pages/events/rs179440087330payxlf/en/
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const esbuild = require('esbuild');
const [showdown, calculator, pokemonPage, itemPage, iconCss, iconPng] = process.argv.slice(2).map(p => path.resolve(p));
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(file, 'utf8');
for (const [repo, commit] of [
  [showdown, '24c80eefdadc02bbcac1d3a3e69c9f89dad244f7'],
  [calculator, '230fa2d72c63cfc83525f9385b1758d6533bf87d'],
]) {
  assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim(), commit);
}
execFileSync(process.execPath, ['-e', "require('./tools/build-utils').transpile(false)"], { cwd: showdown });
const { Dex } = require(path.join(showdown, 'dist/sim/dex'));
const { TeamValidator } = require(path.join(showdown, 'dist/sim/team-validator'));
const validator = new TeamValidator('gen9championsvgc2026regmd');
const dex = validator.dex;
assert.equal(validator.ruleTable.evLimit, 66);

const vendor = path.join(root, 'js/vendor/ohko');
// Reuse the engine's own residual effects when the league's hit-by-hit KO
// calculator needs to handle a berry, Sturdy or a Focus Sash.
async function build() {
  await esbuild.build({
    stdin: {
      resolveDir: path.join(calculator, 'calc/src'),
      contents: "export * from './index'; export { getEndOfTurn, getHazards } from './desc';",
    },
    plugins:[{
      name:'residual-effects',
      setup(build) {
        build.onLoad({filter:/\/desc\.ts$/}, args => ({
          loader:'ts', resolveDir:path.dirname(args.path),
          contents:read(args.path) + '\nexport { getHazards, getEndOfTurn };',
        }));
      },
    }],
    outfile: vendor + '.js',
    define: { 'exports.calculate': 'undefined' }, // Disable the upstream unbundled script-tag shim.
    globalName: 'ChampionsCalc', format: 'iife', bundle: true, minify: true,
    banner: { js: '/*! smogon/damage-calc 230fa2d | MIT | see ohko.LICENSE */' },
  });
  fs.writeFileSync(vendor + '.LICENSE', [calculator, showdown].map(dir => read(path.join(dir, 'LICENSE'))).join('\n'));
  const calc = require('node:vm').runInNewContext(read(vendor + '.js') + '\nChampionsCalc');
  const gen = calc.Generations.get(0);
  const source = read(path.join(calculator, 'src/js/data/sets/champions.js'));
  const presets = JSON.parse(source.slice(source.indexOf('{'), source.lastIndexOf('}') + 1));
  const sort = (a,b) => a.localeCompare(b, 'en');
  const official = JSON.parse(read(pokemonPage).match(/const pokemons = (\[.*?\]);/s)[1]);
  const items = [...read(itemPage).matchAll(/<p>・([^<]+)/g)].map(([, name]) => {
    const item = dex.items.get(name);
    assert(item.exists && !item.isNonstandard && gen.items.get(item.id), name);
    return item.name;
  }).sort(sort);
  assert.equal(new Set(items).size, 178);
  const stones = Object.fromEntries(items.filter(name => dex.items.get(name).megaStone)
    .map(name => [name, dex.items.get(name).megaStone]));
  const species = {};
  const moves = {};
  // Use the event's own portrait atlas and coordinates, including alternate forms.
  const icons = new Map();
  for (const [, num, form, x, y] of read(iconCss).matchAll(/Icon_02_(\d+)_(\d+)_0 \{\s+background-size: 1725.000% 1725.000%;\s+background-position: ([\d.]+)% ([\d.]+)%/g)) {
    icons.set(num + '-' + form.padStart(3, '0'), [+x, +y]);
  }
  fs.copyFileSync(iconPng, path.join(root, 'images/sprites/ohko-md.png'));
  const statKeys = { hp:'hp', at:'atk', df:'def', sa:'spa', sd:'spd', sp:'spe' };

  function add(mon, base, stone, icon) {
    const name = mon.name === 'Aegislash' ? 'Aegislash-Shield' : mon.name;
    const entry = gen.species.get(Dex.toID(name));
    assert(entry && !mon.isNonstandard && !mon.tags.includes('Mythical') && !mon.tags.includes('Restricted Legendary'), name);
    assert(Object.keys(mon.baseStats).every(stat => mon.baseStats[stat] === entry.baseStats[stat]), name);
    const abilities = Object.entries(mon.abilities).filter(([slot]) => slot !== 'S' && !(slot === 'H' && mon.unreleasedHidden))
      .map(([,ability]) => ability);
    const learnset = dex.species.getLearnsetData(base.id).learnset ||
      dex.species.getLearnsetData(Dex.toID(base.baseSpecies)).learnset;
    const legal = Object.entries(learnset).filter(([, sources]) => sources.includes('9M')).map(([id]) => {
      const move = dex.moves.get(id);
      const engineMove = gen.moves.get(id);
      assert(move.exists && !move.isNonstandard && engineMove && engineMove.basePower === move.basePower, id);
      moves[move.name] = { type: move.type, category: move.category, power: move.basePower, ohko: move.ohko || undefined };
      return move.name;
    }).sort(sort);
    assert(legal.length && abilities.length, name);
    if (base === mon) {
      // Test each choice independently so a missing form, source or ability fails the build.
      function verify(ability, move) {
        const errors = validator.validateSet({species: mon.name, ability, moves:[move], nature:'Hardy', evs:{hp:1}});
        assert(!errors, [mon.name, ability, move, errors].join(' '));
      }
      for (const move of legal) verify(abilities[0], move);
      for (const ability of abilities) verify(ability, legal[0]);
    }
    const sets = [];
    for (const [label, set] of Object.entries(presets[name] || {})) {
      const evs = Object.fromEntries(Object.entries(set.sps || {}).map(([key,value]) => [statKeys[key], value]));
      if (!abilities.includes(set.ability) || !gen.natures.get(Dex.toID(set.nature)) ||
          (set.item && !items.includes(set.item)) || (stone && set.item !== stone) ||
          (stones[set.item] && !stones[set.item][base.name]) ||
          !set.moves?.length || set.moves.length > 4 || new Set(set.moves).size !== set.moves.length ||
          !set.moves.every(move => legal.includes(move)) || Object.keys(evs).includes('undefined') ||
          Object.values(evs).some(sp => !Number.isInteger(sp) || sp < 0 || sp > 32) ||
          Object.values(evs).reduce((a,b) => a+b, 0) > 66) continue;
      sets.push({label: label.replace(/ 2026 Reg M-\w| Reg M-\w/g, ''), ability:set.ability,
        item:set.item || '', nature:set.nature, evs, moves:set.moves});
    }
    const baseName = base.name === 'Aegislash' ? 'Aegislash-Shield' : base.name;
    species[name] = { num:mon.num, abilities, moves:legal, gender:mon.gender || undefined, stone, base:base === mon ? undefined : baseName,
      icon:icon || species[baseName].icon, sets };
  }

  for (const [key, , label] of official) {
    const [num, form] = key.split('-').map(Number);
    const species = dex.species.get(label.split(' (')[0]);
    const mon = dex.species.get(species.formeOrder?.[form] || species.name);
    assert.equal(mon.num, num, label);
    assert(!mon.battleOnly);
    assert(icons.has(key), key);
    add(mon, mon, undefined, icons.get(key));
  }
  assert.equal(Object.keys(species).length, 288);
  for (const [stone, pairs] of Object.entries(stones)) {
    for (const [base, mega] of Object.entries(pairs)) {
      assert(species[base], base);
      if (!species[mega]) add(dex.species.get(mega), dex.species.get(base), stone);
    }
  }
  for (const mon of dex.species.all()) {
    if (mon.isNonstandard || mon.isMega || !mon.battleOnly) continue;
    const base = dex.species.get(mon.battleOnly);
    if (species[base.name] || (base.name === 'Aegislash' && species['Aegislash-Shield'])) add(mon, base);
  }
  const output = {species, moves, items, stones};
  fs.writeFileSync(path.join(root, 'data/ohko-md.json'), JSON.stringify(output) + '\n');
  console.log(Object.keys(species).length, 'forms,', items.length, 'items,', Object.keys(moves).length,
    'moves,', Object.values(species).flatMap(mon => mon.sets).length, 'validated presets');
}

build().catch(error => { console.error(error); process.exitCode = 1; });
