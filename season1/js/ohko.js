import {
  species, moves, names, stones, info, moveInfo, display, stats, natures, sum, id, heldItems, activeByDefault,
  weather, terrain, adjustable, initialSides, side, pokemon, battleMove, calculate, damageLabel, details, parseSet, exportSet,
} from './ohko-model.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const esc = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const labels = ['Left','Right'];
const statuses = {'':'Healthy', brn:'Burned', par:'Paralyzed', psn:'Poisoned', tox:'Badly poisoned', slp:'Asleep', frz:'Frozen'};
const genders = {M:'Male', F:'Female', N:'Genderless'};
const toggleAbilities = [...activeByDefault, 'Flash Fire','Minus','Plus','Unburden','Analytic','Stakeout','Electromorphosis'];
const stages = Array.from({length:13}, (_,i) => i-6);
const range = (start, end) => Array.from({length:end-start+1}, (_,i) => start+i);
const blankField = () => ({gameType:'Doubles', weather:'', terrain:''});
let sides = initialSides();
let field = blankField();
let selected = {index:0, slot:0};
let tab = 0;
let notation = '%';
let transferIndex = 0;

function sprite(name) {
  const [x,y] = species[name].icon;
  return `<i class="sprite" style="background-position:${x}% ${y}%" aria-hidden="true"></i>`;
}
function typeIcon(type) {
  return `<img class="type" src="images/types/${type.toLowerCase()}.png" alt="${type}">`;
}
function options(list, value, format = String) {
  return list.map(v => `<option value="${esc(v)}"${v===value ? ' selected' : ''}>${esc(format(v))}</option>`).join('');
}
const checked = value => value ? ' checked' : '';
const stage = value => value > 0 ? '+' + value : value || '±0';
const fieldNames = [['isSR','Stealth Rock'],['isReflect','Reflect'],['isLightScreen','Light Screen'],
  ['isAuroraVeil','Aurora Veil'],['isProtected','Protect'],['isSeeded','Leech Seed'],['isSaltCured','Salt Cure'],
  ['isCharge','Charge'],['isPowerTrick','Power Trick'],['isTailwind','Tailwind'],
  ['isHelpingHand','Helping Hand'],['isFriendGuard','Friend Guard'],['isSwitching','Switching out']];

function renderField() {
  const button = (key, label) => `<button data-field="${key}" aria-pressed="${!!field[key]}">${label}</button>`;
  const group = (key, label, list) => `<div class="field-group"><h3>${label}</h3>
    <div class="pills">${list.map(v => `<button data-field="${key}" data-value="${v}" aria-pressed="${field[key]===v}">${v || 'None'}</button>`).join('')}</div></div>`;
  const teamButton = (i,key,label) => `<button class="${i ? 'red' : 'blue'}" data-condition="${key}" data-index="${i}"
    aria-label="${labels[i]} ${label}" aria-pressed="${!!sides[i].conditions[key]}"><span></span></button>`;
  const spikes = i => `<select aria-label="${labels[i]} Spikes" data-spikes="${i}">${options([0,1,2,3],sides[i].conditions.spikes || 0)}</select>`;
  $('.field').innerHTML = `<div class="section-top"><h2>Field</h2><button id="clear-field">Clear</button></div>
    ${group('weather','Weather',['','Sun','Rain','Sand','Snow'])}
    ${group('terrain','Terrain',['','Electric','Grassy','Misty','Psychic'])}
    <div class="field-group"><h3>Global effects</h3><div class="pills">
      ${button('isGravity','Gravity')}${button('isMagicRoom','Magic Room')}${button('isWonderRoom','Wonder Room')}
    </div></div>
    <div class="effects"><h3><b>Left</b>Side effects<b>Right</b></h3>
      <div>${spikes(0)}Spikes${spikes(1)}</div>
      ${fieldNames.filter(([k]) => field.gameType === 'Doubles' || !['isFriendGuard','isHelpingHand'].includes(k))
        .map(([k,label]) => `<div>${teamButton(0,k,label)}${label}${teamButton(1,k,label)}</div>`).join('')}
    </div>`;
  $$('[data-format]').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.format === field.gameType));
}

