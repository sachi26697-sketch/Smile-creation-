// Public connection details. The key is a publishable key and is safe in the browser: every table is closed, only the listed functions answer.
window.SB = { url: 'https://jyadicppfrxmilozpsoo.supabase.co', key: 'sb_publishable_RUH0YKg5bmr8ETlMrrAoyA_wpDj7lBP' };
window.rpc = async (fn, args = {}, token) => {
  const r = await fetch(SB.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: SB.key, 'content-type': 'application/json', ...(token && { authorization: 'Bearer ' + token }) }, body: JSON.stringify(args) });
  if (!r.ok) throw Object.assign(new Error(fn + ' ' + r.status), { status: r.status, body: await r.text().catch(() => '') });
  return r.json();
};
