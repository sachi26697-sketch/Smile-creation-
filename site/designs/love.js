// "Midnight cake": a dark room, candles to light and blow out, then the lights come on.
// The room is an entry gate: locked with a code the owner sets, it opens on the right code,
// then the candles light, the room wakes, and everything reveals slowly — photos, balloons,
// letter, gifts, and a gift unboxing finale.
import { h, tools, hold, stack, form, burst, rain, wait, lock, names, calm, hashGate } from './kit.js';
export const id = 'love';
export const themes = [['strawberry', 'Strawberry', '#ffc9d3'], ['blueberry', 'Blueberry', '#cbdcff'], ['mango', 'Mango', '#ffd66b'], ['mint', 'Mint', '#bdeed9']];
export const song = 'birthday';
export const parts = [
  { id: 'start', name: 'Cake', must: 1, fields: [...names('Their name'), { k: 'open', label: 'First line in the dark', max: 90 }, { k: 'wish', label: 'Line when the candles are lit', max: 90 }, { k: 'candles', label: 'Candles', type: 'number', min: 1, max: 9 }, { k: 'age', label: 'Number on the cake (optional)', max: 3 }, { k: 'gate', label: 'Entry gate code', type: 'code', max: 6 }] },
  { id: 'hello', name: 'Birthday message', must: 1, fields: [{ k: 'title', label: 'Big line', max: 60 }, { k: 'hello', label: 'Message', type: 'area', max: 500 }] },
  { id: 'photos', name: 'Photos', fields: [{ k: 'photosT', label: 'Heading', max: 60 }, { k: 'photos', label: 'Photos', type: 'photos', max: 8, ratio: .8 }] },
  { id: 'why', name: 'Balloons', fields: [{ k: 'whyT', label: 'Heading', max: 70 }, { k: 'why', label: 'A line inside each balloon', type: 'list', max: 8, len: 110 }] },
  { id: 'letter', name: 'Letter', fields: [{ k: 'letterT', label: 'On the envelope', max: 40 }, { k: 'letter', label: 'Letter', type: 'area', max: 1800 }] },
  { id: 'gifts', name: 'Gifts', fields: [{ k: 'giftsT', label: 'Heading', max: 60 }, { k: 'gifts', label: 'Each gift is good for', type: 'list', max: 6, len: 70 }] },
  { id: 'reply', name: 'Write back', fields: [{ k: 'replyT', label: 'Heading', max: 60 }, { k: 'replyP', label: 'Text', max: 140 }] },
];
export const sample = { to: 'Riya', from: 'Aman', open: 'Someone hid a cake in this room.', wish: 'Close your eyes, {to}. Make a wish.', candles: 5, age: '', gate: '',
  title: 'Happy birthday, {to}', hello: 'You turn a year older today and somehow you still steal my fries. I would not change one thing.\n\nKeep scrolling. I made you a few more things.',
  photosT: 'Proof that you light up every room', photos: [{ src: 'img:love-1', cap: 'You, one bite before I lost my half' }, { src: 'img:love-2', cap: 'Goa, wind 1, hair 0' }, { src: 'img:love-3', cap: 'It rained and you danced anyway' }],
  whyT: 'Pop them. There is something in each one.', why: ['The way you say "five minutes" and mean forty.', 'You remember every waiter\'s name.', 'Your laugh reaches the next room before you do.', 'You make my mom happier than I do.', 'You sing the wrong words with full confidence.', 'Home is wherever you leave your charger.'],
  letterT: 'For you, after the cake', letter: 'Dear {to},\n\nI had a whole speech ready and then you smiled at something on your phone and I forgot all of it.\n\nSo here is the short version. You make ordinary days feel like the good part of a film. Thank you for every late night call, every fight over the AC, and every time you stayed.\n\nHappy birthday. I am very lucky.\n\nYours,\n{from}',
  giftsT: 'Claim them. One last thing is waiting.', gifts: ['One long drive, your playlist', 'One movie, zero complaints from me', 'One full day without my phone', 'One "you were right"'],
  replyT: 'Your turn', replyP: 'Write something back. Only {from} will see it.' };