function extraMoveControls(s, slot) {
  const name = s.moves[slot];
  if (!name || moves[name].category === 'Status') return '';
  const move = battleMove(s,slot);
  const opt = s.options[slot];
  const controls = [];
  function selector(label,key,start,end,value) {
    controls.push(`<label>${label}<select data-mod="${key}" data-slot="${slot}" aria-label="${esc(name)} ${label}">${options(range(start,end),value)}</select></label>`);
  }
  const count = moveInfo(name).multihit;
  if (move.multiaccuracy || Array.isArray(count)) {
    if (move.multiaccuracy) selector('Hits','hits',1,count,move.hits);
    else if (s.ability !== 'Skill Link') selector('Hits','hits',count[0],count[1],move.hits);
  }
  if (name === 'Beat Up') {
    const party = opt.party || [];
    const members = [s.name, ...party].map(n=>species[n].num);
    const choices = names.filter(n=>!species[n].base && !members.includes(species[n].num));
    const count = Math.min(field.gameType==='Doubles'?3:2,party.length+1);
    for (let k=0; k<count; k++) {
      const teammate = party[k];
      const list = teammate ? ['',teammate,...choices] : ['',...choices];
      controls.push(`<label>Ally ${k+1}<select data-party="${k}" data-slot="${slot}">${options(list,teammate||'',n=>n||'None')}</select></label>`);
    }
  }
  if (move.dropsStats) selector('Turns','turns',1,5,opt.turns || 1);
  if (s.item === 'Metronome') selector('Uses','metronome',1,6,opt.metronome || 1);
  if (adjustable[name]) {
    const [label, min, max] = adjustable[name];
    if (max) selector(label,'count',min,max,opt.count ?? min);
    else controls.push(`<label>${label}<input data-mod="count" data-slot="${slot}" type="number" min="0" max="${pokemon(s).maxHP()-1}" value="${opt.count || 0}"></label>`);
  }
  return controls.length ? `<div class="move-extra">${controls.join('')}</div>` : '';
}

function moveRow(s,slot) {
  const name = s.moves[slot], m = moves[name];
  if (!name) return `<div class="move empty"><button data-move="${slot}">＋ Add move</button></div>`;
  const forced = moveInfo(name).willCrit;
  const canCrit = m.category !== 'Status' && !m.ohko && !['Endeavor','Super Fang','Seismic Toss','Night Shade','Final Gambit','Mirror Coat','Counter','Metal Burst','Comeuppance'].includes(name);
  return `<div class="move" data-row="${slot}">
    <button data-move="${slot}" aria-label="Change ${esc(name)}" title="Choose move">
      ${typeIcon(m.type)}<span>${esc(name)}<small>${m.category}${m.power ? ' · ' + m.power + ' BP' : ''}</small></span><i class="chevron"></i>
    </button>
    ${canCrit ? `<label class="crit"><input type="checkbox" data-crit="${slot}" aria-label="${esc(name)} critical hit"${checked(forced || s.options[slot].crit)}${forced?' disabled':''}>Crit</label>` : '<span></span>'}
    <button class="damage" data-select="${slot}" aria-label="Show ${esc(name)} damage"></button>
    ${extraMoveControls(s,slot)}
  </div>`;
}

