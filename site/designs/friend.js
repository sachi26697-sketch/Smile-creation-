// "Breaking news": a friend's birthday, covered by a very serious news channel.
import { h, tools, form, burst, rain, wait, lock, names, calm } from './kit.js';
export const id = 'friend';
export const themes = [['red', 'Red', '#c8102e'], ['blue', 'Blue', '#0b4fd6'], ['green', 'Green', '#0a7d43']];
export const song = 'news';
export const parts = [
  { id: 'top', name: 'Headline', must: 1, fields: [...names('Birthday person'), { k: 'channel', label: 'Channel name', max: 18 }, { k: 'head', label: 'Breaking news', max: 80 }, { k: 'subs', label: 'Lines that keep changing', type: 'list', max: 6, len: 80 }, { k: 'main', label: 'Main photo', type: 'photos', max: 1, ratio: 4 / 3, plain: 1 }] },
  { id: 'ticker', name: 'Moving line at the bottom', fields: [{ k: 'ticker', label: 'News items', type: 'list', max: 8, len: 90 }] },
  { id: 'cctv', name: 'CCTV footage', fields: [{ k: 'cctvT', label: 'Heading', max: 50 }, { k: 'photos', label: 'Embarrassing photos', type: 'photos', max: 7, ratio: 4 / 3 }] },
  { id: 'crime', name: 'Charge sheet', fields: [{ k: 'crimeT', label: 'Heading', max: 50 }, { k: 'crimes', label: 'Charges', type: 'pairs', max: 8, a: 'What', b: 'How much' }] },
  { id: 'poll', name: 'Public poll', fields: [{ k: 'poll', label: 'Question', max: 80 }, { k: 'pollY', label: 'First answer', max: 26 }, { k: 'pollN', label: 'Second answer', max: 26 }] },
  { id: 'wishes', name: 'Eyewitnesses (friends write here)', fields: [{ k: 'wishT', label: 'Heading', max: 50 }, { k: 'wishP', label: 'Text', max: 140 }] },
  { id: 'scratch', name: 'Scratch card', fields: [{ k: 'scratchT', label: 'Heading', max: 50 }, { k: 'prize', label: 'Under the silver', max: 60 }] },
  { id: 'real', name: 'Jokes apart', fields: [{ k: 'realT', label: 'Heading', max: 40 }, { k: 'real', label: 'Message', type: 'area', max: 900 }] },
];
export const sample = { to: 'Rohan', from: 'The gang', channel: 'Dost TV', head: '{to} ek saal aur buddha ho gaya', subs: ['Hairline ne istifa diya, sutron ka daava', 'Doston ne party maangi, {to} ka phone switched off', 'Cake se pehle selfie, phir cake gayab'], main: [{ src: 'img:friend-2', cap: '' }],
  ticker: ['Mausam: party ke 90% chance', '{to} ne phir kaha "kal pakka jaldi uthunga"', 'Momo wale bhaiya ne {to} ko VIP customer ghoshit kiya', 'Udhaar ka record toota'],
  cctvT: 'CCTV footage', photos: [{ src: 'img:friend-1', cap: '8:40 am lecture. Suspect found "revising".' }, { src: 'img:friend-3', cap: 'Baraat, 2025. No one asked for this.' }],
  crimeT: 'Charge sheet', crimes: [['Money borrowed', '₹4,350'], ['Money returned', '₹50'], ['Said "5 minute mein aaya"', '1,204 times'], ['Actually came in 5 minutes', 'Never'], ['Fries stolen', 'Still counting']],
  poll: 'Kya {to} aaj party dega?', pollY: 'Dega, zaroor', pollN: 'Bhaag jayega', wishT: 'Eyewitnesses', wishP: 'Were you there? Tell the nation something about {to}.',
  scratchT: 'Exclusive prize', prize: 'One plate momos, on us. No sharing needed.', realT: 'Jokes apart', real: 'You have been there on every bad day without making a big deal of it. That is rare, and we know it.\n\nHappy birthday, {to}. Bas aise hi rehna.\n\n{from}' };

