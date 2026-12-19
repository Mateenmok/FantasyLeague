export function price(row, roster) {
  return row.conditional && roster.includes(row.conditional.with) ? row.conditional : row;
}

export function total(byId, roster) {
  return roster.reduce((sum, id) => sum + (price(byId.get(id), roster).points ?? Infinity), 0);
}

export function openWindow(snapshot) {
  if (!snapshot) return false;
  const { startAt, endAt } = snapshot.settings;
  const now = Date.parse(snapshot.serverTime);
  return now >= Date.parse(startAt) && now <= Date.parse(endAt);
}

// Reprice the complete team for each swap. Adding or dropping Tatsugiri can
// change the cost of a Pokémon already on the roster.
export function pickupOptions(byId, snapshot, team, add) {
  const { allowance, settings, mascot, rosters } = snapshot;
  if (!openWindow(snapshot) || !snapshot.managerConfigured || allowance.used >= allowance.limit ||
      Object.values(rosters).some(ids => ids.includes(add))) return [];
  const roster = rosters[team];
  const choices = [null, ...roster.filter(id => id !== mascot)];
  return choices.flatMap(drop => {
    const result = [...roster.filter(id => id !== drop), add];
    const points = total(byId, result);
    return points <= settings.pointCap && result.length <= settings.rosterCap ? [{ drop, points }] : [];
  });
}

const clean = text => text.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, " ").trim();

export function buildIndex(pool, dex) {
  return pool.map(row => {
    const ids = [...row.forms, ...row.megaForms];
    const forms = ids.map(id => dex.pokemon[id]);
    const rates = row.conditional ? [row, row.conditional] : [row];
    const terms = clean([row.name, ...row.aliases, ...rates.map(r => r.tier),
      ...forms.flatMap(p => [p.name, ...p.types]), row.megaForms.length ? "mega evolution" : ""].join(" "));
    const phrases = forms.map(p => [...p.moves, ...p.abilities].map(clean));
    const names = forms.map(p => clean(p.name));
    return { row, ids, rates, terms, phrases, names, types: forms[0].types };
  });
}

export function search(index, filters, owned, roster) {
  const query = clean(filters.query);
  const words = query.split(" ");
  const matches = [];
  for (const { row, ids, rates, terms, phrases, names, types } of index) {
    if (owned.has(row.id) || (filters.mega && !row.megaForms.length)) continue;
    if (filters.type && !types.includes(filters.type)) continue;
    const matchingRates = rates.filter(r => (!filters.tier || r.tier === filters.tier) &&
      (!filters.points || r.points === Number(filters.points)));
    if (!matchingRates.length) continue;
    // Keep ability and move phrases together. "Fake Tears" + "Work Out" isn't "Fake Out".
    let form = -1;
    if (query && !words.every(word => {
      if (/^\d+$/.test(word)) return matchingRates.some(r => r.points === Number(word));
      return terms.includes(word) || ["pts", "points", "pt", "point"].includes(word);
    })) {
      form = phrases.findIndex(names => names.some(name => name.includes(query)));
      if (form < 0) continue;
    } else if (query && ids.length > 1) {
      form = names.findIndex(name => words.every(word => name.includes(word)));
      if (form < 0) form = phrases.findIndex(group => group.includes(query));
    }
    const pricing = matchingRates.length === 1 ? matchingRates[0] : price(row, roster);
    matches.push({ row, initialForm: ids[Math.max(0, form)], pricing });
  }
  return matches.sort((a, b) => {
    const diff = b.pricing.points - a.pricing.points;
    if (filters.sort === "dex") return a.row.dex - b.row.dex || a.row.name.localeCompare(b.row.name);
    if (diff && filters.sort !== "name") return filters.sort === "low" ? -diff : diff;
    return a.row.name.localeCompare(b.row.name, "en");
  });
}
