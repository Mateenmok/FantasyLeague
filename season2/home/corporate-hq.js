import { loadDex, loadPool, readWaivers } from "./waiver-api.js";
import { price, openWindow } from "./waiver-rules.js";
import { element, pokemonCard, portrait } from "./waiver-ui.js";
import { showDetails } from "./waiver-details.js";
import { mountTicketArt } from "./ticket-art.js";
import { analyzeRoster } from "./hq-analysis.js";

const profiles = window.PokeLeagueSeason2;
const trainer = profiles.current();
const find = selector => document.querySelector(selector);
const status = find(".sync");

if (!trainer?.corporation.headquarters) {
  location.replace(trainer ? "./" : "../");
} else {
  const { corporation } = trainer;
  document.title = corporation.name + " | Corporate HQ · PokéLeague";
  document.body.style.setProperty("--scene", 'url("' + corporation.headquarters + '")');
  document.body.style.setProperty("--accent", corporation.accent);
  find("#company").textContent = corporation.name;
  find("#ceo").textContent = trainer.name;
  find("#sprite").src = trainer.sprite;
  mountTicketArt();
  start().catch(() => showError("Couldn’t load Pokémon data.", () => location.reload()));
}

function showError(message, retry) {
  const button = element("button", "", "Retry");
  button.type = "button";
  button.onclick = retry;
  status.replaceChildren(message + " ", button);
  status.hidden = false;
}

function rosterSlots(state, byId, dex) {
  const roster = state.rosters[trainer.id];
  const open = state.settings.rosterCap - roster.length;
  find("#open-slots").textContent = open ? open + " open" : "Full";
  const slots = document.createDocumentFragment();
  for (let i = 0; i < state.settings.rosterCap; i++) {
    const row = byId.get(roster[i]);
    const slot = element("div", "bay");
    if (row) {
      const cost = price(row, roster);
      const card = pokemonCard(row, dex.pokemon[row.forms[0]], cost, () => showDetails(row, dex, cost));
      if (row.id === state.mascot) {
        const badge = element("span", "mascot", "Mascot");
        badge.title = "Team mascot · Protected from drops";
        const check = card.querySelector(".check");
        check.setAttribute("aria-label", "Team mascot, " + check.getAttribute("aria-label"));
        check.append(badge);
      }
      slot.append(card);
    } else {
      const number = String(i + 1).padStart(2, "0");
      const empty = element("div", "vacant");
      empty.innerHTML = '<svg aria-hidden="true"><use href="#ball"/></svg>';
      empty.append(element("span", "visually-hidden", "Empty slot "), number);
      slot.append(empty);
    }
    slots.append(slot);
  }
  find("#shelves").replaceChildren(slots);
}

// Keep the most common matchups visible as the team grows.
function typeList(id, entries) {
  const group = find("#" + id);
  const limit = 3;
  const types = entries.map(({ type, count }) => {
    const item = element("span", "match-type");
    const icon = new Image(20, 20);
    icon.src = "../images/types/" + type.toLowerCase() + ".png";
    icon.alt = "";
    item.append(icon, type);
    if (count > 1) item.append(element("span", "headcount", "(" + count + ")"));
    item.title = count + " Pokémon";
    return item;
  });
  group.replaceChildren(...(types.length ? types : ["None"]));
  if (types.length <= limit) return;

  const more = element("button", "expand-types");
  more.type = "button";
  const label = group.previousElementSibling.textContent;
  function expand(open) {
    for (const item of types.slice(limit)) item.hidden = !open;
    more.textContent = open ? "Less" : "+" + (types.length - limit);
    more.setAttribute("aria-expanded", String(open));
    more.setAttribute("aria-label", (open ? "Show fewer types · " : "Show all types · ") + label);
  }
  expand(false);
  more.onclick = () => expand(more.getAttribute("aria-expanded") === "false");
  group.append(more);
}