export function render(root, d, api) {
  const { val, tx, list, pics, img, part, on } = tools(d, api), th = themes.some(x => x[0] === d.theme) ? d.theme : 'red';
  root.className = 'd-friend th-' + th + (api.edit ? ' tv' : '');
  const clock = h('time'), tick = () => clock.textContent = new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }); tick(); clearInterval(render.t); render.t = setInterval(tick, 15000);
  const M = pics('main')[0], subs = list('subs'), sub = h('p.sub', { k: api.edit ? 'subs' : null, text: subs[0] || '' }); let si = 0; clearInterval(render.s); if (subs.length > 1 && !api.edit) render.s = setInterval(() => { sub.classList.add('flip'); setTimeout(() => { sub.textContent = subs[++si % subs.length]; sub.classList.remove('flip'); }, 260); }, 3400);
  const items = list('ticker'), tk = on('ticker') && items.length ? h('.ticker', { 'data-part': 'ticker', k: api.edit ? 'ticker' : null }, h('b', 'News'), h('.run', h('.mv', { css: { '--t': Math.max(14, items.join('').length / 6) + 's' } }, [0, 1].map(i => h('span', { 'aria-hidden': i ? 'true' : null }, items.map(x => h('i', { text: x }))))))) : null;
  const P = pics('photos');
  // poll
  const bars = h('.bars'), btnA = tx('button', 'pollY', { type: 'button' }), btnB = tx('button', 'pollN', { type: 'button' }), said = h('p.said', { role: 'status' }), pd = () => { const [a, b] = api.votes.a, n = a + b, me = api.mine.a; for (const [x, v, m] of [[btnA, a, 1], [btnB, b, 0]]) { x.style.setProperty('--w', n ? v / n * 100 + '%' : '0%'); x.setAttribute('aria-pressed', me === m); x.dataset.n = me == null ? '' : `${n ? Math.round(v / n * 100) : 0}%`; } said.textContent = me == null ? '' : n + (n === 1 ? ' vote' : ' votes') + ' so far. You can change yours.'; };
  const cast = v => async () => { const r = await api.act('vote', { kind: 'a', v }).catch(() => ({ error: 1 })); if (r.error) { said.textContent = 'Vote didn\'t go through. Try again.'; return; } const old = api.mine.a; if (old === v) return; if (old != null) api.votes.a[old ? 0 : 1]--; api.votes.a[v ? 0 : 1]++; api.mine.a = v; pd(); }; btnA.onclick = cast(1); btnB.onclick = cast(0); pd();
  const wish = api.notes.filter(n => n.kind === 'wish');
  // scratch card
  const cv = h('canvas', { width: 640, height: 300, 'aria-hidden': 'true' }), card = h('.card', tx('p', 'prize'), cv), rub = h('button.under', { type: 'button', text: 'Just show me' }); let left = 1;
  const reveal = () => { if (card.classList.contains('open')) return; card.classList.add('open'); rub.hidden = true; burst(card, { n: 70, colors: ['#ffe600', '#c8102e', '#fff'] }); };
  if (!api.edit) { const g = cv.getContext('2d'), l = g.createLinearGradient(0, 0, 640, 300); l.addColorStop(0, '#c9ced6'); l.addColorStop(.5, '#eef1f5'); l.addColorStop(1, '#aab1bc'); g.fillStyle = l; g.fillRect(0, 0, 640, 300); g.fillStyle = '#5b6472'; g.font = '600 44px Teko, sans-serif'; g.textAlign = 'center'; g.fillText('SCRATCH HERE', 320, 165); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 62; g.lineCap = 'round'; let q = null, k = 0; const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.x) / r.width * 640, (e.clientY - r.y) / r.height * 300]; };
    cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); q = at(e); }; cv.onpointermove = e => { if (!q) return; const p = at(e); g.beginPath(); g.moveTo(...q); g.lineTo(...p); g.stroke(); q = p; if (++k % 8 === 0) { const a = g.getImageData(0, 0, 640, 300).data; let c = 0; for (let i = 3; i < a.length; i += 1600) if (!a[i]) c++; if (c / (a.length / 1600) > .48) reveal(); } }; cv.onpointerup = cv.onpointercancel = () => q = null; rub.onclick = reveal; } else { cv.remove(); rub.remove(); }
  const power = h('button.power', { type: 'button', 'aria-label': 'Switch on the TV' }, h('span', { svg: '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"><path d="M24 6v18M14 12a17 17 0 1 0 20 0"/></svg>' })), off = h('.off', h('.screen', power, h('p', 'Someone wants you to see the news. Switch on the TV.')));
  power.onclick = async () => { api.start(); off.classList.add('static'); await wait(620); off.classList.add('bye'); root.classList.add('tv'); lock(false); await wait(420); off.remove(); burst({ x: innerWidth / 2, y: innerHeight * .35 }, { n: 70, colors: ['#ffe600', '#fff', '#c8102e'] }); };
  root.replaceChildren(!api.edit ? off : '', h('header.bug', h('b', tx('span', 'channel'), h('i', '24x7')), h('span.live', 'Live'), clock), h('main',
    h('section.top', { 'data-part': 'top' }, h('.lead', M ? img(M, '', { k: 'main', loading: 'eager' }) : h('.nopic', { k: 'main' }), M?.sample && api.edit && h('span.badge-sample', 'Sample')), h('.strap', h('p.brk', 'Breaking news'), tx('h1', 'head'), sub)),
    P.length ? part('cctv', 'section.cctv', tx('h2', 'cctvT'), h('.cams', P.map((p, i) => h('figure', h('.cam', img(p, '', { k: 'photos' }), p.sample && api.edit && h('span.badge-sample', 'Sample'), h('span.rec', 'REC'), h('span.ch', 'CAM ' + String(i + 1).padStart(2, '0'))), h('figcaption', { text: p.cap }))))) : api.edit && part('cctv', 'section.cctv', tx('h2', 'cctvT'), h('button.go', { k: 'photos', type: 'button', text: 'Add photos' })),
    part('crime', 'section.crime', tx('h2', 'crimeT'), h('p.acc', 'Accused: ', h('b', { text: val('to') })), h('dl', { k: api.edit ? 'crimes' : null }, list('crimes').map(([a, b]) => h('div', h('dt', { text: a }), h('dd', { text: b })))), h('.guilty', { 'aria-hidden': 'true' }, 'Guilty')),
    part('poll', 'section.poll', tx('h2', 'poll'), h('.opts', btnA, btnB), said),
    part('wishes', 'section.wishes', tx('h2', 'wishT'), tx('p', 'wishP'), wish.length ? h('ul', wish.map(w => h('li', h('p', { text: w.body }), h('b', { text: w.name })))) : null, form({ api, kind: 'wish', name: 'Your name', ask: 'What did you see?', button: 'Send to the newsroom', thanks: `Sent. It shows here once ${val('from')} okays it.`, max: 300 })),
    part('scratch', 'section.scratch', tx('h2', 'scratchT'), card, rub),
    part('real', 'section.real', tx('h2', 'realT'), tx('p', 'real'), form({ api, kind: 'reply', ask: 'Your statement to the press', button: 'Send privately', thanks: 'Sent. Now go give that party.' }))), tk);
  if (!api.edit) lock(true);
}
