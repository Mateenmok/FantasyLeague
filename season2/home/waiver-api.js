// Only the Season 2 RPCs can access these rosters. The publishable key and
// public trainer selection do not authorize a manager transaction.
const endpoint = "https://cgvxehwqoviihxndupoj.supabase.co/rest/v1/rpc/";
const headers = {
  apikey: "sb_publishable_pB_pv3N_-EXLhXBp6OXpkA_U14NjoJu",
  "Content-Type": "application/json",
};

async function rpc(name, body) {
  const response = await fetch(endpoint + name, {
    method: "POST", headers, body: JSON.stringify(body),
    cache: "no-store", signal: AbortSignal.timeout(12000),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.code === "P0001" ? result.message : "Waiver service unavailable.");
  return result;
}

export function readWaivers(team, before = null) {
  return rpc("read_season2_waivers", { p_team_id: team, p_before: before, p_limit: 30 });
}

export function submitWaiver(team, code, add, drop) {
  return rpc("submit_season2_waiver", {
    p_team_id: team, p_manager_code: code, p_add_slug: add, p_drop_slug: drop,
  });
}

async function loadData(file) {
  const response = await fetch("./data/" + file);
  if (!response.ok) throw new Error("Couldn’t load Season 2 Pokémon.");
  return response.json();
}

export const loadPool = () => loadData("waivers.json");
export const loadDex = () => loadData("waiver-details.json");
