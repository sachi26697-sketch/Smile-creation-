// Shared by every design: small DOM helpers, confetti, photos and the write-back box.
// Text always goes in with textContent, never as HTML, so nothing a customer types can run as code.
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// FNV-1a, 32-bit: tiny and synchronous. The gate code is a surprise, not a vault — see the editor copy.
export function hashGate(s) { const str = String(s); let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0'); }
export const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 60) : ms));
export const rnd = (a, b) => a + Math.random() * (b - a);
export function h(sel, props, ...kids) {
  const [, tag, rest] = sel.match(/^([a-z0-9]*)(.*)$/i), e = document.createElement(tag || 'div');
  for (const m of rest.matchAll(/([.#])([\w-]+)/g)) m[1] === '.' ? e.classList.add(m[2]) : e.id = m[2];
  if (props && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'k') e.dataset.k = v; else if (k === 'text') e.textContent = v; else if (k === 'svg') e.innerHTML = v; // svg: only our own drawings
    else if (k === 'css') for (const [p, x] of Object.entries(v)) e.style.setProperty(p, x);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat(9).filter(x => x != null && x !== false)); return e;
}
export const fill = (s, t) => String(s ?? '').replace(/\{(to|from)\}/g, (_, k) => t[k] || '');
const PATH = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|mp3)$/;
export const file = p => PATH.test(p) ? SB.url + '/storage/v1/object/public/pages/' + p : /^img:[\w-]+$/.test(p) ? '/img/' + p.slice(4) + (/^img:(boy|gift)/.test(p) ? '.jpg' : '.webp') : '';
export const isSample = p => /^img:(love|friend|boy)/.test(p); // demo people: shown in the demo and the editor, never on a customer's live page

export function tools(d, api) {
  const t = d.t, on = id => !(d.off || []).includes(id);
  const val = k => fill(t[k], t);
  const tx = (sel, k, props) => h(sel, { k, text: val(k), ...props });
  const list = k => (Array.isArray(t[k]) ? t[k] : []).map(x => typeof x === 'string' ? fill(x, t) : Array.isArray(x) ? x.map(y => fill(y, t)) : x).filter(x => Array.isArray(x) ? x.some(Boolean) : x);
  const pics = k => (Array.isArray(t[k]) ? t[k] : []).filter(p => p && file(p.src) && (api.edit || api.demo || !isSample(p.src))).map(p => ({ src: file(p.src), cap: fill(p.cap, t), sample: isSample(p.src), pos: +p.pos >= 0 && p.pos != null ? +p.pos : null }));
  const img = (p, cls, props) => h('img' + (cls || ''), { src: p.src, alt: p.cap || '', loading: 'lazy', decoding: 'async', draggable: false, ...(p.pos != null && { css: { 'object-position': `${p.pos}% ${p.pos}%` } }), ...props });
  const show = (e, f) => { [...e.children].forEach((c, i) => c.style.setProperty('--d', (i * 90) + 'ms')); if (api.edit || calm || !('IntersectionObserver' in window)) { e.classList.add('in'); f?.(); return e; }
    new IntersectionObserver((es, o) => { if (es.some(x => x.isIntersecting)) { o.disconnect(); e.classList.add('in'); f?.(); } }, { threshold: .18, rootMargin: '0px 0px -6% 0px' }).observe(e); return e; };
  const part = (id, sel, ...kids) => { const e = h(sel, ...kids); e.dataset.part = id; return on(id) || api.edit && on(id) ? show(e) : null; };
  return { t, on, val, tx, list, pics, img, show, part };
}

// ---------- confetti, petals, hearts ----------
let cv, cx, bits = [], raf, last;
const PATHS = {
  heart: new Path2D('M0 -3C-2 -9 -11 -8 -10 -1C-9 5 -2 8 0 11C2 8 9 5 10 -1C11 -8 2 -9 0 -3Z'),
  petal: new Path2D('M0 -10C8 -8 9 4 0 10C-9 4 -8 -8 0 -10Z'),
  rect: new Path2D('M-4 -7H4V7H-4Z'), dot: new Path2D('M4 0A4 4 0 1 1 -4 0A4 4 0 1 1 4 0Z'),
};
function draw(now) {
  const dt = Math.min((now - (last || now)) / 1000, .05), D = Math.min(devicePixelRatio || 1, 2); last = now;
  if (cv.width !== innerWidth * D) { cv.width = innerWidth * D; cv.height = innerHeight * D; }
  cx.setTransform(D, 0, 0, D, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter(b => (b.life -= dt) > 0 && b.y < innerHeight + 40);
  for (const b of bits) {
    b.vy += b.g * dt; b.vx *= 1 - b.drag * dt; if (b.vy > b.max) b.vy = b.max; b.x += (b.vx + Math.sin(now / 500 + b.p) * b.sway) * dt; b.y += b.vy * dt; b.r += b.vr * dt;
    cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r); cx.scale(b.s, b.s * (b.flat ? .3 + .7 * Math.abs(Math.sin(now / 260 + b.p)) : 1)); cx.globalAlpha = Math.min(1, b.life * 2); cx.fillStyle = b.c; cx.fill(PATHS[b.shape]); cx.restore();
  }
  raf = bits.length ? requestAnimationFrame(draw) : (cx.clearRect(0, 0, innerWidth, innerHeight), last = 0);
}
const add = b => { if (!cv) { cv = h('canvas.fx', { 'aria-hidden': 'true' }); document.body.append(cv); cx = cv.getContext('2d'); } bits.push(b); if (bits.length > 500) bits.splice(0, bits.length - 500); if (!raf) raf = requestAnimationFrame(draw); };
const pick = a => a[Math.random() * a.length | 0];
export function burst(at, { n = 40, colors, shapes = ['rect'], power = 1, size = 1 } = {}) {
  if (calm) return; const r = at?.getBoundingClientRect ? at.getBoundingClientRect() : { x: at.x, y: at.y, width: 0, height: 0 }, x = r.x + r.width / 2, y = r.y + r.height / 2;
  for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), v = rnd(90, 420) * power; add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 180 * power, g: 520, max: 420, drag: 1.6, sway: 20, r: rnd(0, 6), vr: rnd(-5, 5), s: rnd(.7, 1.4) * size, p: rnd(0, 6), c: pick(colors), shape: pick(shapes), flat: 1, life: rnd(1.2, 2.4) }); }
}
export function rain({ n = 120, secs = 3, colors, shapes = ['rect'], size = 1 } = {}) {
  if (calm) return; for (let i = 0; i < n; i++) setTimeout(() => add({ x: rnd(0, innerWidth), y: -20, vx: rnd(-20, 20), vy: rnd(60, 160), g: 40, max: rnd(120, 230), drag: .1, sway: 46, r: rnd(0, 6), vr: rnd(-3, 3), s: rnd(.8, 1.5) * size, p: rnd(0, 6), c: pick(colors), shape: pick(shapes), flat: 1, life: 9 }), i / n * secs * 1000);
}