const C = { strawberry: ['#ff7f9c', '#ffd2dc', '#d81e4a'], blueberry: ['#7c9cf5', '#dbe6ff', '#2f4fd0'], mango: ['#ff9d2e', '#ffe7ad', '#c74a00'], mint: ['#3fbf95', '#d8f7ea', '#0b7a58'] };
const balloon = c => `<svg viewBox="0 0 120 170" aria-hidden="true"><path d="M60 128q-10 18 2 40" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"/><path d="M60 4c34 0 52 26 52 56 0 34-28 62-46 68l5 9H49l5-9C36 122 8 94 8 60 8 30 26 4 60 4Z" fill="${c}"/><path d="M34 26C24 36 21 48 22 60" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".65"/></svg>`;
const padlock = `<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="10" y="21" width="28" height="21" rx="6" fill="currentColor"/><path d="M17 21v-6.5a7 7 0 0 1 14 0V21" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/><circle cx="24" cy="31" r="4.2" fill="#ffd66b"/><rect x="22.2" y="33.2" width="3.6" height="6.5" rx="1.8" fill="#ffd66b"/></svg>`;
const giftBox = c => `<svg viewBox="0 0 300 280" aria-hidden="true">
 <ellipse cx="150" cy="250" rx="112" ry="13" fill="#00000038"/>
 <rect x="42" y="96" width="216" height="136" rx="11" fill="${c[1]}"/>
 <rect class="rh" x="42" y="146" width="216" height="30" fill="#ffc629"/>
 <rect class="rv" x="126" y="96" width="48" height="136" fill="#ffc629"/>
 <g class="lid"><rect x="28" y="62" width="244" height="38" rx="13" fill="${c[0]}"/><rect x="126" y="62" width="48" height="38" fill="#ffc629"/></g>
 <g class="bow" transform="translate(150 58)">
  <path d="M0 0C-42 -38 -90 -22 -84 9  C-77 32 -26 28 0 0Z" fill="#ffc629"/>
  <path d="M0 0C42 -38 90 -22 84 9  C77 32 26 28 0 0Z" fill="#ffc629"/>
  <circle r="10" fill="#f0a500"/>
 </g></svg>`;
function cake(n, age, name, c) {
  const xs = Array.from({ length: n }, (_, i) => 160 + (i - (n - 1) / 2) * Math.min(30, 170 / n)), wax = ['#ffe36e', '#8fd6ff', '#ff9db4', '#b9f0c2'];
  const drip = 'M58 150V138c0-14 46-24 102-24s102 10 102 24v12c0 10-13 10-13 0-0 -7-13-7-13 1v18c0 11-16 11-16 0v-10c0-8-14-8-14 0v6c0 10-15 10-15 0v-8c0-8-15-8-15 0v22c0 11-17 11-17 0v-20c0-8-14-8-14 0v8c0 10-15 10-15 0v-10c0-8-14-8-14 0v14c0 11-17 11-17 0v-22c0-8-12-8-12 0 0 10-23 10-23-1Z';
  const e = h('.cake', { svg: `<svg viewBox="0 0 320 330" role="img" aria-label="Birthday cake with ${n} candles"><ellipse cx="160" cy="300" rx="150" ry="20" fill="#00000030"/><path d="M14 286h292c0 14-60 24-146 24S14 300 14 286Z" fill="#fff" opacity=".92"/><ellipse cx="160" cy="286" rx="146" ry="16" fill="#e9eaf6"/>
    <path d="M34 204c0-14 56-24 126-24s126 10 126 24v76c0 12-56 20-126 20S34 292 34 280Z" fill="${c[0]}"/><path d="M34 228c40 15 212 15 252 0v40c-40 15-212 15-252 0Z" fill="#fff" opacity=".85"/><ellipse cx="160" cy="204" rx="126" ry="22" fill="${c[1]}"/>
    <path d="M58 138v66c0 10 46 17 102 17s102-7 102-17v-66Z" fill="${c[1]}"/><path d="${drip}" fill="#fff"/><ellipse cx="160" cy="138" rx="102" ry="19" fill="#fff"/>
    ${xs.map((x, i) => `<g class="cd" style="--n:${i}"><rect x="${x - 5}" y="${92 + (i % 2) * 5}" width="10" height="46" rx="3" fill="${wax[i % 4]}"/><path d="M${x - 5} ${104 + (i % 2) * 5}l10-6v7l-10 6Zm0 16l10-6v7l-10 6Z" fill="#fff" opacity=".6"/><path d="M${x} ${93 + (i % 2) * 5}v-7" stroke="#453" stroke-width="2"/><g class="fl"><circle cx="${x}" cy="${70 + (i % 2) * 5}" r="34" fill="url(#g)"/><path d="M${x} ${50 + (i % 2) * 5}c9 13 11 20 9 28a9 9 0 0 1-18 0c-1-8 3-14 9-28Z" fill="#ffb02e"/><path d="M${x} ${64 + (i % 2) * 5}c5 8 6 11 5 16a5 5 0 0 1-10 0c0-5 2-8 5-16Z" fill="#fff3c4"/></g><path class="sm" d="M${x} ${84 + (i % 2) * 5}c-8-12 8-18 0-32s6-16 2-26" fill="none" stroke="#cfd0e6" stroke-width="3" stroke-linecap="round"/></g>`).join('')}
    <defs><radialGradient id="g"><stop stop-color="#ffd27a" stop-opacity=".75"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient></defs></svg>` });
  if (age) e.append(h('b.age', { k: 'age', text: age }));
  e.append(h('b.icing', { k: 'to', text: name })); return e;
}