function renderSide(i) {
  const s = sides[i], data = species[s.name], mon = info(s.name);
  const choose = (key, label, values, format, fixed = false) => `<label>${label}
    <select data-attr="${key}" ${fixed?'disabled':''}>${options(values,s[key],format)}</select></label>`;
  const presets = data.sets.map(set=>set.label);
  const mega = stones[s.item]?.[s.name];
  const hp = pokemon(s).maxHP();
  const natureLabel = name => {
    const {plus,minus} = natures.find(n=>n.name===name);
    return name + (plus === minus ? '' : ` (+${stats[plus]}, −${stats[minus]})`);
  };
  const portrait = $(`[data-portrait="${i}"]`);
  portrait.innerHTML = `<button data-pokemon="${i}" aria-label="Choose ${labels[i].toLowerCase()} Pokémon">
    ${sprite(s.name)}<span>${esc(display(s.name))} <i class="chevron"></i></span></button>`;
  $(`[data-side="${i}"]`).innerHTML = `
    <div class="section-top">
      <button class="species" data-pokemon="${i}">${esc(display(s.name))} <i class="chevron"></i></button>
      <div class="typing">${mon.types.map(t=>`<span>${typeIcon(t)} ${t}</span>`).join('')}</div>
    </div>
    <div class="preset"><select aria-label="${labels[i]} set" data-attr="preset">
      <option value="">Custom set</option>${options(presets,s.preset)}
      <option value="_blank">Reset to default moves</option><option value="_import">Import / saved sets…</option>
    </select><span>Lv. 50</span></div>
    <div class="hp"><label>HP <input data-hp="points" type="number" min="1" max="${hp}" value="${s.hp || hp}"></label><span class="max-hp">/ ${hp}</span>
      <input aria-label="${labels[i]} HP slider" data-hp="bar" type="range" min="1" max="${hp}" value="${s.hp || hp}">
      <label><input aria-label="${labels[i]} HP percent" type="number" data-hp="percent" min="1" max="100" value="100">%</label>
    </div>
    <div class="moves"><h3>Moves <span>Damage</span></h3>${s.moves.map((_,slot)=>moveRow(s,slot)).join('')}</div>
    <div class="attributes">
      ${choose('ability','Ability',data.abilities, String, data.abilities.length===1)}
      ${choose('item','Held item',heldItems(s.name), v=>v || 'No item', !!data.stone)}
      ${choose('nature','Nature',natures.map(n=>n.name),natureLabel)}
      ${choose('status','Status',Object.keys(statuses),v=>statuses[v])}
      ${toggleAbilities.includes(s.ability) ? `<label class="check"><input type="checkbox" data-attr="abilityOn"${checked(s.abilityOn)}> ${s.ability} active</label>` : ''}
      ${s.ability==='Supreme Overlord' ? choose('alliesFainted','Fainted allies',range(0,5)):''}
      ${mega || data.stone ? `<button class="evolve" data-evolve="${mega || data.base}">${mega?'Mega Evolve':'Return to base form'}</button>` : ''}
      ${s.status==='tox'?choose('toxicCounter','Toxic turn',range(1,15)):''}
      ${s.ability==='Rivalry' || sides[1-i].ability==='Rivalry' ? choose('gender','Gender',data.gender?[data.gender]:['M','F'],v=>genders[v],!!data.gender):''}
    </div>
    <div class="stat-title"><h3>Stats</h3><output class="total"></output><button data-clear="sp">Clear SP</button></div>
    <div class="stat-grid">
      <div class="stat-head"><span></span><span>Base</span><span>Stat points</span><span>SP</span><span>Stat</span><span>Stage</span></div>
      ${Object.entries(stats).map(([key,label]) => `<div data-stat="${key}">
        <b>${label}</b><span>${mon.baseStats[key]}</span>
        <input aria-label="${labels[i]} ${label} SP slider" type="range" data-sp="${key}" min="0" max="32" value="${s.evs[key]||0}">
        <input aria-label="${labels[i]} ${label} SP" type="number" data-sp="${key}" min="0" max="32" value="${s.evs[key]||0}">
        <strong></strong>${key==='hp' ? '<span>—</span>' : `<select aria-label="${labels[i]} ${label} stage" data-boost="${key}">${options(stages,s.boosts[key]||0,stage)}</select>`}
      </div>`).join('')}
    </div>
    <div class="boosts"><button data-boost-all="1">+1 all</button><button data-boost-all="2">+2 all</button><button data-clear="boosts">Reset stages</button></div>
    <p class="limit" role="status"></p>`;
}