function overview(state, byId, dex) {
  const team = state.rosters[trainer.id];
  const { points, megaCount, ...groups } = analyzeRoster(byId, dex, team);
  const { pointCap } = state.settings;
  find("#used").textContent = points ?? "—";
  find("#remaining").textContent = points == null ? "Price pending" :
    points > pointCap ? (points - pointCap) + " over budget" : (pointCap - points) + " remaining";
  const meter = find(".meter");
  meter.title = points == null ? "Price pending" : points + " / " + pointCap + " points";
  meter.style.setProperty("--used", Math.min(100, 100 * (points ?? 0) / pointCap) + "%");
  meter.style.setProperty("--cap", pointCap);
  find("#slots").textContent = team.length + " / " + state.settings.rosterCap;
  find("#mega-count").textContent = megaCount;
  for (const [id, entries] of Object.entries(groups)) typeList(id, entries);
  const available = openWindow(state);
  const { used, limit } = state.allowance;
  const availability = find("#availability");
  availability.textContent = available ? "Open · " + (limit - used) + " left" : "Closed";
  availability.classList.toggle("open", available);
  find("#basis").textContent = "Base types only." + (team.length > 1 ? " Numbers count Pokémon." : "") +
    (team.includes("orthworm") ? " With Earth Eater, Orthworm absorbs Ground moves." : " Abilities are excluded.");
}

// The market feed is league-wide. Continue past other teams' moves until
// we have the latest three for this company, even in a quiet week.
async function recentActivity(state, byId, dex) {
  let page = state;
  const moves = [];
  do {
    moves.push(...page.transactions.filter(move => move.team_id === trainer.id));
    if (!page.hasMore || moves.length >= 3) break;
    page = await readWaivers(trainer.id, page.transactions.at(-1).id);
  } while (true);
  const list = find("#moves");
  const entries = moves.slice(0, 3).map(move => {
    const row = byId.get(move.pokemon_slug);
    const item = element("li");
    const date = new Date(move.created_at);
    const time = element("time", "", date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }));
    time.dateTime = date.toISOString();
    const action = move.action === "added" ? "Added " : "Dropped ";
    item.append(portrait(dex.pokemon[row.forms[0]]), action + row.name,
      element("span", "source", move.source === "trade" ? "Trade" : "Waiver Market"), time);
    return item;
  });
  // A mascot assignment is a roster fact, not a dated waiver pickup.
  if (!entries.length && state.mascot) {
    const row = byId.get(state.mascot);
    const item = element("li");
    item.append(portrait(dex.pokemon[row.forms[0]]), row.name + " assigned as team mascot");
    entries.push(item);
  }
  list.replaceChildren(...(entries.length ? entries : [element("li", "", "No roster activity yet.")]));
}

async function start() {
  const [{ pool }, dex] = await Promise.all([loadPool(), loadDex()]);
  const byId = new Map(pool.map(row => [row.id, row]));
  const layout = find(".hq-layout");
  let busy = false;
  let lastTeam, lastActivity;

  async function refresh() {
    if (profiles.current()?.id !== trainer.id) return location.replace("./");
    if (document.hidden || busy) return;
    busy = true;
    try {
      const state = await readWaivers(trainer.id);
      const team = state.rosters[trainer.id];
      const signature = JSON.stringify([team, state.mascot, state.settings, state.allowance, openWindow(state)]);
      if (signature !== lastTeam) {
        rosterSlots(state, byId, dex);
        overview(state, byId, dex);
        lastTeam = signature;
      }
      status.hidden = true;
      layout.hidden = false;
      const activity = JSON.stringify([state.transactions[0]?.id, state.mascot]);
      if (activity !== lastActivity) {
        try {
          await recentActivity(state, byId, dex);
          lastActivity = activity;
        } catch {
          find("#moves").replaceChildren(element("li", "", "Recent activity is unavailable."));
        }
      }
    } catch {
      showError(layout.hidden ? "Couldn’t load the roster." : "Showing the last synced roster.", refresh);
    } finally {
      busy = false;
    }
  }

  window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
  document.addEventListener("visibilitychange", refresh);
  window.setInterval(refresh, 30000);
  await refresh();
}
