// Season 2 credentials are scoped to this tab and never enter a URL.
(() => {
  const key = 'pokeleague.prospera.gm.v1';
  const endpoint = 'https://cgvxehwqoviihxndupoj.supabase.co/rest/v1/rpc/';

  function session(corporation) {
    try {
      if (sessionStorage.getItem('pokeleague.companyTown') !== 'SEASON2') return null;
      const gm = JSON.parse(sessionStorage.getItem(key));
      return gm?.corporation === corporation && gm.code ? gm : null;
    } catch { return null; }
  }

  async function request(name, gm, extra) {
    const response = await fetch(endpoint + name, {
      method: 'POST',
      headers: { apikey: 'sb_publishable_pB_pv3N_-EXLhXBp6OXpkA_U14NjoJu', 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_corporation: gm.corporation, p_code: gm.code, ...extra }),
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    }).catch(() => { throw new Error('Could not reach GM profiles. Check your connection and try again.'); });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (error.code === '42501') throw Object.assign(new Error('That code does not match this corporation.'), { code: error.code });
      if (error.code === '40001') throw new Error('This profile changed in another session. Reload before saving.');
      throw new Error('GM profiles are temporarily unavailable. Please try again.');
    }
    return response.json();
  }

  window.ProsperaGM = {
    session,
    profile(gm, appearance, revision) {
      return request('prospera_gm_profile', gm, { p_appearance: appearance, p_revision: revision });
    },
    district(gm) { return request('prospera_district', gm, {}); },
    signIn(gm) { sessionStorage.setItem(key, JSON.stringify(gm)); },
    signOut() { sessionStorage.removeItem(key); },
  };
})();