function updateStats(panel,s) {
  const mon = pokemon(s), max = mon.maxHP(), hp = mon.curHP();
  const nature = natures.find(n=>n.name===s.nature);
  panel.querySelector('.total').textContent = `${sum(s.evs)} / 66 SP`;
  panel.querySelector('.max-hp').textContent = '/ ' + max;
  for (const input of panel.querySelectorAll('[data-hp]')) {
    const percent = Math.max(1,Math.round(hp * 100 / max));
    if (input.dataset.hp !== 'percent') input.max = max;
    if (document.activeElement !== input || input.type==='range') input.value = input.dataset.hp==='percent' ? percent : hp;
    input.style.setProperty('--fill',percent+'%');
    input.style.setProperty('--track',percent>50?'#169d73':percent>20?'#e49b20':'#df4b46');
  }
  for (const row of panel.querySelectorAll('[data-stat]')) {
    const k = row.dataset.stat;
    row.querySelector('strong').textContent = mon.rawStats[k];
    row.dataset.nature = nature.plus===nature.minus ? '' : k===nature.plus?'plus':k===nature.minus?'minus':'';
    for (const input of row.querySelectorAll('[data-sp]')) {
      if (document.activeElement !== input || input.type==='range') input.value = s.evs[k] || 0;
      input.style.setProperty('--fill',(s.evs[k]||0)*100/32+'%');
    }
  }
}

function results() {
  let active;
  $$('.card[data-side]').forEach((panel,i) => {
    updateStats(panel,sides[i]);
    for (const row of panel.querySelectorAll('[data-row]')) {
      const slot = Number(row.dataset.row);
      const hit = calculate(sides,field,i,slot);
      const current = selected.index===i && selected.slot===slot;
      if (current) active = hit;
      row.classList.toggle('current',current);
      const button = row.querySelector('.damage');
      button.setAttribute('aria-pressed',current);
      button.textContent = damageLabel(hit,notation);
      button.title = hit.points;
    }
  });
  const {verdict, effects, rolls, text} = details(active,notation);
  const move = active.result.move;
  $('.outcome').innerHTML = `<div class="attack">${selected.index===1 ? '←' : ''} ${typeIcon(move.type)} ${esc(active.name)} ${selected.index===0 ? '→' : ''}</div>
    <strong>${damageLabel(active,notation)}</strong>
    <div class="verdict">${active.max ? `<b>${active.points}</b><span>·</span>` : ''}${esc(verdict)}</div>`;
  $('#summary').textContent = text;
  $('#rolls').innerHTML = rolls.map((values,i) => `<div><b>${rolls.length>1?'Hit '+(i+1):'Damage'}</b> ${values.map(v=>`<span>${v}</span>`).join('')}</div>`).join('') + esc(effects);
}

function switchTab(i) {
  tab = i;
  $('.tabs').innerHTML = [0,2,1].map(k=>`<button data-tab="${k}" aria-pressed="${tab===k}">${k===2?'Field':esc(display(sides[k].name))}</button>`).join('');
  $$('.workspace > section').forEach(panel => panel.classList.toggle('shown',Number(panel.dataset.side ?? 2)===i));
}
function render() {
  renderSide(0);
  renderSide(1);
  renderField();
  switchTab(tab);
  results();
}

function activate(i, oldAbility) {
  const next = sides[i].ability;
  for (const [key,dict] of Object.entries({weather, terrain})) {
    if (dict[next]) field[key] = dict[next];
    else if (dict[oldAbility] && field[key]===dict[oldAbility]) field[key] = dict[sides[1-i].ability] || '';
  }
}
function loadSide(i, s) {
  const old = sides[i];
  s.conditions = old.conditions;
  sides[i] = s;
  activate(i, old.ability);
  selected = {index:i,slot:Math.max(0,s.moves.findIndex(m=>m && moves[m].category!=='Status'))};
  tab=i;
  render();
}

