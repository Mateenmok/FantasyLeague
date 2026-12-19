import { element, portrait, typeIcons } from './waiver-ui.js';

const stats = [
  ['hp', 'HP'], ['attack', 'Attack'], ['defense', 'Defense'],
  ['sp_atk', 'Sp. Atk'], ['sp_def', 'Sp. Def'], ['speed', 'Speed'],
];

// Showdown omits the default form's name. Make each choice unambiguous.
const variants = {
  basculegion: 'Male', basculegionf: 'Female', indeedee: 'Male', indeedeef: 'Female',
  meowstic: 'Male', meowsticf: 'Female', tatsugiri: 'Curly', greninja: 'Standard',
  greninjabond: 'Battle Bond', lycanroc: 'Midday', squawkabilly: 'Green Plumage',
  toxtricity: 'Amped', gourgeist: 'Average', mimikyu: 'Disguised',
  palafin: 'Zero', morpeko: 'Full Belly', castform: 'Normal',
};

function formLabel(id, p) {
  if (p.stone) {
    const variant = p.name.replace(/-Mega/, '').split('-').slice(1).join(' ');
    return 'Mega Evolution' + (variant ? ' · ' + ({ M: 'Male', F: 'Female' }[variant] || variant) : '');
  }
  const label = variants[id] || p.name.split('-').slice(1).join(' ') || 'Base form';
  return label + (p.base ? ' · Battle only' : '');
}

function statLine([key, label], p) {
  const line = element('div');
  const value = p.stats[key];
  line.style.setProperty('--fill', (value / 255 * 100) + '%');
  line.append(element('dt', '', label), element('dd', '', value));
  return line;
}

function moveEntry(name, move) {
  const entry = element('li');
  const heading = element('div', 'wd-move-name');
  heading.append(element('h4', '', name), typeIcons([move.type]), element('span', '', move.category));
  const values = element('dl');
  for (const [label, value] of [
    ['Power', move.ohko ? 'OHKO' : move.power || '—'],
    ['Accuracy', move.accuracy == null ? '—' : move.accuracy + '%'],
    ['PP', move.pp], ['Priority', (move.priority > 0 ? '+' : '') + move.priority],
  ]) {
    values.append(element('dt', '', label), element('dd', '', value));
  }
  entry.append(heading, values, element('p', '', move.description));
  return entry;
}

function normalize(text) {
  return text.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
}

// Keep the controls mounted when comparing forms. Only replace the move list.
function moveBrowser(dialog, dex) {
  const search = dialog.querySelector('input');
  const type = dialog.querySelector('[aria-label="Move type"]');
  const category = dialog.querySelector('[aria-label="Move category"]');
  const list = dialog.querySelector('.wd-list');
  const count = dialog.querySelector('.wd-count');
  let entries;

  function filter() {
    const term = normalize(search.value);
    const matches = entries.filter(({ move, text }) =>
      (!type.value || type.value === move.type) &&
      (!category.value || category.value === move.category) &&
      text.includes(term));
    count.textContent = matches.length + (matches.length === 1 ? ' move' : ' moves');
    list.replaceChildren(...matches.map(item => item.el));
    if (!matches.length) list.append(element('li', '', 'No moves match these filters.'));
    list.scrollTop = 0;
  }

  search.addEventListener('input', filter);
  type.addEventListener('change', filter);
  category.addEventListener('change', filter);
  return p => {
    entries = p.moves.map(name => {
      const move = dex.moves[name];
      const text = [name, move.type, move.category, move.description].map(normalize).join(' ');
      return { move, text, el: moveEntry(name, move) };
    });
    const selected = type.value;
    const types = [...new Set(entries.map(item => item.move.type))].sort();
    type.replaceChildren(new Option('All types', ''), ...types.map(t => new Option(t, t)));
    if (types.includes(selected)) type.value = selected;
    filter();
  };
}

