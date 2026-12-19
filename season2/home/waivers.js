import { loadPool, loadDex, readWaivers } from "./waiver-api.js";
import { buildIndex, search, openWindow, pickupOptions } from "./waiver-rules.js";
import { element, pokemonCard } from "./waiver-ui.js";
import { createPanel } from "./waiver-panel.js";
import { showDetails } from "./waiver-details.js";

const trainer = window.PokeLeagueSeason2.current();
const find = selector => document.querySelector(selector);
const form = find("#filters");
const grid = find("#grid");
const status = find("#window");
const count = find("#count");

if (!trainer) {
  location.replace("../");
} else {
  start().catch(error => {
    console.error(error);
    count.textContent = "Couldn’t load Pokémon. Reload to try again.";
    status.textContent = "Waivers unavailable";
  });
}

function windowMessage(state) {
  if (!state) return "Roster sync unavailable · Browsing the full pool";
  const { settings, allowance, serverTime } = state;
  const format = time => new Date(time).toLocaleString(undefined, {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  });
  if (!settings.startAt) return "Pickups closed · No window scheduled";
  if (Date.parse(serverTime) < Date.parse(settings.startAt)) return "Pickups open " + format(settings.startAt);
  if (!openWindow(state)) return "Pickups closed " + format(settings.endAt);
  const usage = state.managerConfigured ? allowance.used + "/" + allowance.limit + " weekly pickups used" : "View only";
  return "Open until " + format(settings.endAt) + " · " + usage;
}

async function start() {
  const { id } = trainer;
  const [{ pool }, dex] = await Promise.all([loadPool(), loadDex()]);
  const index = buildIndex(pool, dex);
  const byId = new Map(pool.map(row => [row.id, row]));
  const controls = form.elements;
  const tiers = [...form.querySelectorAll("[data-tier]")];
  const mega = find("#mega");
  const reset = find("button[type=reset]");
  let tier = "";
  let state = null;
  let request = 0;
  let noticeTimer;
  let previous;

  const panel = createPanel({
    trainer, byId, dex, getState: () => state, refresh,
    onSuccess(updated, message) {
      request++;
      update(updated);
      find("#notice").textContent = message;
      clearTimeout(noticeTimer);
      noticeTimer = setTimeout(() => { find("#notice").textContent = ""; }, 4500);
    },
  });
  find("#roster").onclick = panel.showRoster;
  find("#history").onclick = panel.showHistory;
  const types = new Set(index.flatMap(entry => entry.types));
  for (const type of [...types].sort()) controls.type.add(new Option(type, type));
  const values = new Set(pool.map(row => row.points).filter(Number.isFinite));
  for (const pts of [...values].sort((a, b) => b - a)) {
    controls.points.add(new Option(pts + (pts === 1 ? " point" : " points"), pts));
  }

  function selectTier(value) {
    tier = value;
    for (const button of tiers) button.setAttribute("aria-pressed", button.dataset.tier === tier);
  }

  function render() {
    const filters = { ...Object.fromEntries(new FormData(form)), tier, mega: mega.getAttribute("aria-pressed") === "true" };
    const roster = state?.rosters[id] || [];
    const owned = new Set(Object.values(state?.rosters || {}).flat());
    const matches = search(index, filters, owned, roster);
    reset.hidden = !tier && !filters.query && !filters.type && !filters.points && !filters.mega && filters.sort === "high";
    for (const select of form.querySelectorAll("select")) select.classList.toggle("active", select.selectedIndex !== 0);
    count.textContent = matches.length + (state ? " available" : " Pokémon");
    find("#empty").hidden = Boolean(matches.length);
    const cards = document.createDocumentFragment();
    const active = openWindow(state) && state.managerConfigured;
    for (const { row, pricing, initialForm } of matches) {
      const card = pokemonCard(row, dex.pokemon[row.forms[0]], pricing, () => showDetails(row, dex, pricing, initialForm));
      if (active) {
        const options = pickupOptions(byId, state, id, row.id);
        const capped = state.allowance.used >= state.allowance.limit;
        const label = !options.length ? (capped ? "Limit reached" : "Over cap") :
          options[0].drop ? "Add + drop" : "Add";
        const action = element("button", "pickup", label);
        action.setAttribute("aria-label", label + " · " + row.name);
        action.disabled = !options.length;
        action.onclick = () => panel.showPickup(row);
        card.append(action);
      }
      cards.append(card);
    }
    grid.replaceChildren(cards);
  }

  function update(next) {
    state = next;
    status.textContent = windowMessage(state);
    status.classList.toggle("open", openWindow(state));
    find("#roster").disabled = find("#history").disabled = !state;
    find("#roster span").textContent = state ? state.rosters[id].length + "/" + state.settings.rosterCap : "";
    // Avoid replacing focused cards or resetting the scroll position on normal polls.
    const signature = state && JSON.stringify([state.rosters, state.allowance, state.settings,
      state.managerConfigured, state.mascot, openWindow(state)]);
    if (signature !== previous) {
      previous = signature;
      render();
    }
  }

  async function refresh() {
    if (document.hidden) return;
    if (window.PokeLeagueSeason2.current()?.id !== id) {
      location.replace("./");
      return;
    }
    const token = ++request;
    let latest;
    try {
      latest = await readWaivers(id);
    } catch {
      latest = null; // A failed sync allows catalog browsing only.
    }
    if (token === request) update(latest);
  }

  form.onsubmit = event => event.preventDefault();
  form.oninput = render;
  for (const button of tiers) button.onclick = () => {
    selectTier(button.dataset.tier);
    render();
  };
  mega.onclick = () => {
    mega.setAttribute("aria-pressed", mega.getAttribute("aria-pressed") !== "true");
    render();
  };
  reset.onclick = event => {
    event.preventDefault();
    form.reset();
    selectTier("");
    mega.setAttribute("aria-pressed", "false");
    render();
    controls.query.focus({ preventScroll: true });
  };
  render();
  await refresh();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("focus", refresh);
  window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
  window.setInterval(refresh, 15000);
}
