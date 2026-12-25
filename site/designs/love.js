// "Midnight cake": a dark room, candles to light and blow out, then the lights come on.
import { h, tools, hold, stack, form, burst, rain, wait, lock, names, calm } from './kit.js';
export const id = 'love';
export const themes = [['strawberry', 'Strawberry', '#ffc9d3'], ['blueberry', 'Blueberry', '#cbdcff'], ['mango', 'Mango', '#ffd66b'], ['mint', 'Mint', '#bdeed9']];
export const song = 'birthday';
export const parts = [
  { id: 'start', name: 'Cake', must: 1, fields: [...names('Their name'), { k: 'open', label: 'First line in the dark', max: 90 }, { k: 'wish', label: 'Line when the candles are lit', max: 90 }, { k: 'candles', label: 'Candles', type: 'number', min: 1, max: 9 }, { k: 'age', label: 'Number on the cake (optional)', max: 3 }] },
  { id: 'hello', name: 'Birthday message', must: 1, fields: [{ k: 'title', label: 'Big line', max: 60 }, { k: 'hello', label: 'Message', type: 'area', max: 500 }] },
  { id: 'photos', name: 'Photos', fields: [{ k: 'photosT', label: 'Heading', max: 60 }, { k: 'photos', label: 'Photos', type: 'photos', max: 8, ratio: .8 }] },
  { id: 'why', name: 'Balloons', fields: [{ k: 'whyT', label: 'Heading', max: 70 }, { k: 'why', label: 'A line inside each balloon', type: 'list', max: 8, len: 110 }] },
  { id: 'letter', name: 'Letter', fields: [{ k: 'letterT', label: 'On the envelope', max: 40 }, { k: 'letter', label: 'Letter', type: 'area', max: 1800 }] },
  { id: 'gifts', name: 'Coupons', fields: [{ k: 'giftsT', label: 'Heading', max: 60 }, { k: 'gifts', label: 'Each coupon is good for', type: 'list', max: 6, len: 70 }] },
  { id: 'reply', name: 'Write back', fields: [{ k: 'replyT', label: 'Heading', max: 60 }, { k: 'replyP', label: 'Text', max: 140 }] },
];
export const sample = { to: 'Riya', from: 'Aman', open: 'Someone hid a cake in this room.', wish: 'Close your eyes, {to}. Make a wish.', candles: 5, age: '',
  title: 'Happy birthday, {to}', hello: 'You turn a year older today and somehow you still steal my fries. I would not change one thing.\n\nKeep scrolling. I made you a few more things.',
  photosT: 'Proof that you light up every room', photos: [{ src: 'img:love-1', cap: 'You, one bite before I lost my half' }, { src: 'img:love-2', cap: 'Goa, wind 1, hair 0' }, { src: 'img:love-3', cap: 'It rained and you danced anyway' }],
  whyT: 'Pop them. There is something in each one.', why: ['The way you say "five minutes" and mean forty.', 'You remember every waiter\'s name.', 'Your laugh reaches the next room before you do.', 'You make my mom happier than I do.', 'You sing the wrong words with full confidence.', 'Home is wherever you leave your charger.'],
  letterT: 'For you, after the cake', letter: 'Dear {to},\n\nI had a whole speech ready and then you smiled at something on your phone and I forgot all of it.\n\nSo here is the short version. You make ordinary days feel like the good part of a film. Thank you for every late night call, every fight over the AC, and every time you stayed.\n\nHappy birthday. I am very lucky.\n\nYours,\n{from}',
  giftsT: 'Coupons. No expiry, no excuses.', gifts: ['One long drive, your playlist', 'One movie, zero complaints from me', 'One full day without my phone', 'One "you were right"'],
  replyT: 'Your turn', replyP: 'Write something back. Only {from} will see it.' };

