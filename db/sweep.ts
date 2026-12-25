// Removes the photos, songs and receipts of pages that are gone. The database decides which pages those are,
// so calling this without a reason does nothing.
const U = Deno.env.get('SUPABASE_URL')!, K = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const api = async (path: string, method: string, body: unknown) => {
  const r = await fetch(U + path, { method, headers: { apikey: K, authorization: 'Bearer ' + K, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(path + ' ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return r.json();
};
Deno.serve(async () => {
  try {
    const pages: string[] = await api('/rest/v1/rpc/sc_trash', 'POST', {});
    let files = 0;
    for (const id of pages) {
      for (const bucket of ['pages', 'receipts']) {
        const list = await api('/storage/v1/object/list/' + bucket, 'POST', { prefix: id, limit: 100 });
        if (list.length) { await api('/storage/v1/object/' + bucket, 'DELETE', { prefixes: list.map((f: { name: string }) => id + '/' + f.name) }); files += list.length; }
      }
      await api('/rest/v1/rpc/sc_trash', 'POST', { p_done: id });
    }
    return Response.json({ pages: pages.length, files });
  } catch (e) { console.error(e); return Response.json({ error: 'failed' }, { status: 500 }); }
});
