// Shows one page: a customer's live page (/name), a demo (/demo/id), the private link (/name#her-key),
// or the preview inside the editor (/page?edit or /page?try).
import { h, calm } from './designs/kit.js';
const DESIGNS = ['love', 'film', 'week', 'friend', 'vote'], TUNES = ['birthday', 'waltz', 'news', 'guitar'], root = document.querySelector('#page'), q = new URLSearchParams(location.search), inEditor = parent !== window && (q.has('edit') || q.has('try'));
const store = { get: k => { try { return localStorage.getItem('sc-' + slug + '-' + k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('sc-' + slug + '-' + k, v); } catch { /* private window */ } } };
const P = location.pathname.split('/').filter(Boolean), isDemo = /^\/demo\/\w+(\/[\w-]+)?$/.test(location.pathname), slug = decodeURIComponent((isDemo ? P[1] : P[0]) || ''), seg = decodeURIComponent((isDemo ? P[2] : P[1]) || '') || null;
const voter = (() => { try { let v = localStorage.getItem('sc-v'); if (!/^[0-9a-f-]{36}$/.test(v || '')) localStorage.setItem('sc-v', v = crypto.randomUUID()); return v; } catch { return crypto.randomUUID(); } })();
let toastT; const toast = m => { let t = document.querySelector('#toast'); if (!t) document.body.append(t = h('#toast', { role: 'status' })); t.textContent = m; requestAnimationFrame(() => t.classList.add('show')); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3200); };

