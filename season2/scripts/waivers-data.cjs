// node season2/scripts/waivers-data.cjs [--check] [pokemon.html regulationm-d.shtml]
// The final two optional files are the current event lists at:
// https://news.pokemon-home.com/en/page/878.html → Eligible Pokémon
// https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-d.shtml
// season1/scripts/build-ohko.cjs produced the validated Champions form + stone
// snapshot from that same event. No roster, ownership or user data is imported.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const path = require('node:path');
const {species, stones} = require('../../season1/data/ohko-md.json');
const legacy = require('../../season1/data/pokemon-catalog.json');
const oldDetails = require('../../season1/data/pokemon-details.json').pokemon;
const out = path.join(__dirname, '../home/data/waivers.json');
const normalize = name => name.normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');

// Season 2 Point Values, pp. 1–2. Extracted by table column, including both
// Dondozo conditions. Keep prices here so rebuilding requires no PDF software.
const tiers = [
  [10, 'Diamond', 'Archaludon; Basculegion; Charizard; Eternal Floette; Garchomp; Heatran; Rillaboom; Salamence; Tyranitar'],
  [9, 'Diamond', 'Aerodactyl; Farigiraf; Froslass; Gengar; Gholdengo; Grimmsnarl; Incineroar; Indeedee; Kingambit; Maushold; Metagross; Pelipper; Raichu; Regidrago; Sableye; Sinistcha; Sneasler; Staraptor; Tatsugiri; Whimsicott'],
  [8, 'Diamond', 'Annihilape; Baxcalibur; Blastoise; Blaziken; Delphox; Dondozo (w/ Tatsugiri); Dragapult; Dragonite; Excadrill; Gardevoir; Golisopod; Kangaskhan; Latias; Latios; Lucario; Mawile; Milotic; Politoed; Regieleki; Swampert; Sylveon; Talonflame; Terrakion; Torkoal; Venusaur'],
  [7, 'Gold', 'Absol; Aegislash; Alolan Ninetales; Armarouge; Ceruledge; Clefable; Corviknight; Glimmora; Greninja; Gyarados; Hatterene; Hisuian Arcanine; Hydreigon; Kommo-o; Meowscarada; Meowstic; Pawmot; Primarina; Rotom-Wash; Scovillain; Volcarona'],
  [6, 'Gold', 'Alakazam; Arcanine; Camerupt; Feraligatr; Flamigo; Hisuian Typhlosion; Klefki; Krookodile; Lopunny; Mamoswine; Oranguru; Porygon-Z; Pyroar; Regigigas; Registeel; Rotom-Heat; Scizor; Starmie; Tauros-Aqua; Tinkaton; Tsareena; Vivillon; Weavile; Zangoose'],
  [5, 'Gold', 'Aggron; Araquanid; Chandelure; Cinderace; Cobalion; Conkeldurr; Crabominable; Dondozo (Solo); Empoleon; Espathra; Gliscor; Hawlucha; Hisuian Goodra; Hisuian Zoroark; Kleavor; Liepard; Mimikyu; Palafin; Regice; Regirock; Sceptile; Scrafty; Sharpedo; Tauros-Blaze; Toxapex'],
  [4, 'Silver', 'Altaria; Ampharos; Azumarill; Bellibolt; Chesnaught; Eelektross; Gallade; Golurk; Grafaiai; Heliolisk; Heracross; Hisuian Decidueye; Houndstone; Infernape; Inteleon; Lycanroc; Manectric; Meganium; Noivern; Rotom-Frost; Rotom-Mow; Skarmory; Slowbro; Snorlax; Squawkabilly; Steelix; Umbreon; Vileplume; Virizion'],
  [3, 'Silver', 'Alcremie; Alolan Persian; Ariados; Banette; Clawitzer; Ditto; Dragalge; Drampa; Espeon; Falinks; Flareon; Flygon; Galarian Slowbro; Galarian Slowking; Goodra; Hippowdon; Hisuian Samurott; Jolteon; Luxray; Malamar; Medicham; Mr. Rime; Mudsdale; Ninetales; Orthworm; Overqwil; Rampardos; Rotom-Fan; Runerigus; Scolipede; Simipour; Sirfetch’d; Spiritomb; Tauros-Combat; Toxicroak; Toxtricity; Typhlosion; Vanilluxe; Victreebel; Watchog; Zoroark'],
  [2, 'Bronze', 'Abomasnow; Alolan Raichu; Arbok; Arboliva; Aurorus; Barbaracle; Beedrill; Chimecho; Cofagrigus; Emolga; Florges; Garganacl; Glaceon; Gogoat; Houndoom; Hydrapple; Kecleon; Leafeon; Mabosstiff; Morpeko; Mr. Mime; Perrserker; Pidgeot; Pincurchin; Pinsir; Polteageist; Quaquaval; Reuniclus; Rhyperior; Salazzle; Serperior; Simisage; Simisear; Toucannon; Trevenant; Wyrdeer'],
  [1, 'Bronze', 'Appletun; Aromatisse; Audino; Avalugg; Bastiodon; Beartic; Castform; Cryogonal; Decidueye; Dedenne; Diggersby; Emboar; Farfetch’d; Flapple; Forretress; Furfrou; Galarian Stunfisk; Garbodor; Glalie; Gourgeist; Grapploct; Grumpig; Hisuian Avalugg; Machamp; Musharna; Pangoro; Passimian; Persian; Pikachu; Qwilfish; Roserade; Rotom; Samurott; Sandaconda; Seviper; Skeledirge; Slowking; Slurpuff; Stunfisk; Swalot; Tauros; Thievul; Torterra; Tyrantrum; Vaporeon; Wigglytuff'],
];

