// Supabase Auth over plain fetch. Customers stay logged in on their phone; the owner's login lasts only as long as the tab.
window.auth = (() => {
  const K = 'sc-r', OWNER = 'sachi26698@gmail.com', now = () => Date.now() / 1000, get = () => sessionStorage.getItem(K) || localStorage.getItem(K);
  let s = null, going = null, email = '';
  const api = async (path, { method = 'POST', body, token } = {}) => {
    const r = await fetch(SB.url + '/auth/v1/' + path, { method, headers: { apikey: SB.key, ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
    const d = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error('auth'), { code: r.status === 429 ? 'rate' : d.error_code || d.code || r.status }); return d;
  };
  const drop = () => { s = null; sessionStorage.removeItem(K); localStorage.removeItem(K); };
  const keep = d => { s = { a: d.access_token, r: d.refresh_token, exp: now() + (+d.expires_in || 3600) }; email = d.user?.email || email; const own = email.toLowerCase() === OWNER || window.OWNER_ONLY; (own ? sessionStorage : localStorage).setItem(K, s.r); if (own) localStorage.removeItem(K); return d; };
  const token = async () => {
    if (s && s.exp - now() > 60) return s.a; const r = get(); if (!r) return null;
    going ||= api('token?grant_type=refresh_token', { body: { refresh_token: r } }).then(keep).catch(e => { if (e.code && e.code !== 'rate') drop(); throw e; }).finally(() => going = null);
    try { await going; return s.a; } catch (e) { if (e.code) return null; throw e; }
  };
  return {
    token, drop, has: () => !!get(),
    login: async (email, password) => keep(await api('token?grant_type=password', { body: { email, password } })),
    signup: async (email, password) => keep(await api('signup', { body: { email, password } })),
    fromLink: h => { email = ''; return keep(h); },
    sendLink: (email, path) => api('recover?redirect_to=' + encodeURIComponent(location.origin + path), { body: { email } }),
    setPassword: async password => api('user', { method: 'PUT', body: { password }, token: await token() }),
    me: async () => api('user', { method: 'GET', token: await token() }),
    logout: async () => { const t = await token().catch(() => null); if (t) await api('logout?scope=local', { token: t }).catch(() => 0); drop(); },
    checkCode: async (id, code) => { const t = await token(), c = await api(`factors/${id}/challenge`, { body: {}, token: t }); keep(await api(`factors/${id}/verify`, { body: { challenge_id: c.id, code }, token: t })); },
  };
})();
// A function call with the login attached. A stale login is refreshed once.
window.call = async (fn, args) => { const t = await auth.token(); if (!t) throw Object.assign(new Error('login'), { login: true }); try { return await rpc(fn, args, t); } catch (e) { if (e.status === 401 || /"login"/.test(e.body || '')) throw Object.assign(new Error('login'), { login: true }); throw e; } };
window.store = async (method, bucket, name, blob) => { const t = await auth.token(), r = await fetch(`${SB.url}/storage/v1/object/${method === 'GET' ? 'authenticated/' : ''}${bucket}/${name}`, { method, headers: { apikey: SB.key, authorization: 'Bearer ' + t, ...(blob && { 'content-type': blob.type }) }, body: blob }); if (!r.ok) throw new Error('store ' + r.status); return method === 'GET' ? r.blob() : null; };