const C = { strawberry: ['#ff7f9c', '#ffd2dc', '#d81e4a'], blueberry: ['#7c9cf5', '#dbe6ff', '#2f4fd0'], mango: ['#ff9d2e', '#ffe7ad', '#c74a00'], mint: ['#3fbf95', '#d8f7ea', '#0b7a58'] };
const balloon = c => `<svg viewBox="0 0 120 170" aria-hidden="true"><path d="M60 128q-10 18 2 40" fill="none" stroke="currentColor" stroke-width="2" opacity=".5"/><path d="M60 4c34 0 52 26 52 56 0 34-28 62-46 68l5 9H49l5-9C36 122 8 94 8 60 8 30 26 4 60 4Z" fill="${c}"/><path d="M34 26C24 36 21 48 22 60" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".65"/></svg>`;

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
  const { t, val, tx, list, pics, img, part } = tools(d, api), th = C[d.theme] ? d.theme : 'strawberry', c = C[th], n = Math.min(9, Math.max(1, +t.candles || 5));
  root.className = 'd-love th-' + th + (api.edit ? ' lit day' : '');
  const say = tx('p.dark-line', 'open'), btn = h('button.go', { type: 'button', text: 'Light the candles' }), ck = cake(n, val('age'), val('to'), c), room = h('section.room', { 'data-part': 'start' }, h('.dark-top', say), ck, h('.dark-act', btn));
  if (api.edit) room.querySelector('.dark-top').append(tx('p.dark-line.two', 'wish'));
  const flames = ck.querySelectorAll('.cd');
  btn.onclick = async () => {
    btn.hidden = true; api.start(); for (const f of flames) { f.classList.add('on'); root.style.setProperty('--glow', [...flames].indexOf(f) + 1); await wait(260); }
    root.classList.add('lit'); await wait(500); say.textContent = val('wish'); say.dataset.k = 'wish'; say.classList.add('swap'); await wait(1200);
    const blow = h('button.go.blow', { type: 'button' }, h('span', 'Hold to blow')); btn.replaceWith(blow); blow.focus({ preventScroll: true });
    hold(blow, 2100, p => { const k = Math.floor(p * n + .02); flames.forEach((f, i) => { f.classList.toggle('lean', i >= k); if (i < k && f.classList.contains('on')) { f.classList.remove('on', 'lean'); f.classList.add('out'); } }); }, async () => {
      blow.hidden = true; say.textContent = ''; root.classList.remove('lit'); await wait(1300);
      root.classList.add('day', 'flick'); lock(false); rain({ n: 150, colors: [c[0], c[2], '#fff', '#ffc629'], shapes: ['rect', 'dot', 'heart'] }); burst(ck, { n: 60, colors: [c[0], '#ffc629', '#fff'], shapes: ['rect', 'heart'] });
      await wait(900); document.querySelector('.hello')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    });
    blow.addEventListener('pointerup', () => flames.forEach(f => f.classList.remove('lean')));
  };
  const pop = (b, line) => { if (b.classList.contains('popped')) return; b.classList.add('popped'); burst(b, { n: 26, power: .7, colors: [c[0], c[2], '#fff'], shapes: ['rect', 'dot'] }); b.setAttribute('aria-label', line); };
  const cols = [c[0], c[2], '#ffc629', c[0], '#8c6ff0', c[2], '#ffc629', c[0]], P = pics('photos');
  const env = h('.env', h('button.flap', { type: 'button', 'aria-label': 'Open the letter' }, h('span.tri'), h('span.seal', { svg: '<svg viewBox="-12 -11 24 24"><path d="M0-3C-2-9-11-8-10-1-9 5-2 8 0 11 2 8 9 5 10-1 11-8 2-9 0-3Z" fill="#fff"/></svg>' }), tx('span.onenv', 'letterT')), h('.paper', tx('p', 'letter')));
  env.firstChild.onclick = () => { env.classList.add('open'); api.start(); }; if (api.edit) env.classList.add('open');
  root.replaceChildren(room, h('main',
    part('hello', 'section.hello', tx('h1', 'title'), tx('p.big', 'hello')),
    P.length ? part('photos', 'section.photos', tx('h2', 'photosT'), stack(P.map(p => h('figure.pol', h('.ph', img(p, '', { k: 'photos' }), p.sample && api.edit && h('span.badge-sample', 'Sample')), h('figcaption', { text: p.cap })))), P.length > 1 && h('p.tip', 'Swipe or tap for the next one')) : api.edit && part('photos', 'section.photos', tx('h2', 'photosT'), h('button.go', { k: 'photos', type: 'button', text: 'Add photos' })),
    part('why', 'section.why', tx('h2', 'whyT'), h('.balloons', list('why').map((w, i) => { const b = h('button.bal', { type: 'button', k: api.edit ? 'why' : null, 'aria-label': 'Pop balloon ' + (i + 1), css: { '--d': (i % 4) * -.9 + 's' }, onclick: () => pop(b, w) }, h('span.bs', { svg: balloon(cols[i % 8]) }), h('span.bt', { text: w })); if (api.edit) b.classList.add('popped'); return b; }))),
    part('letter', 'section.letter', env),
    part('gifts', 'section.gifts', tx('h2', 'giftsT'), h('.tickets', list('gifts').map((g, i) => { const use = h('button', { type: 'button', text: 'Use it' }), tk = h('.ticket', { k: api.edit ? 'gifts' : null }, h('p', h('small', 'Good for'), h('b', { text: g })), use); use.onclick = async () => { use.disabled = true; const r = await api.act('note', { kind: 'reply', name: 'Coupon', body: 'Used: ' + g }).catch(() => ({ error: 1 })); if (r.error) { use.disabled = false; use.textContent = 'Try again'; return; } tk.classList.add('used'); use.textContent = 'Used'; burst(use, { n: 22, power: .6, colors: [c[2], '#ffc629'], shapes: ['heart'] }); }; return tk; }))),
    part('reply', 'section.reply', tx('h2', 'replyT'), tx('p', 'replyP'), form({ api, kind: 'reply', ask: 'Say anything', button: 'Send', thanks: 'Sent. Now go eat some cake.' }))));
  if (!api.edit) lock(true);
}
