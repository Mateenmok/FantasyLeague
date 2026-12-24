import { readWaivers, submitWaiver } from "./waiver-api.js";
import { openWindow, pickupOptions, price, total } from "./waiver-rules.js";
import { element, portrait } from "./waiver-ui.js";
import { showDetails } from "./waiver-details.js";

export function createPanel({ trainer, byId, dex, getState, onSuccess, refresh }) {
  const team = trainer.id;
  const panel = document.querySelector("#panel");
  const title = document.querySelector("#panel-title");
  const content = document.querySelector("#panel-content");
  const close = document.querySelector("#close");
  const name = id => byId.get(id)?.name ?? id;
  const sprite = row => portrait(dex.pokemon[row.forms[0]]);

  close.onclick = () => panel.close();
  panel.onclick = event => {
    if (event.target === panel && !close.disabled) panel.close();
  };
  panel.oncancel = event => {
    if (close.disabled) event.preventDefault();
  };
  panel.onclose = () => {
    if (!panel.open) content.replaceChildren();
  };

  function open(heading, ...children) {
    title.textContent = heading;
    content.replaceChildren(...children);
    if (!panel.open) panel.showModal();
    else close.focus();
    panel.scrollTop = 0;
  }

  function totals(state, roster, pickup = false) {
    const { settings, allowance } = state;
    const points = total(byId, roster);
    const used = allowance.used + Number(pickup);
    return `${roster.length}/${settings.rosterCap} slots · ${Number.isFinite(points) ? points : "—"}/${settings.pointCap} pts · ${used}/${allowance.limit} weekly pickups`;
  }

  function canDrop(state, id) {
    return openWindow(state) && state.managerConfigured && state.mascot !== id &&
      state.rosters[team].includes(id);
  }

  function showRoster() {
    const state = getState();
    if (!state) return;
    const roster = state.rosters[team];
    const summary = element("p", "", state.teams[team]);
    summary.append(element("small", "", totals(state, roster)));
    open("My roster", summary);
    if (!roster.length) content.append(element("p", "", "Your roster is empty."));

    const ordered = [...roster].sort((a, b) =>
      Number(b === state.mascot) - Number(a === state.mascot) ||
      price(byId.get(b), roster).points - price(byId.get(a), roster).points ||
      name(a).localeCompare(name(b)));
    for (const id of ordered) {
      const row = byId.get(id);
      const pricing = price(row, roster);
      const item = element("div", "roster-item");
      const details = element("button");
      details.setAttribute("aria-haspopup", "dialog");
      details.onclick = () => showDetails(row, dex, pricing);
      const label = element("span", "", row.name);
      const cost = pricing.points == null ? "Price pending" : `${pricing.points} pts`;
      label.append(element("small", "", id === state.mascot ? `${cost} · Mascot` : cost));
      details.append(sprite(row), label);
      item.append(details);
      if (canDrop(state, id)) {
        const drop = element("button", "warning", "Drop");
        drop.setAttribute("aria-label", "Drop " + row.name);
        drop.onclick = () => confirmMove(null, id);
        item.append(drop);
      }
      content.append(item);
    }
  }

  function showHistory() {
    const state = getState();
    if (!state) return;
    const list = element("div");
    const more = element("button", "more", "Load older transactions");
    const warning = element("small", "warning");
    warning.setAttribute("role", "alert");
    const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
    let before;

    function appendPage(page) {
      for (const move of page.transactions) {
        const item = element("div", "move-item");
        const row = byId.get(move.pokemon_slug);
        if (row) item.append(sprite(row));
        const label = element("span", "", `${page.teams[move.team_id]} ${move.action} ${name(move.pokemon_slug)}`);
        const source = move.source === "trade" ? "Trade" : "Waiver Market";
        label.append(element("small", "", `${source} · ${dateFormat.format(new Date(move.created_at))}`));
        item.append(label);
        list.append(item);
        before = move.id;
      }
      more.hidden = !page.hasMore;
    }

    more.onclick = async () => {
      more.disabled = true;
      warning.textContent = "";
      try {
        const page = await readWaivers(team, before);
        if (list.isConnected) appendPage(page);
      } catch {
        warning.textContent = "Couldn’t load older transactions. Try again.";
      } finally {
        more.disabled = false;
      }
    };
    appendPage(state);
    if (!state.transactions.length) list.append(element("p", "", "No Season 2 transactions yet."));
    open("Transaction log", list, warning, more);
  }

  function confirmMove(add, drop) {
    const state = getState();
    if (!state) return;
    const options = add ? pickupOptions(byId, state, team, add) : [];
    if (add ? !options.length : !canDrop(state, drop)) {
      open("Move unavailable", element("p", "", "Check the latest roster and waiver window."));
      return;
    }

    const roster = state.rosters[team];
    const form = element("form");
    const select = element("select");
    if (add && options.some(option => option.drop)) {
      const label = element("label", "", "Roster change");
      for (const option of options) {
        const text = option.drop ? "Drop " + name(option.drop) : "Keep all Pokémon";
        select.append(new Option(text, option.drop ?? ""));
      }
      label.append(select);
      form.append(label);
    }
    const summary = element("p");
    summary.setAttribute("aria-live", "polite");
    const label = element("label", "", "Private manager code");
    const code = element("input");
    code.type = "password";
    code.autocomplete = "one-time-code";
    code.required = true;
    label.append(code);
    const error = element("small", "warning");
    error.setAttribute("role", "alert");
    const submit = element("button", "action");
    submit.type = "submit";
    form.append(summary, label, error, submit);

    function preview() {
      if (add) drop = select.value || null;
      const result = roster.filter(id => id !== drop);
      if (add) result.push(add);
      const action = add && drop ? "swap" : add ? "pickup" : "drop";
      summary.textContent = add && drop ? `Replace ${name(drop)} with ${name(add)}?` :
        add ? `Add ${name(add)} to your roster?` : `Drop ${name(drop)} from your roster?`;
      summary.append(element("small", "", totals(state, result, Boolean(add))));
      submit.textContent = "Confirm " + action;
    }
    select.onchange = preview;
    preview();
    form.onsubmit = async event => {
      event.preventDefault();
      if (submit.disabled) return;
      const current = getState();
      if (!current || current.rosters[team].join() !== roster.join() ||
          (add ? !pickupOptions(byId, current, team, add).some(option => option.drop === drop) :
            !canDrop(current, drop))) {
        code.value = "";
        error.textContent = "Availability changed. Close this panel and review your roster.";
        submit.disabled = true;
        return;
      }
      error.textContent = "";
      close.disabled = submit.disabled = select.disabled = code.disabled = true;
      let updated;
      try {
        const request = submitWaiver(team, code.value, add, drop);
        code.value = "";
        updated = await request;
      } catch (failure) {
        error.textContent = failure.message || "Couldn’t confirm the move. Check your roster.";
        refresh();
        return;
      } finally {
        code.value = "";
        close.disabled = submit.disabled = select.disabled = code.disabled = false;
      }
      panel.close();
      onSuccess(updated, add && drop ? `Replaced ${name(drop)} with ${name(add)}.` :
        add ? `Added ${name(add)}.` : `Dropped ${name(drop)}.`);
    };
    open(add ? "Pick up " + name(add) : "Drop " + name(drop), form);
  }

  return { showRoster, showHistory, showPickup: row => confirmMove(row.id, null) };
}