const prices = new Map();
for (const [points, tier, labels] of tiers) {
  for (const label of labels.split('; ')) {
    const name = label.replace(' (Solo)', '');
    assert(!prices.has(name), 'Duplicate price: ' + name);
    prices.set(name, {points, tier});
  }
}

// The league prices regions, Tauros breeds and Rotom appliances individually.
// All other eligible variants below share a draft slot with their primary form.
const shared = {
  Greninja: ['Greninja-Bond'],
  Meowstic: ['Meowstic-F'],
  Gourgeist: ['Gourgeist-Small', 'Gourgeist-Large', 'Gourgeist-Super'],
  Lycanroc: ['Lycanroc-Midnight', 'Lycanroc-Dusk'],
  Toxtricity: ['Toxtricity-Low-Key'],
  Indeedee: ['Indeedee-F'],
  Basculegion: ['Basculegion-F'],
  Squawkabilly: ['Squawkabilly-Yellow'],
  Tatsugiri: ['Tatsugiri-Droopy', 'Tatsugiri-Stretchy'],
};
const extraNames = {
  Greninja: ['Battle Bond Greninja', 'Greninja Battle Bond'],
  Meowstic: ['Meowstic Male', 'Meowstic Female'],
  Gourgeist: ['Gourgeist Medium', 'Gourgeist Jumbo'],
  Lycanroc: ['Lycanroc Midday'],
  Toxtricity: ['Toxtricity Amped'],
  Indeedee: ['Indeedee Male', 'Indeedee Female'],
  Basculegion: ['Basculegion Male', 'Basculegion Female'],
  Squawkabilly: ['Squawkabilly Green'],
  Tatsugiri: ['Tatsugiri Curly', 'Mega Tatsugiri'],
};
function leagueName(form) {
  return form.replace(/^(.+)-Alola$/, 'Alolan $1')
    .replace(/^(.+)-Hisui$/, 'Hisuian $1').replace(/^(.+)-Galar$/, 'Galarian $1')
    .replace('Tauros-Paldea-', 'Tauros-').replace('Floette-Eternal', 'Eternal Floette')
    .replace(/-(Shield|Fancy|Four)$/, '');
}

const previous = new Map(legacy.map(row => [normalize(leagueName(row.name)), row]));
// Distinguish genuine additions from names that only gained a form suffix.
const oldFormNames = {
  Maushold: 'Maushold-Four', Aegislash: 'Aegislash-Shield',
  Vivillon: 'Vivillon-Fancy', 'Meowstic-M': 'Meowstic',
};
const previousForms = new Set(Object.values(oldDetails).flatMap(row =>
  row.formes.map(({name}) => normalize(oldFormNames[name] || name))));
const entries = Object.entries(species);
const eligible = entries.filter(([, entry]) => !entry.base).map(([name]) => name);
const variants = new Set(Object.values(shared).flat());
const megaForms = entries.filter(([, entry]) => entry.stone).map(([name]) => name);
const battleForms = entries.filter(([, entry]) => entry.base && !entry.stone).map(([name]) => name);
assert.equal(eligible.length, 288);
assert.equal(new Set(eligible.map(name => species[name].num)).size, 254);
assert.deepEqual(new Set(megaForms), new Set(Object.values(stones).flatMap(Object.values)));