let picker;
function openPicker(i,slot) {
  const s = sides[i];
  const list = slot==null ? names : species[s.name].moves.filter(n=>!s.moves.includes(n) || s.moves[slot]===n);
  picker = {i,slot,list};
  $('#pick-title').textContent = slot==null ? `Choose ${labels[i].toLowerCase()} Pokémon` : `${display(s.name)} · Move ${slot+1}`;
  $('#search').value = '';
  $('#search').placeholder = slot==null?'Search Pokémon or type':'Search moves, types or categories';
  showChoices();
  $('#picker').showModal();
  $('#search').focus();
}
function showChoices() {
  const {i,slot,list} = picker;
  const query = id($('#search').value);
  const visible = list.filter(n => {
    const terms = slot==null ? [n,display(n), ...info(n).types] : [n,moves[n].type,moves[n].category];
    return terms.some(t=>id(t).includes(query));
  }).sort((a,b)=>Number(id(b).startsWith(query))-Number(id(a).startsWith(query)));
  const remove = slot!=null && !query && sides[i].moves[slot] && sides[i].moves.filter(Boolean).length>1;
  $('#choices').innerHTML = (remove?'<button data-choice="">Remove move</button>':'') + visible.map(n=>{
    if (slot==null) return `<button data-choice="${esc(n)}">${sprite(n)}${esc(display(n))}<span>${info(n).types.map(typeIcon).join('')}</span></button>`;
    const m=moves[n];
    return `<button data-choice="${esc(n)}">${typeIcon(m.type)} ${esc(n)} <span>${m.category} ${m.power ? ' · '+m.power+' BP':''}</span></button>`;
  }).join('') || '<p>No eligible matches.</p>';
  $('#choices').scrollTop=0;
}
$('#search').oninput = showChoices;
$('#search').onkeydown = e => {
  if (e.key==='Enter' || e.key==='ArrowDown') {
    e.preventDefault();
    const first = $('#choices [data-choice]:not([data-choice=""])');
    if (e.key==='Enter') first?.click();
    else first?.focus();
  }
};
$('#choices').onkeydown = e => {
  if (e.key==='ArrowDown') e.target.nextElementSibling?.focus();
  if (e.key==='ArrowUp') (e.target.previousElementSibling || $('#search')).focus();
};
$('#choices').onclick = e => {
  const button=e.target.closest('[data-choice]');
  if (!button) return;
  const {i,slot}=picker, name=button.dataset.choice;
  $('#picker').close();
  if (slot==null) {
    loadSide(i, side(name));
    return;
  }
  const s=sides[i];
  s.moves[slot]=name;
  s.options[slot]={};
  s.preset='';
  selected={index:i,slot:name ? slot : s.moves.findIndex(Boolean)};
  renderSide(i);
  results();
};


function resetField() {
  field = {...blankField(),gameType:field.gameType};
  for (const s of sides) s.conditions={};
}