// Press and hold. Progress stays when the finger lifts, so nobody has to start over.
export function hold(btn, ms, step, done) {
  let t0 = 0, got = 0, r, fin = false;
  const tick = now => { if (!t0) return; got += now - t0; t0 = now; const p = Math.min(1, got / ms); btn.style.setProperty('--p', p); step?.(p); if (p >= 1) { fin = true; t0 = 0; btn.classList.remove('held'); done(); } else r = requestAnimationFrame(tick); };
  const down = e => { if (fin || t0) return; e.preventDefault?.(); btn.classList.add('held'); t0 = performance.now(); r = requestAnimationFrame(tick); };
  const up = () => { t0 = 0; cancelAnimationFrame(r); btn.classList.remove('held'); };
  btn.addEventListener('pointerdown', e => { btn.setPointerCapture?.(e.pointerId); down(e); }); for (const n of ['pointerup', 'pointercancel']) btn.addEventListener(n, up);
  btn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) down(e); } }); btn.addEventListener('keyup', up); btn.addEventListener('blur', up);
  btn.addEventListener('contextmenu', e => e.preventDefault());
}

// A stack of photos: drag or tap the top one away and the next one comes up.
export function stack(els) {
  const box = h('.stack'); els.forEach((e, i) => { e.style.setProperty('--tilt', [-4, 3, -2, 5, -3, 2][i % 6] + 'deg'); box.append(e); });
  const order = [...els]; const set = () => order.forEach((e, i) => { e.style.zIndex = order.length - i; e.style.setProperty('--i', Math.min(i, 3)); e.classList.toggle('top', !i); e.inert = !!i; });
  let sx = 0, dx = 0, on = null;
  const next = dir => { const e = order.shift(); e.style.setProperty('--dx', dir * 130 + '%'); e.classList.add('gone'); setTimeout(() => { order.push(e); e.classList.remove('gone'); e.style.setProperty('--dx', '0px'); set(); }, calm ? 0 : 300); };
  box.addEventListener('pointerdown', e => { if (order.length < 2) return; on = order[0]; sx = e.clientX; dx = 0; on.classList.add('drag'); });
  addEventListener('pointermove', e => { if (!on) return; dx = e.clientX - sx; on.style.setProperty('--dx', dx + 'px'); });
  const up = () => { if (!on) return; const e = on; on = null; e.classList.remove('drag'); if (Math.abs(dx) > 60) next(Math.sign(dx)); else if (Math.abs(dx) < 6) next(1); else e.style.setProperty('--dx', '0px'); };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', () => { on?.classList.remove('drag'); on?.style.setProperty('--dx', '0px'); on = null; });
  box.tabIndex = 0; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Photos. Press the right arrow for the next one.'); box.addEventListener('keydown', e => { if (order.length > 1 && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) next(e.key === 'ArrowRight' ? 1 : -1); });
  set(); return box;
}

