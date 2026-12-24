import { loadPool, loadDex, readWaivers } from "./waiver-api.js";
import { buildIndex, search, openWindow, pickupOptions } from "./waiver-rules.js";
import { element, pokemonCard, enamel } from "./waiver-ui.js";
import { createPanel } from "./waiver-panel.js";
import { showDetails } from "./waiver-details.js";

const trainer = window.PokeLeagueSeason2.current();
const find = selector => document.querySelector(selector);
const form = find("#filters");
const grid = find("#grid");
const status = find("#window");
const count = find("#count");

// An optional sampler across the types and tiers. Ownership and search always
// apply first, then the rest of the available pool stays in points order.
const showcase = new Map([
  "charizard", "umbreon", "ninetalesalola", "gengar", "rillaboom", "pikachu",
  "garchomp", "azumarill", "typhlosionhisui", "beedrill", "ditto", "metagross",
  "heracross", "tyranitar", "dondozo", "decidueyehisui", "scizor", "avalugghisui",
].map((id, index) => [id, index]));

const theme = find("#theme");
function applyTheme(dark) {
  const choice = dark ? "dark" : "light";
  document.documentElement.dataset.theme = choice;
  theme.setAttribute("aria-pressed", String(dark));
  theme.title = dark ? "Switch to light mode" : "Switch to dark mode";
}
applyTheme(document.documentElement.dataset.theme === "dark");
theme.onclick = () => {
  applyTheme(theme.getAttribute("aria-pressed") !== "true");
  try {
    localStorage.setItem("pokeleague.season2.waivers.theme", document.documentElement.dataset.theme);
  } catch { /* The active tab still keeps the selected mode. */ }
};

if (!trainer) {
  location.replace("../");
} else {
  start().catch(error => {
    console.error(error);
    count.textContent = "Reload to retry";
    status.textContent = "Waiver Market unavailable";
  });
}

function windowMessage(state) {
  if (!state) return "Roster sync unavailable · Browsing the full pool";
  const { settings, allowance, serverTime } = state;
  const format = time => new Date(time).toLocaleString(undefined, {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
  });
  if (!settings.startAt) return "Pickups closed";
  if (Date.parse(serverTime) < Date.parse(settings.startAt)) return "Pickups open " + format(settings.startAt);
  if (!openWindow(state)) return "Pickups closed " + format(settings.endAt);
  const usage = state.managerConfigured ? allowance.used + "/" + allowance.limit + " weekly pickups used" : "View only";
  return "Open until " + format(settings.endAt) + " · " + usage;
}

function gridNavigation(event) {
  if (event.altKey || event.ctrlKey || event.metaKey || find("dialog[open]")) return;
  if (event.key === "/" && event.target !== form.elements.query) {
    event.preventDefault();
    form.elements.query.focus();
    return;
  }
  const current = event.target.closest(".pass");
  if (!current || !event.key.startsWith("Arrow")) return;
  const columns = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
  const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: columns, ArrowUp: -columns }[event.key];
  const next = grid.children[Array.from(grid.children).indexOf(current) + step];
  if (!next) return;
  event.preventDefault();
  next.querySelector("button").focus({ preventScroll: true });
  next.scrollIntoView({ block: "nearest" });
}

async function start() {
  const { id } = trainer;
  const [{ pool }, dex] = await Promise.all([loadPool(), loadDex()]);
  const index = buildIndex(pool, dex);
  const byId = new Map(pool.map(row => [row.id, row]));
  // Avoid rebuilding the printed SVG lettering on every keystroke. Keep
  // availability and transaction controls outside the cached presentation.
  const tickets = new Map();
  const controls = form.elements;
  const tiers = [...form.querySelectorAll("[data-tier]")];
  const mega = find("#mega");
  const reset = find("#reset");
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
  for (const button of tiers) {
    if (button.dataset.tier) button.insertAdjacentHTML("afterbegin", enamel(button.dataset.tier));
  }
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

  function inspect(row, pricing, initialForm) {
    showDetails(row, dex, pricing, initialForm);
    // Carry exact move searches into the Move Dex on the matching form.
    const term = controls.query.value.trim().toLowerCase();
    const move = term && dex.pokemon[initialForm].moves.find(name => name.toLowerCase() === term);
    if (!move) return;
    const searchMoves = find(".wd-filters input");
    searchMoves.value = move;
    searchMoves.dispatchEvent(new Event("input"));
    if (matchMedia("(max-width: 760px)").matches) find(".wd-tools").scrollIntoView({ block: "start" });
  }

  function render() {
    const filters = { ...Object.fromEntries(new FormData(form)), tier, mega: mega.getAttribute("aria-pressed") === "true" };
    const roster = state?.rosters[id] || [];
    const owned = new Set(Object.values(state?.rosters || {}).flat());
    const matches = search(index, filters, owned, roster);
    if (filters.sort === "mix") {
      const rank = item => showcase.get(item.row.id) ?? showcase.size;
      matches.sort((a, b) => rank(a) - rank(b));
    }
    reset.hidden = !tier && !filters.query && !filters.type && !filters.points && !filters.mega && filters.sort === "high";
    for (const select of form.querySelectorAll("select")) {
      select.parentElement.querySelector("span").textContent = select.selectedOptions[0].textContent;
      select.parentElement.classList.toggle("chosen", select.selectedIndex !== 0);
    }
    count.textContent = matches.length + (state ? " available" : " Pokémon");
    find("#empty").hidden = Boolean(matches.length);
    const cards = document.createDocumentFragment();
    const active = openWindow(state) && state.managerConfigured;
    for (const { row, pricing, initialForm } of matches) {
      const cached = tickets.get(row.id);
      let card = cached?.card;
      if (!cached || cached.pricing !== pricing || cached.initialForm !== initialForm) {
        card = pokemonCard(row, dex.pokemon[row.forms[0]], pricing, () => inspect(row, pricing, initialForm));
        tickets.set(row.id, { card, initialForm, pricing });
      }
      card.querySelector(".pickup")?.remove();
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
    if (state && !state.settings.startAt) status.append(element("span", "schedule", " · No window scheduled"));
    status.classList.toggle("extended", !state || Boolean(state.settings.startAt));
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

  // Measure the start of the list, since the sticky form moves while scrolling.
  const header = find(".season-header");
  const list = form.parentElement;
  const pinAt = () => list.offsetTop - header.offsetHeight;
  new ResizeObserver(() => {
    grid.style.setProperty("--filter-height", form.offsetHeight + "px");
  }).observe(form);

  function filterChanged() {
    render();
    const top = pinAt();
    if (window.scrollY > top) window.scrollTo(0, top);
  }

  function stick() {
    form.classList.toggle("pinned", window.scrollY >= pinAt() - 1);
  }
  window.addEventListener("scroll", stick, { passive: true });
  window.addEventListener("resize", stick);
  stick();
  document.addEventListener("keydown", gridNavigation);
  form.onsubmit = event => event.preventDefault();
  form.oninput = filterChanged;
  for (const button of tiers) button.onclick = () => {
    selectTier(button.dataset.tier);
    filterChanged();
  };
  mega.onclick = () => {
    mega.setAttribute("aria-pressed", mega.getAttribute("aria-pressed") !== "true");
    filterChanged();
  };
  form.onreset = () => {
    selectTier("");
    mega.setAttribute("aria-pressed", "false");
    // The browser restores native select and search values after this event.
    requestAnimationFrame(filterChanged);
    controls.query.focus({ preventScroll: true });
  };
  render();
  await refresh();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("focus", refresh);
  window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
  window.setInterval(refresh, 15000);
}