$('.workspace').addEventListener('input', e => {
  const input = e.target;
  if (!input.matches('input[type="range"],input[type="number"]')) return;
  const panel = input.closest('[data-side]');
  const s = sides[panel.dataset.side], key=input.dataset.sp;
  const bounded = Math.min(+input.max,Math.max(+input.min,Math.floor(+input.value)));
  let value=bounded;
  panel.querySelector('.limit').textContent='';
  if (key) {
    value=Math.min(bounded,66-sum(s.evs)+(s.evs[key]||0));
    if (value!==+input.value) panel.querySelector('.limit').textContent='Maximum 32 SP per stat and 66 total. Lower another stat to free points.';
    const oldMax=pokemon(s).maxHP();
    s.evs[key]=value;
    if (s.hp!==null && key==='hp') s.hp=Math.max(1,Math.round(s.hp*pokemon(s).maxHP()/oldMax));
    s.preset='';
    panel.querySelector('[data-attr="preset"]').value='';
  } else if (input.dataset.hp) {
    const max=pokemon(s).maxHP();
    const hp=input.dataset.hp==='percent'?Math.max(1,Math.round(value*max/100)):value;
    s.hp=hp===max ? null : hp;
  } else if (input.dataset.mod) {
    selected={index:+panel.dataset.side,slot:+input.dataset.slot};
    s.options[input.dataset.slot][input.dataset.mod]=value;
  }
  if (input.value!=='' && +input.value!==value) input.value=value;
  results();
});
$('.workspace').addEventListener('focusout', e=>{
  if (e.target.matches('input[type=number]') && e.target.value==='') e.target.value=e.target.min;
});
$('.workspace').addEventListener('change', e => {
  const input=e.target, d=input.dataset;
  if (input.type==='range' || input.type==='number') return;
  if (d.spikes!=null) {
    sides[d.spikes].conditions.spikes=Number(input.value);
    results();
    return;
  }
  const i=Number(input.closest('[data-side]').dataset.side), s=sides[i];
  if (d.attr==='preset') {
    if (input.value==='_import') {
      input.value=s.preset;
      openSets(i);
      return;
    }
    if (input.value==='') { s.preset=''; return; }
    const set=input.value==='_blank' ? {} :
      species[s.name].sets.find(set=>set.label===input.value);
    loadSide(i,side(s.name,set));
    return;
  }
  if (d.attr) {
    const old=s.ability;
    s[d.attr]=input.type==='checkbox'?input.checked:['toxicCounter','alliesFainted'].includes(d.attr)?+input.value:input.value;
    if (d.attr==='ability') {
      s.abilityOn=activeByDefault.includes(s.ability);
      s.options.forEach(opt=>delete opt.hits);
      activate(i,old);
    }
    if (['ability','nature','item','gender'].includes(d.attr)) s.preset='';
    if (d.attr==='item') s.options.forEach(opt=>delete opt.metronome);
    render();
    return;
  }
  if (d.party!=null) {
    const opt=s.options[d.slot];
    const party=opt.party || [];
    party[+d.party]=input.value;
    opt.party=party.filter(Boolean);
    selected={index:i,slot:+d.slot};
    renderSide(i);
  }
  if (d.boost) s.boosts[d.boost]=Number(input.value);
  if (d.crit!=null) {
    s.options[d.crit].crit=input.checked;
    selected={index:i,slot:+d.crit};
  }
  if (d.mod) {
    s.options[d.slot][d.mod]=+input.value;
    selected={index:i,slot:+d.slot};
  }
  results();
});
$('#app').addEventListener('click', e=>{
  const button=e.target.closest('button');
  if (!button) return;
  const d=button.dataset;
  const i=Number(button.closest('[data-side]')?.dataset.side), s=sides[i];
  if (d.pokemon!=null) return openPicker(+d.pokemon,null);
  if (d.move!=null) return openPicker(i,+d.move);
  if (d.tab!=null) return switchTab(+d.tab);
  if (d.select!=null) selected={index:i,slot:+d.select};
  else if (d.field) field[d.field]=d.value ?? !field[d.field];
  else if (d.condition) {
    const conditions=sides[d.index].conditions;
    conditions[d.condition]=conditions[d.condition] ? false : d.condition==='isSwitching'?'out':true;
  } else if (button.id==='clear-field') resetField();
  else if (d.clear || d.boostAll) {
    if (d.clear==='sp') {
      s.evs={};
      s.hp=null;
      s.preset='';
    } else {
      for (const key of Object.keys(stats).slice(1)) s.boosts[key]=d.clear?0:Math.min(6,(s.boosts[key]||0)+Number(d.boostAll));
    }
    renderSide(i);
  } else if (d.evolve) {
    const old=s.ability;
    const base=species[s.name].stone;
    if (!base) s.beforeMega={name:s.name, ability:old, abilityOn:s.abilityOn};
    s.name=base && s.beforeMega ? s.beforeMega.name : d.evolve;
    s.ability=base && s.beforeMega ? s.beforeMega.ability : species[s.name].abilities[0];
    s.abilityOn=base && s.beforeMega ? s.beforeMega.abilityOn : activeByDefault.includes(s.ability);
    s.preset='';
    s.options.forEach(opt=>delete opt.hits);
    activate(i,old);
    render();
    return;
  } else return;
  if (button.closest('.field')) renderField();
  results();
});
$$('[data-format]').forEach(button => button.onclick=()=>{
  field.gameType=button.dataset.format;
  if (field.gameType==='Singles') {
    for (const s of sides) {
      delete s.conditions.isHelpingHand;
      delete s.conditions.isFriendGuard;
      for (const opt of s.options) if (opt.party) opt.party=opt.party.slice(0,2);
    }
  }
  render();
});
$('#units').onclick=()=>{
  notation=notation==='%'?'px':'%';
  $('#units').textContent=notation==='%'?'100%':'48ths';
  $('#units').setAttribute('aria-label',notation==='%'?'Switch to 48ths':'Switch to percentages');
  results();
};
$('#breakdown').onclick=()=>{
  $('#rolls').hidden=!$('#rolls').hidden;
  $('#breakdown').setAttribute('aria-expanded',!$('#rolls').hidden);
};
$('#reset').onclick=()=>{
  if (notation!=='%') $('#units').click();
  if (!$('#rolls').hidden) $('#breakdown').click();
  sides=initialSides();
  field=blankField();
  tab=0;
  selected={index:0,slot:0};
  render();
};
$$('.brand,.exit').forEach(link=>link.onclick=()=>sessionStorage.removeItem('pokeleague.ohko'));
for (const dialog of $$('dialog')) {
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{
    if (e.target!==dialog) return;
    const rect=dialog.getBoundingClientRect();
    if (e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom) dialog.close();
  });
}