const pool = [];
const added = [];
const addedForms = [];
const addedMegaForms = [];
for (const primary of eligible) {
  if (variants.has(primary)) continue;
  const id = normalize(primary);
  const name = leagueName(primary);
  const dex = species[primary].num;
  const prior = previous.get(normalize(name));
  if (prior) {
    assert.equal(prior.dex, dex, name);
    previous.delete(normalize(name));
  } else added.push(id);

  const sourceForms = [primary, ...(shared[primary] || [])];
  const forms = [...sourceForms, ...battleForms.filter(form => sourceForms.includes(species[form].base))];
  const megas = megaForms.filter(form => sourceForms.includes(species[form].base));
  for (const form of [...forms, ...megas]) assert.equal(species[form].num, dex, form);
  for (const form of forms) {
    if (!previousForms.has(normalize(form)) && (prior || form !== primary)) addedForms.push(normalize(form));
  }
  for (const form of megas) {
    if (!previousForms.has(normalize(form))) addedMegaForms.push(normalize(form));
  }

  const aliases = new Set([prior?.name || name, ...(prior?.aliases || []), ...(extraNames[primary] || []), ...forms]);
  if (primary.startsWith('Rotom-')) aliases.add(primary.slice(6) + ' Rotom');
  if (primary.startsWith('Tauros-Paldea-')) aliases.add('Paldean Tauros ' + primary.slice(14) + ' Breed');
  aliases.delete(name);
  const value = prices.get(name);
  prices.delete(name);
  const row = {
    id, name, dex,
    points: value?.points ?? (prior ? Number(prior.points) : null),
    tier: value?.tier ?? prior?.tier ?? null,
    aliases: [...aliases], forms: forms.map(normalize), megaForms: megas.map(normalize),
  };
  if (id === 'dondozo') {
    row.conditional = {with: 'tatsugiri', ...prices.get('Dondozo (w/ Tatsugiri)')};
    prices.delete('Dondozo (w/ Tatsugiri)');
  }
  pool.push(row);
}
pool.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'en'));
const unvalued = pool.filter(row => row.points === null || row.tier === null).map(row => row.id);
const covered = pool.flatMap(row => [...row.forms, ...row.megaForms]);
assert.deepEqual([...prices.keys()], [], 'Unmatched Season 2 price');
assert.deepEqual([...previous.keys()], [], 'Missing returning draft slot');
assert.equal(new Set(covered).size, covered.length, 'A form belongs to multiple slots');
assert.deepEqual(covered.sort(), Object.keys(species).map(normalize).sort());
assert.deepEqual(pool.find(row => row.id === 'dondozo').conditional,
  {with: 'tatsugiri', points: 8, tier: 'Diamond'});
assert.equal(pool.length, 275);

// Optional cross-check against the original pages without runtime web access.
const files = process.argv.slice(2).filter(arg => arg !== '--check');
if (files.length) {
  assert.equal(files.length, 2, 'Supply both event pages');
  const official = JSON.parse(fs.readFileSync(files[0], 'utf8').match(/const pokemons = (\[.*?\]);/s)[1]);
  assert.equal(official.length, eligible.length);
  for (const [i, [key, , label]] of official.entries()) {
    const form = eligible[i];
    assert.equal(Number(key.split('-')[0]), species[form].num, label);
    assert(normalize(form).startsWith(normalize(label.split(' (')[0])), label);
  }
  // Serebii lists the *additions*, including duplicated numbers for variants.
  const changes = fs.readFileSync(files[1], 'utf8').split('Newly Useable')[1];
  const numbers = [...changes.matchAll(/#(\d{4})\b/g)].map(([, n]) => Number(n));
  const ids = new Set([...added, ...addedMegaForms, 'greninjabond', 'tatsugiridroopy', 'tatsugiristretchy']);
  const expected = entries.filter(([name]) => ids.has(normalize(name))).map(([, entry]) => entry.num);
  assert.deepEqual(numbers.sort(), expected.sort());
}

const data = {regulation: 'M-D', added, addedForms, addedMegaForms, unvalued, pool};
if (process.argv.includes('--check')) {
  assert.deepEqual(JSON.parse(fs.readFileSync(out, 'utf8')), data);
  const {pokemon} = require('../home/data/waiver-details.json');
  assert.deepEqual(Object.keys(pokemon).sort(), covered);
  for (const row of pool) {
    for (const id of [...row.forms, ...row.megaForms]) {
      const detail = pokemon[id];
      assert.equal(detail.num, row.dex, id);
      assert.equal(Boolean(detail.stone), row.megaForms.includes(id), id);
      if (detail.base) assert(row.forms.includes(detail.base), id);
    }
  }
} else {
  fs.writeFileSync(out, JSON.stringify(data) + '\n');
}
console.log(pool.length, 'draft slots,', added.length, 'new species,', addedForms.length,
  'new linked forms,', addedMegaForms.length, 'new Mega variants. Unpriced:', unvalued);