// ---------- music: starts with the first tap, never by itself ----------
const sound = { a: null, src: '', set(s) { const src = s?.path ? SB.url + '/storage/v1/object/public/pages/' + s.path : TUNES.includes(s?.tune) ? `/tune-${s.tune}.mp3` : ''; if (src === this.src) return; this.src = src; this.a?.pause(); this.a = null; document.querySelector('#sound')?.remove(); if (!src) return; const a = this.a = new Audio(); a.preload = 'none'; a.src = src; a.loop = true; a.volume = .7;
    const b = h('button#sound', { type: 'button', 'aria-label': 'Music', 'aria-pressed': 'false', svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4Z" fill="currentColor"/><path class="wave" d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/><path class="cross" d="m16 9 5 6M21 9l-5 6"/></svg>' }); b.onclick = () => { if (a.paused) { this.off = false; a.play().catch(() => 0); } else { this.off = true; a.pause(); } }; a.onplay = () => b.setAttribute('aria-pressed', 'true'); a.onpause = () => b.setAttribute('aria-pressed', 'false'); document.body.append(b); },
  start() { if (this.a && !this.off) this.a.play().catch(() => 0); } };
document.addEventListener('visibilitychange', () => { if (!sound.a) return; if (document.hidden) { sound.was = !sound.a.paused; sound.a.pause(); } else if (sound.was) sound.start(); });

const css = async id => { const l = h('link', { rel: 'stylesheet', href: `/designs/${id}.css` }); await new Promise(r => { l.onload = l.onerror = r; document.head.append(l); }); };
const plain = (title, text, link, extra) => { document.title = title; root.replaceChildren(h('.plain', extra || '', h('h1', title), h('p', text), link && h('a', { href: '/', text: 'See Smile Creation' }))); };
const BOX = '<svg viewBox="0 0 150 150"><path d="M20 66h110v72H20Z" fill="#e4196b"/><path d="M12 44h126v26H12Z" fill="#ff5b9b"/><path d="M62 44h26v94H62Z" fill="#fff"/><path d="M75 42C52 6 18 14 28 34c6 10 30 10 47 8Zm0 0c23-36 57-28 47-8-6 10-30 10-47 8Z" fill="none" stroke="#fff" stroke-width="9"/></svg>';

const base = { edit: false, demo: false, her: false, votes: { a: [0, 0], b: [0, 0] }, mine: {}, notes: [], result: null, start: () => sound.start(), store, toast, now: () => Date.now() };
const extras = () => { document.body.classList.toggle('has-ticker', !!root.querySelector('.ticker')); };

async function demo(id) {
  if (!DESIGNS.includes(id)) return plain('No such design', 'It may have been renamed.', true);
  const m = await import(`./designs/${id}.js`); await css(id); document.body.classList.add('demo');
  const home = await rpc('sc_home').catch(() => null), min = home && Math.min(...home.plans.filter(p => (p.id === 'week') === (id === 'week')).map(p => p.price)), D = home?.designs.find(x => x.id === id); document.title = (D?.name || 'Demo') + ', Smile Creation';
  const mem = { a: [41, 6], b: [38, 9] }, api = { ...base, demo: true, seg, start: () => sound.start(), votes: mem, notes: [{ kind: 'wish', name: 'Neha', body: 'Saw him order "just water" and then finish my dosa.' }, { kind: 'wish', name: 'Imran', body: 'He still has my charger. Since 2023.' }, { kind: 'tip', name: 'Neha', body: 'Say it in the first five minutes. After that you will start talking about cricket.' }, { kind: 'tip', name: 'Vikram', body: 'Blue shirt. Not the other blue shirt.' }].map((n, i) => ({ id: i, ...n })), act: async () => ({ ok: true }) };
  sound.set({ tune: m.song }); m.render(root, { t: m.sample, off: [], theme: q.get('c') || m.themes[0][0] }, api); extras();
  document.body.classList.toggle('barred', !q.has('shot')); if (!q.has('shot')) document.body.append(h('#bar', h('a.back', { href: '/', text: 'All designs' }), h('a.make', { href: '/app#new/' + id, text: min ? `Make yours, from ₹${min}` : 'Make yours' })));
}

async function live() {
  const key = location.hash.match(/^#her-([0-9a-f]{18})$/)?.[1], own = JSON.parse(localStorage.getItem('sc-mine') || '[]').includes(slug);
  let r; try { r = key ? await rpc('sc_her', { p_slug: slug, p_key: key, p_voter: voter }) : await rpc('sc_page', { p_slug: slug, p_voter: voter, p_count: !own }); } catch { return root.replaceChildren(h('.plain', h('h1', 'Can\'t reach the page'), h('p', 'Check your internet, then try again.'), h('a', { href: location.href, onclick: e => { e.preventDefault(); location.reload(); }, text: 'Try again' }))); }
  if (r.state === 'none') return plain('Nothing here', 'Check the link again. One wrong letter is enough to miss it.', true);
  if (r.state === 'ended') return plain('This page has ended', 'It was open for a few days and has now been deleted, photos and all.', true);
  const skew = Date.parse(r.now) - Date.now();
  if (r.state === 'early') { const t = h('p.t', { role: 'timer' }), at = Date.parse(r.at), go = () => { const s = Math.ceil((at - Date.now() - skew) / 1000); if (s <= 0) return location.reload(); const d = Math.floor(s / 86400), p = n => String(n).padStart(2, '0'); t.textContent = (d ? d + (d === 1 ? ' day ' : ' days ') : '') + `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; }; plain('Not yet', `This opens on ${new Date(at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}. Come back then.`, false, h('.box', { svg: BOX })); root.firstChild.append(t); go(); setInterval(go, 1000); return; }
  if (!DESIGNS.includes(r.design)) return plain('Nothing here', 'Check the link again.', true);
  const m = await import(`./designs/${r.design}.js`); await css(r.design); sound.set(r.data.song);
  const act = async (p_do, p) => { const x = await rpc('sc_act', { p_slug: slug, p_voter: voter, p_do, p: { ...p, ...(key && { key }) } }); return x; };
  m.render(root, r.data, { ...base, her: !!key, seg, start: () => sound.start(), votes: r.votes, mine: r.mine, notes: r.notes, result: r.result, from: r.start, act, now: () => Date.now() + skew }); extras();
  document.body.append(h('footer#foot', h('span', 'Made with ', h('a', { href: '/', text: 'Smile Creation' })), h('button', { type: 'button', text: 'Report this page', onclick: () => { const t = h('textarea', { rows: 3, maxLength: 300, 'aria-label': 'What is wrong?', placeholder: 'What is wrong with it?' }), d = h('dialog#ask', h('h2', 'Report this page'), h('p', 'Fake page, someone\'s photo without permission, asking for money by lying: tell us and we will look at it.'), t, h('div', h('button', { type: 'button', text: 'Send report', onclick: async () => { if (!t.value.trim()) return t.focus(); const r = await act('report', { why: t.value.trim() }).catch(() => ({ error: 1 })); d.close(); toast(r.error ? 'That didn\'t send. Try again later.' : 'Sent. We will look at it.'); } }), h('button', { type: 'button', text: 'Cancel', onclick: () => d.close() }))); d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); } })));
}

// ---------- preview inside the editor: the parent page sends the data ----------
function editor() {
  const edit = q.has('edit'); let m, cur; document.body.classList.toggle('edit', edit);
  addEventListener('message', async e => {
    if (e.origin !== location.origin || e.source !== parent || !e.data?.sc) return;
    const { design, data, at, k } = e.data; if (!DESIGNS.includes(design)) return;
    if (cur !== design) { cur = design; m = await import(`./designs/${design}.js`); await css(design); }
    const y = scrollY; m.render(root, data, { ...base, edit, demo: false, seg: null, act: async () => ({ ok: true }), now: () => Date.now() + (design === 'week' ? 366 * 864e5 : 0), notes: edit ? [] : base.notes }); extras(); scrollTo({ top: y, behavior: 'instant' });
    if (!edit) sound.set(data.song);
    if (at) { const x = k && [...root.querySelectorAll('[data-k]')].find(y => y.dataset.k === k && y.offsetParent) || root.querySelector(`[data-part="${at}"]`); if (x) { const r = x.getBoundingClientRect(); if (r.bottom < 60 || r.top > innerHeight - 70) x.scrollIntoView({ block: x.dataset.k ? 'center' : 'start', behavior: calm ? 'auto' : 'smooth' }); } }
  });
  if (edit) { const cap = e => { const k = e.target.closest('[data-k]')?.dataset.k, p = e.target.closest('[data-part]')?.dataset.part; e.preventDefault(); e.stopPropagation(); if (e.type === 'click' && (k || p)) parent.postMessage({ sc: 'pick', k, part: p }, location.origin); }; for (const t of ['click', 'submit']) addEventListener(t, cap, true); addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('[data-k]')) cap(Object.assign(e, {})); }, true); root.addEventListener('focusin', e => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.target.blur(); }); }
  parent.postMessage({ sc: 'ready' }, location.origin);
}
if (inEditor) editor(); else if (isDemo) demo(slug); else live();