async function copy(button, text) {
  const previous=button.textContent;
  button.disabled=true;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent='Copied';
  } catch {
    const node=button.id==='copy' ? $('#summary') : $('#paste');
    if (node.select) node.select();
    else window.getSelection().selectAllChildren(node);
    button.textContent='Selected';
  }
  setTimeout(()=>{button.disabled=false;button.textContent=previous;},1400);
}
$('#copy').onclick=()=>copy($('#copy'),$('#summary').textContent);
$('#clipboard').onclick=()=>copy($('#clipboard'),$('#paste').value);

const storageKey='pokeleague.ohko.md.sets';
let library=[];
try {
  for (const raw of JSON.parse(localStorage.getItem(storageKey) || '[]')) {
    try { library.push(parseSet(raw)); } catch { /* Skip stale sets outside this regulation. */ }
  }
} catch { /* The calculator also runs with device storage disabled. */ }
function saveLibrary(next) {
  localStorage.setItem(storageKey, JSON.stringify(next.map(exportSet)));
  library=next;
}
function showLibrary() {
  $('#library').innerHTML=library.length ? '<h3>Saved sets</h3>'+library.map((s,i)=>`
    <div><button data-load="${i}">${sprite(s.name)}<span>${esc(display(s.name))} · ${esc(s.item||'No item')}
    <small>${esc(s.nature)} · ${esc(s.ability)} · ${esc(s.moves.filter(Boolean).join(' / '))}</small></span></button>
    <button data-delete="${i}" aria-label="Delete ${esc(s.name)} set">×</button></div>`).join('') : '';
}
function targetButtons() {
  $('#target').innerHTML=sides.map((s,i)=>`<button data-target="${i}" aria-pressed="${transferIndex===i}">${labels[i]} · ${esc(display(s.name))}</button>`).join('');
}
function openSets(i) {
  transferIndex=i;
  targetButtons();
  $('#paste').value='';
  $('#set-error').textContent='';
  showLibrary();
  $('#sets').showModal();
  $('#paste').focus();
}
$('#transfer').onclick=()=>openSets(tab===2?selected.index:tab);
$('#target').onclick=e=>{
  if (e.target.dataset.target==null) return;
  transferIndex=+e.target.dataset.target;
  targetButtons();
};
$('#write').onclick=()=>{
  $('#paste').value=exportSet(sides[transferIndex]);
  $('#paste').select();
  $('#set-error').textContent='';
};
$('#read').onclick=()=>{
  try {
    const imported=$('#paste').value.trim().split(/\r?\n\s*\r?\n/).map(parseSet);
    const unique=new Map([...imported,...library].map(s=>[exportSet(s),s]));
    saveLibrary([...unique.values()]);
    loadSide(transferIndex,imported[0]);
    $('#sets').close();
  } catch (error) { $('#set-error').textContent=error.message; }
};
$('#library').onclick=e=>{
  const button=e.target.closest('button');
  if (!button) return;
  if (button.dataset.load!=null) {
    loadSide(transferIndex,structuredClone(library[button.dataset.load]));
    $('#sets').close();
  } else {
    try {
      saveLibrary(library.filter((_,i)=>i!==+button.dataset.delete));
      showLibrary();
    } catch (error) { $('#set-error').textContent=error.message; }
  }
};
render();
$('#loading').hidden=true;
$('#app').hidden=false;