export function render(root, d, api) {
  const { t, val, tx, list, pics, img, part, on, show } = tools(d, api), th = C[d.theme] ? d.theme : 'strawberry', c = C[th], n = Math.min(9, Math.max(1, +t.candles || 5));
  const edit = !!api.edit, gated = !edit && !!t.gate, store = api.store;
  root.className = 'd-love th-' + th + (edit ? ' lit day' : '');
  const say = tx('p.dark-line', 'open'), ck = cake(n, val('age'), val('to'), c), btn = h('button.go', { type: 'button', text: 'Light the candles' });
  const room = h('section.room', { 'data-part': 'start' }, h('.dark-top', say), ck, h('.dark-act'));
  if (edit) room.querySelector('.dark-top').append(tx('p.dark-line.two', 'wish'));
  const flames = ck.querySelectorAll('.cd'), darkAct = room.querySelector('.dark-act');

  // ---------- entry gate ----------
  let entered = '';
  const lockBadge = h('span.lock-badge', { svg: padlock });
  const gate = h('div.gate',
    h('div.dots', [...Array(6)].map(() => h('i'))),
    h('div.pad', ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map(x => h('button', { type: 'button', 'aria-label': 'Digit ' + x, text: x, onclick: () => press(x) })), h('button.key-clear', { type: 'button', 'aria-label': 'Delete', text: '⌫', onclick: () => del() })),
    h('button.go.g-go', { type: 'button', text: 'Unlock' }),
    h('p.g-hint', 'Enter the code to open the room.'));
  const dots = [...gate.querySelectorAll('.dots i')];
  const gHint = gate.querySelector('.g-hint');
  const drawDots = () => dots.forEach((dEl, i) => dEl.classList.toggle('on', i < entered.length));
  const reset = () => { entered = ''; dots.forEach(dEl => dEl.classList.remove('on', 'miss')); };
  const press = v => { if (entered.length >= 6) return; entered += v; api.start(); drawDots(); };
  const del = () => { entered = entered.slice(0, -1); drawDots(); };
  gate.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); tryCode(); } });
  gate.querySelector('.g-go').onclick = () => tryCode();
  const tryCode = () => {
    if (entered.length < 4) { gHint.textContent = 'At least 4 digits.'; return; }
    if (hashGate(entered) === t.gate) { unlockGate(); }
    else { gHint.textContent = 'That did not open the door. Try again.'; dots.forEach(dEl => dEl.classList.add('miss')); gate.classList.add('shake'); setTimeout(() => { gate.classList.remove('shake'); reset(); gHint.textContent = 'Enter the code to open the room.'; }, 900); }
  };
  const unlockGate = async () => {
    gate.classList.add('bye'); lockBadge.classList.add('bye');
    burst(ck, { n: 46, colors: [c[0], '#ffc629', '#fff'], shapes: ['rect', 'dot', 'heart'] });
    await wait(520);
    gate.remove(); lockBadge.remove();
    darkAct.append(btn);
    requestAnimationFrame(() => btn.classList.add('in'));
  };
  if (gated) { room.classList.add('gated'); ck.append(lockBadge); darkAct.append(gate); }
  else if (!edit) { darkAct.append(btn); requestAnimationFrame(() => btn.classList.add('in')); }

  // ---------- candles ----------
  let lit = false;
  const lightRoom = async () => {
    if (lit) return; lit = true;
    for (const f of flames) { f.classList.add('on'); root.style.setProperty('--glow', [...flames].indexOf(f) + 1); await wait(260); }
    root.classList.add('lit'); await wait(500);
    say.textContent = val('wish'); say.dataset.k = 'wish'; say.classList.add('swap'); await wait(1200);
    const blow = h('button.go.blow', { type: 'button' }, h('span', 'Hold to blow')); btn.replaceWith(blow); blow.classList.add('in'); blow.focus({ preventScroll: true });
    hold(blow, 2100, p => { const k = Math.floor(p * n + .02); flames.forEach((f, i) => { f.classList.toggle('lean', i >= k); if (i < k && f.classList.contains('on')) { f.classList.remove('on', 'lean'); f.classList.add('out'); } }); }, async () => {
      blow.hidden = true; say.textContent = ''; root.classList.remove('lit'); await wait(1300);
      root.classList.add('day', 'flick'); lock(false); rain({ n: 150, colors: [c[0], c[2], '#fff', '#ffc629'], shapes: ['rect', 'dot', 'heart'] }); burst(ck, { n: 60, colors: [c[0], '#ffc629', '#fff'], shapes: ['rect', 'heart'] });
      await wait(900); document.querySelector('.hello')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    });
    blow.addEventListener('pointerup', () => flames.forEach(f => f.classList.remove('lean')));
  };
  btn.onclick = async () => { btn.hidden = true; await lightRoom(); };

  // ---------- photos ----------
  const P = pics('photos');
  const viewer = i0 => {
    if (!P.length) return;
    const v = h('div.viewer-root', { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Photo' });
    let i = i0, t0 = null;
    const fig = h('figure.v-fig'), image = h('img', { alt: '' }), cap = h('figcaption'), count = h('div.v-count');
    const showP = j => { i = j; const p = P[i]; image.src = p.src; image.alt = p.cap || ''; image.style.objectPosition = `${p.pos ?? 50}% ${p.pos ?? 50}%`; cap.textContent = p.cap || ''; count.textContent = `${i + 1} / ${P.length}`; fig.classList.remove('v-in'); void fig.offsetWidth; fig.classList.add('v-in'); };
    const close = () => { v.remove(); document.removeEventListener('keydown', keys, true); lock(false); };
    const keys = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') showP((i + 1) % P.length); else if (e.key === 'ArrowLeft') showP((i - 1 + P.length) % P.length); };
    v.append(h('button.v-close', { type: 'button', 'aria-label': 'Close', text: '✕', onclick: () => close() }), fig, h('button.v-prev', { type: 'button', 'aria-label': 'Previous photo', text: '‹', onclick: () => showP((i - 1 + P.length) % P.length) }), h('button.v-next', { type: 'button', 'aria-label': 'Next photo', text: '›', onclick: () => showP((i + 1) % P.length) }), cap, count);
    fig.append(image);
    v.addEventListener('pointerdown', e => { t0 = e.clientX; });
    v.addEventListener('pointerup', e => { if (t0 == null) return; const dx = e.clientX - t0; t0 = null; if (Math.abs(dx) > 40) showP((i + (dx < 0 ? 1 : -1) + P.length) % P.length); });
    v.addEventListener('click', e => { if (e.target === v) close(); });
    document.addEventListener('keydown', keys, true);
    showP(i); lock(true); document.body.append(v);
  };
  const photos = P.length ? part('photos', 'section.photos', tx('h2', 'photosT'), stack(P.map((p, i) => { const f = h('figure.pol', h('.ph', img(p, '', { k: 'photos' }), p.sample && edit && h('span.badge-sample', 'Sample')), h('figcaption', { text: p.cap })); if (!edit) f.insertBefore(h('button.view', { type: 'button', 'aria-label': `View photo ${i + 1} of ${P.length}`, text: '🔍', onpointerdown: e => e.stopPropagation(), onclick: e => { e.stopPropagation(); viewer(i); } }), f.querySelector('.ph')); return f; })), P.length > 1 && h('p.tip', 'Swipe for the next one. Tap the magnifier to look closer.')) : (edit && part('photos', 'section.photos', tx('h2', 'photosT'), h('button.go', { k: 'photos', type: 'button', text: 'Add photos' })));
  // ---------- balloons ----------
  const pop = (b, line) => { if (b.classList.contains('popped')) return; b.classList.add('popped'); burst(b, { n: 26, power: .7, colors: [c[0], c[2], '#fff'], shapes: ['rect', 'dot'] }); b.setAttribute('aria-label', line); };
  const cols = [c[0], c[2], '#ffc629', c[0], '#8c6ff0', c[2], '#ffc629', c[0]];
  const balloons = part('why', 'section.why', tx('h2', 'whyT'), h('.balloons', list('why').map((w, i) => { const b = h('button.bal', { type: 'button', k: edit ? 'why' : null, 'aria-label': 'Pop balloon ' + (i + 1), css: { '--d': (i % 4) * -.9 + 's' }, onclick: () => pop(b, w) }, h('span.bs', { svg: balloon(cols[i % 8]) }), h('span.bt', { text: w })); if (edit) b.classList.add('popped'); return b; })));

  // ---------- letter ----------
  const env = h('.env', h('button.flap', { type: 'button', 'aria-label': 'Open the letter' }, h('span.tri'), h('span.seal', { svg: '<svg viewBox="-12 -11 24 24"><path d="M0-3C-2-9-11-8-10-1-9 5-2 8 0 11 2 8 9 5 10-1 11-8 2-9 0-3Z" fill="#fff"/></svg>' }), tx('span.onenv', 'letterT')), h('.paper', tx('p', 'letter')));
  env.firstChild.onclick = () => { env.classList.add('open'); api.start(); }; if (edit) env.classList.add('open');
  const letter = part('letter', 'section.letter', env);

  // ---------- gifts ----------
  const gifts = list('gifts');
  let claimed = new Set((() => { try { return JSON.parse(store.get('gifts-claimed') || '[]'); } catch { return []; } })());
  let unboxed = edit ? true : (() => { try { return store.get('unbox') === '1'; } catch { return false; } })();
  const allClaimed = () => gifts.every((_, i) => claimed.has(i + ''));
  const first = P[0];
  const reveal = h('div.f-open', h('div.f-inner', first && h('.pol.mini', h('.ph', h('img', { src: first.src, alt: first.cap || '', loading: 'lazy', decoding: 'async' })), h('figcaption', { text: first.cap || 'Yours' })), h('h3', { text: val('title') }), h('p.f-from', { text: '— ' + val('from') }), h('button.replay', { type: 'button', text: 'Unbox again' })));
  const box = h('button.fbox', { type: 'button', 'aria-label': 'Unbox the last gift', svg: giftBox(c) });
  const badge = h('span.f-badge', { svg: padlock });
  const status = h('p.f-status');
  const fTag = h('p.f-tag', edit ? 'One last thing · unboxed when every gift is claimed' : 'One last thing · claim every gift above to unlock this one');
  const replay = reveal.querySelector('button');

  const paintFinale = () => {
    if (edit) { box.disabled = true; box.classList.add('open', 'pre'); reveal.hidden = false; reveal.classList.add('go', 'pre'); status.textContent = 'Unboxed — this one is yours.'; return; }
    if (unboxed) { box.disabled = true; box.classList.add('open', 'pre'); reveal.hidden = false; reveal.classList.add('go', 'pre'); box.querySelector('.f-badge')?.remove(); status.textContent = 'Unboxed — this one is yours.'; return; }
    if (allClaimed()) { box.disabled = false; box.classList.remove('open', 'pre', 'sealed'); reveal.hidden = true; reveal.classList.remove('go', 'pre'); badge.remove(); status.textContent = 'One last thing is waiting.'; return; }
    box.disabled = false; box.classList.remove('open', 'pre'); box.classList.add('sealed'); reveal.hidden = true; reveal.classList.remove('go', 'pre'); status.textContent = `Claim every gift above to open the last one. (${claimed.size}/${gifts.length} used)`; box.append(badge);
  };
  const unboxNow = async () => {
    unboxed = true; store.set('unbox', '1'); box.disabled = true; box.classList.add('open'); box.classList.remove('sealed'); badge.remove(); reveal.hidden = false; requestAnimationFrame(() => reveal.classList.add('go')); status.textContent = 'Unboxed — this one is yours.';
    burst(box, { n: 90, power: 1.2, colors: [c[0], '#ffc629', '#fff'], shapes: ['heart', 'rect', 'petal'] }); rain({ n: 120, secs: 4, colors: [c[0], '#ffc629', '#fff'], shapes: ['heart', 'petal'] });
  };
  box.onclick = async () => { if (edit || unboxed) return; if (!allClaimed()) { status.textContent = 'First claim every gift above.'; box.classList.add('shake'); setTimeout(() => box.classList.remove('shake'), 450); return; } unboxNow(); };
  replay.onclick = e => { e.stopPropagation(); if (edit) return; unboxed = false; store.set('unbox', ''); paintFinale(); };
  const unboxSection = on('gifts') ? show(h('section.unbox', { 'data-part': 'unbox' }, h('h2', 'One last thing'), fTag, h('.f-stage', box, reveal), status)) : null;

  const giftsEl = on('gifts') ? part('gifts', 'section.gifts', tx('h2', 'giftsT'), h('.tickets', gifts.map((g, i) => {
    const use = h('button', { type: 'button', text: 'Use it' }), tk = h('.ticket', { k: edit ? 'gifts' : null }, h('p', h('small', 'Good for'), h('b', { text: g })), use);
    use.onclick = async () => { if (edit || claimed.has(i + '')) return; use.disabled = true; const r = await api.act('note', { kind: 'reply', name: 'Coupon', body: 'Used: ' + g }).catch(() => ({ error: 1 })); if (r.error) { use.disabled = false; use.textContent = 'Try again'; return; } tk.classList.add('used'); use.textContent = 'Used'; claimed.add(i + ''); store.set('gifts-claimed', JSON.stringify([...claimed])); burst(use, { n: 22, power: .6, colors: [c[2], '#ffc629'], shapes: ['heart'] }); paintFinale(); };
    if (claimed.has(i + '')) { tk.classList.add('used'); use.textContent = 'Used'; use.disabled = true; }
    return tk; }))) : null;

  const reply = part('reply', 'section.reply', tx('h2', 'replyT'), tx('p', 'replyP'), form({ api, kind: 'reply', ask: 'Say anything', button: 'Send', thanks: 'Sent. Now go eat some cake.' }));

  root.replaceChildren(room, h('main',
    part('hello', 'section.hello', tx('h1', 'title'), tx('p.big', 'hello')),
    photos,
    balloons,
    letter,
    giftsEl,
    reply,
    unboxSection));
  if (!edit) lock(true);
  paintFinale();
}