const WHY = { rude: 'That has a word we don\'t allow. Please change it.', link: 'Links, phone numbers and UPI IDs can\'t go here.', slow: 'That\'s a lot of messages. Try again in an hour.', bad: 'Please fill in both boxes.', none: 'This page is no longer open.' };
// A small form that sends a message to the page's owner. fields: name (optional) and text.
export function form({ api, kind, ask, name, button, thanks, max = 400, extra }) {
  const n = name && h('input', { type: 'text', maxLength: 30, placeholder: name, 'aria-label': name, autocomplete: 'given-name' }), b = h('textarea', { rows: 3, maxLength: max, placeholder: ask, 'aria-label': ask }), msg = h('p.said', { role: 'status' }), go = h('button.go', { type: 'submit', text: button });
  return h('form.write', { onsubmit: async e => {
    e.preventDefault(); if (!b.value.trim() || n && n.value.trim().length < 2) { msg.textContent = WHY.bad; (n && n.value.trim().length < 2 ? n : b).focus(); return; }
    go.disabled = true; const r = await api.act('note', { kind, name: n?.value.trim() || '', body: b.value.trim(), ...extra?.() }).catch(() => ({ error: 'net' })); go.disabled = false;
    if (r.error) { msg.textContent = WHY[r.error] || 'That didn\'t send. Check your internet and try again.'; return; }
    b.value = ''; msg.textContent = thanks; burst(go, { n: 24, colors: ['#ff4f7b', '#ffc629', '#fff'], shapes: ['heart', 'dot'] });
  } }, n, b, go, msg);
}
// "No" that hops away a few times, then stays. It must always be possible to say no.
export function shy(btn, times = 4) {
  let n = 0; const hop = e => { if (n >= times) return; e.preventDefault(); e.stopPropagation(); n++; const w = btn.offsetWidth, x = n >= times ? 0 : rnd(30, Math.min(innerWidth * .42, 170)) * (n % 2 ? 1 : -1), y = n >= times ? 0 : rnd(-90, 60); btn.style.translate = `${Math.max(-innerWidth / 2 + w / 2, Math.min(innerWidth / 2 - w / 2, x))}px ${y}px`; };
  btn.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hop(e); }); btn.addEventListener('pointerdown', hop); let block = 0; btn.addEventListener('pointerdown', () => block = n < times ? 1 : 0, true);
  btn.addEventListener('click', e => { if (e.detail && block) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
export const lock = v => document.documentElement.classList.toggle('locked', v);
export const when = (iso, o) => new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', ...o });
// The fields every page has.
export const names = (to = 'Their name', from = 'Your name') => [{ k: 'to', label: to, max: 24 }, { k: 'from', label: from, max: 24 }];