export function showDetails(row, dex, pricing = row, initialForm) {
  const previous = document.querySelector('dialog.waiver-details');
  previous?.close();
  previous?.remove();

  const dialog = element('dialog', 'waiver-details');
  dialog.setAttribute('aria-labelledby', 'wd-title');
  dialog.innerHTML = `
    <div class="wd-strip">
      <span class="wd-number"></span><span class="wd-rate"></span>
      <button type="button" autofocus aria-label="Close Pokémon details">×</button>
    </div>
    <div class="wd-body">
      <section class="wd-summary" aria-labelledby="wd-title" tabindex="0">
        <div class="wd-identity">
          <div class="wd-picture"></div>
          <div>
            <h2 id="wd-title"></h2>
            <div class="wd-types"></div>
          </div>
        </div>
        <div class="wd-choice">
          <select aria-label="Pokémon form"></select>
          <p role="status"></p>
        </div>
        <div class="wd-line"><h3>Base stats</h3><span class="wd-bst"></span></div>
        <dl class="wd-stats"></dl>
        <h3>Abilities</h3>
        <dl class="wd-abilities"></dl>
      </section>
      <section class="wd-moves" aria-label="Move Dex">
        <div class="wd-tools">
          <div class="wd-line"><h3>Move Dex</h3><span class="wd-count" role="status"></span></div>
          <div class="wd-filters">
            <input type="search" aria-label="Search moves" placeholder="Search moves…" autocomplete="off">
            <select aria-label="Move type"></select>
            <select aria-label="Move category">
              <option value="">All categories</option>
              <option>Physical</option><option>Special</option><option>Status</option>
            </select>
          </div>
        </div>
        <ul class="wd-list" tabindex="0" aria-label="Matching moves"></ul>
      </section>
    </div>`;

  const find = selector => dialog.querySelector(selector);
  find('.wd-number').textContent = '#' + String(row.dex).padStart(4, '0');
  find('.wd-rate').textContent = pricing.points == null ? 'Pending' : pricing.tier + ' · ' + pricing.points + ' PTS';
  find('#wd-title').textContent = row.name;
  if (row.conditional) {
    const withPartner = row.conditional;
    const solo = row.points + ' pts · ' + row.tier + ' solo';
    const pair = withPartner.points + ' pts · ' + withPartner.tier + ' with ' + dex.pokemon[withPartner.with].name;
    const rates = element('div', 'wd-rates');
    rates.append(element('p', '', solo), element('p', '', pair));
    find('.wd-identity').after(rates);
  }

  const select = find('.wd-choice select');
  const ids = [...row.forms, ...row.megaForms];
  for (const id of ids) select.add(new Option(formLabel(id, dex.pokemon[id]), id));
  find('.wd-choice').hidden = ids.length < 2;
  select.value = ids.includes(initialForm) ? initialForm : ids[0];

  const showMoves = moveBrowser(dialog, dex);
  function showForm() {
    const p = dex.pokemon[select.value];
    find('.wd-picture').replaceChildren(portrait(p));
    find('.wd-types').replaceChildren(typeIcons(p.types));
    find('.wd-choice p').textContent = p.stone ? 'Requires ' + p.stone + ' on ' + row.name + '.'
      : p.base ? 'Changes during battle. Shares the same roster slot.'
      : 'All forms share one roster slot.';
    find('.wd-bst').textContent = p.bst + ' BST';
    find('.wd-stats').replaceChildren(...stats.map(stat => statLine(stat, p)));
    find('.wd-abilities').replaceChildren(...p.abilities.flatMap(name =>
      [element('dt', '', name), element('dd', '', dex.abilities[name])]));
    showMoves(p);
  }
  select.addEventListener('change', showForm);
  showForm();

  // A roster dialog may still be open below this one. Native modal stacking
  // keeps that dialog inert until close and restores focus to its opener.
  find('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => dialog.remove(), { once: true });
  document.body.append(dialog);
  dialog.showModal();
}
