// "Will she say yes?": friends vote, leave tips and send gifts while the countdown runs. The question itself is on a private link.
import { h, tools, form, burst, rain, wait, lock, names, shy, stack, when, calm } from './kit.js';
export const id = 'vote';
export const themes = [['magenta', 'Magenta', '#4a0526'], ['night', 'Night blue', '#0d1a45'], ['emerald', 'Emerald', '#06352b']];
export const song = 'guitar';
export const parts = [
  { id: 'start', name: 'First screen', must: 1, fields: [{ k: 'to', label: 'Who will you propose to? (only you see this)', max: 24 }, { k: 'from', label: 'Your name', max: 24 }, { k: 'title', label: 'Big line', max: 40 }, { k: 'intro', label: 'Text', max: 200 }, { k: 'date', label: 'Date and time of the proposal', type: 'when' }, { k: 'face', label: 'Your photo', type: 'photos', max: 1, ratio: 4 / 5, plain: 1 }] },
  { id: 'votes', name: 'Voting', must: 1, fields: [{ k: 'qa', label: 'First question', max: 70 }, { k: 'qaY', label: 'Yes answer', max: 24 }, { k: 'qaN', label: 'No answer', max: 24 }, { k: 'qb', label: 'Second question', max: 70 }, { k: 'qbY', label: 'Yes answer', max: 24 }, { k: 'qbN', label: 'No answer', max: 24 }] },
  { id: 'story', name: 'Our story', fields: [{ k: 'storyT', label: 'Heading', max: 50 }, { k: 'story', label: 'Moments', type: 'pairs', max: 8, a: 'When', b: 'What happened' }] },
  { id: 'photos', name: 'Photos', fields: [{ k: 'photosT', label: 'Heading', max: 50 }, { k: 'photos', label: 'Photos', type: 'photos', max: 6, ratio: .8 }] },
  { id: 'tips', name: 'Tips from friends', fields: [{ k: 'tipsT', label: 'Heading', max: 50 }, { k: 'tipsP', label: 'Text', max: 160 }] },
  { id: 'gifts', name: 'Gifts by UPI', fields: [{ k: 'giftsT', label: 'Heading', max: 50 }, { k: 'giftsP', label: 'Text', max: 160 }, { k: 'upi', label: 'Your UPI ID (money comes straight to you)', max: 60, type: 'upi' }, { k: 'prices', label: 'Gifts and amounts in ₹', type: 'pairs', max: 6, a: 'Gift', b: 'Amount' }] },
  { id: 'her', name: 'Private page for the question', must: 1, fields: [{ k: 'her_letter', label: 'Letter', type: 'area', max: 1500 }, { k: 'her_q', label: 'Question', max: 80 }, { k: 'her_yes', label: 'Yes button', max: 24 }, { k: 'her_no', label: 'Other button', max: 24 }] },
];
export const sample = { to: 'Ananya', from: 'Aarav', title: 'Will she say yes?', intro: 'I am going to ask her. Vote, leave a tip, and wish me luck. Please don\'t tell her.', date: '2027-02-14T18:00', face: [{ src: 'img:boy1', cap: '' }],
  qa: 'Will she say yes?', qaY: 'Yes, pakka', qaN: 'Umm, no', qb: 'Should he go for it?', qbY: 'Go, bhai', qbN: 'Wait a bit',
  storyT: 'How we got here', story: [['August', 'She sat next to me by mistake and stayed.'], ['October', 'First chai. Two hours, one cup.'], ['December', 'She remembered my exam date. I forgot it.']], photosT: 'Me, practising', photos: [{ src: 'img:boy2', cap: 'Song number 14' }, { src: 'img:boy3', cap: 'Speech, version 9' }],
  tipsT: 'Leave a tip', tipsP: 'What should he say? What should he wear?', giftsT: 'Send a gift', giftsP: 'Flowers don\'t buy themselves. Every rupee goes straight to {from}\'s UPI.', upi: '', prices: [['A red rose', '21'], ['Chocolates', '51'], ['Teddy bear', '101'], ['Big bouquet', '251'], ['Candlelight dinner', '501'], ['For the ring', '1100']],
  her_letter: 'Hi {to},\n\nHalf my friends know about this page. They have been voting on it for days. You are the only one who doesn\'t know, and the only vote I care about.\n\nI like you. A lot. That is the whole secret.\n\n{from}', her_q: 'Will you go out with me?', her_yes: 'Yes!', her_no: 'Let\'s talk' };

const HEART = '<svg viewBox="-12 -11 24 24" aria-hidden="true"><path d="M0-3C-2-9-11-8-10-1-9 5-2 8 0 11 2 8 9 5 10-1 11-8 2-9 0-3Z" fill="currentColor"/></svg>';
const UPI = /^[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}$/;

export function render(root, d, api) {
  const { t, val, tx, list, pics, img, part, on } = tools(d, api), th = themes.some(x => x[0] === d.theme) ? d.theme : 'magenta';
  root.className = 'd-vote th-' + th; clearInterval(render.t);
  const gate = (label, f) => { const env = h('button.env', { type: 'button', 'aria-label': 'Open the envelope' }, h('span.tri'), h('span.seal', { svg: HEART })), g = h('.gate', env, h('p', label)); env.onclick = async () => { api.start(); env.classList.add('opening'); await wait(700); burst(env, { n: 40, colors: ['#ff136c', '#ffc622', '#fff'], shapes: ['heart'], size: 1.2 }); await wait(300); g.classList.add('bye'); lock(false); f?.(); await wait(500); g.remove(); }; lock(true); return g; };

  // ---------- the private page ----------
  const her = () => {
    const yes = tx('button.go', 'her_yes', { type: 'button' }), no = tx('button.alt', 'her_no', { type: 'button' }), said = h('p.said', { role: 'status' }), q = h('.q', tx('h2', 'her_q'), h('.btns', yes, no), said), happy = h('.happy', { hidden: true }, h('h2', 'You said yes!'), h('p', { text: `${val('from')} is about to find out. Maybe call before that?` }));
    const done = () => { q.hidden = true; happy.hidden = false; };
    yes.onclick = async () => { yes.disabled = true; const r = await api.act('answer', { v: 'yes' }).catch(() => ({ error: 1 })); yes.disabled = false; if (r.error) { said.textContent = 'That didn\'t go through. Tap again.'; return; } done(); rain({ n: 200, secs: 6, colors: ['#ff136c', '#ffc622', '#fff'], shapes: ['heart', 'petal'], size: 1.3 }); };
    no.onclick = async () => { await api.act('answer', { v: 'talk' }).catch(() => 0); said.textContent = 'Okay. He will wait for your call.'; };
    if (api.result === 'yes' && !api.edit) done();
    return h('section.herp', { 'data-part': 'her' }, h('.letter', tx('p', 'her_letter')), q, happy, !api.edit && form({ api, kind: 'reply', ask: 'Or write something first', button: 'Send', thanks: 'Sent. Only he can read it.' }));
  };
  if (api.her) { root.replaceChildren(gate(`${val('to')}, this one is for you`), h('main', her())); return; }

  // ---------- the public page ----------
  const at = Date.parse((t.date || '') + ':00+05:30'), F = pics('face')[0], nums = ['days', 'hours', 'minutes', 'seconds'].map(n => [h('b', '0'), h('span', n)]), left = h('.left', nums.map(x => h('div', x)));
  const tick = () => { let s = Math.max(0, Math.floor((at - api.now()) / 1000)); const v = [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60]; nums.forEach((n, i) => { const x = String(v[i]); if (n[0].textContent !== x) n[0].textContent = x; }); if (s === 0) left.classList.add('zero'); };
  if (at) { tick(); render.t = setInterval(tick, 1000); }
  const yesSaid = api.result === 'yes';
  const poll = (k, q, y, n) => { const A = tx('button', y, { type: 'button' }), B = tx('button', n, { type: 'button' }), note = h('p.cnt', { role: 'status' }), bar = h('.meter', h('i')); const pd = () => { const [a, b] = api.votes[k], s = a + b, m = api.mine[k], p = s ? Math.round(a / s * 100) : 0; A.setAttribute('aria-pressed', m === 1); B.setAttribute('aria-pressed', m === 0); bar.firstChild.style.width = p + '%'; note.textContent = s ? `${p}% say "${val(y)}". ${s} ${s === 1 ? 'vote' : 'votes'}.` : 'No votes yet. Be the first.'; };
    const cast = v => async e => { const btn = e.currentTarget, r = await api.act('vote', { kind: k, v }).catch(() => ({ error: 1 })); if (r.error) { note.textContent = r.error === 'slow' ? 'Too many votes from this network.' : 'Vote didn\'t go through. Try again.'; return; } const o = api.mine[k]; if (o === v) return; if (o != null) api.votes[k][o ? 0 : 1]--; api.votes[k][v ? 0 : 1]++; api.mine[k] = v; pd(); burst(btn, { n: 26, power: .7, colors: ['#ff136c', '#ffc622', '#fff'], shapes: ['heart'] }); }; A.onclick = cast(1); B.onclick = cast(0); pd(); return h('.poll', tx('h3', q), h('.two', A, B), bar, note); };
  const N = k => api.notes.filter(n => n.kind === k), P = pics('photos'), upi = UPI.test(t.upi || '') ? t.upi : '', gl = list('prices').filter(x => /^\d{1,6}$/.test(x[1]));
  const sheet = (name, amt, i) => {
    const link = `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(val('from'))}&am=${amt}&cu=INR&tn=${encodeURIComponent(name)}`; let qr = ''; try { const q = qrcode(0, 'M'); q.addData(link); q.make(); qr = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch { /* no QR, the button still works */ }
    const close = () => { s.close(); s.remove(); }, s = h('dialog.gsheet', { 'aria-label': name }, h('button.x', { type: 'button', 'aria-label': 'Close', onclick: close, text: '×' }), h('img', { src: `/img/gift${i % 6}.jpg`, alt: '' }), h('h3', { text: name }), h('p', { text: `₹${amt} to ${upi}` }), h('a.go', { href: link, text: 'Pay with a UPI app' }), h('.qr', { svg: qr }), h('p.small', 'On a computer? Scan this with your phone.'), h('p', h('b', { text: `Paid? Tell ${val('from')} it was you.` })), form({ api, kind: 'gift', name: 'Your name', ask: 'A message with it', button: 'Send', thanks: `Sent. Your name shows once ${val('from')} sees the money.`, extra: () => ({ n: +amt }) }));
    s.addEventListener('click', e => { if (e.target === s) close(); }); s.addEventListener('close', () => s.remove()); root.append(s); s.showModal();
  };
  root.replaceChildren(!api.edit ? gate('Tap to open') : '', h('main',
    h('section.hero', { 'data-part': 'start' }, h('.face', F ? img(F, '', { k: 'face', loading: 'eager' }) : h('.noface', { k: 'face' }), F?.sample && api.edit && h('span.badge-sample', 'Sample')), h('.htxt', tx('h1', 'title'), tx('p.intro', 'intro'), yesSaid ? h('p.saidyes', 'It was a yes!') : at ? [left, h('p.on', { k: 'date', text: when(at, { weekday: 'long', hour: 'numeric', minute: '2-digit' }) })] : null, h('p.by', 'From ', tx('b', 'from')))),
    part('votes', 'section.votes', poll('a', 'qa', 'qaY', 'qaN'), poll('b', 'qb', 'qbY', 'qbN')),
    part('story', 'section.story', tx('h2', 'storyT'), h('ol', { k: api.edit ? 'story' : null }, list('story').map(([a, b]) => h('li', h('span.dot', { svg: HEART }), h('b', { text: a }), h('p', { text: b }))))),
    P.length ? part('photos', 'section.photos', tx('h2', 'photosT'), stack(P.map(p => h('figure.pol', h('.ph', img(p, '', { k: 'photos' }), p.sample && api.edit && h('span.badge-sample', 'Sample')), h('figcaption', { text: p.cap }))))) : api.edit && part('photos', 'section.photos', tx('h2', 'photosT'), h('button.go', { k: 'photos', type: 'button', text: 'Add photos' })),
    part('tips', 'section.tips', tx('h2', 'tipsT'), tx('p', 'tipsP'), form({ api, kind: 'tip', name: 'Your name', ask: 'Your tip', button: 'Send tip', thanks: `Sent. It shows here once ${val('from')} okays it.`, max: 300 }), N('tip').length ? h('ul.list', N('tip').map(n => h('li', h('p', { text: n.body }), h('b', { text: n.name })))) : null),
    upi || api.edit || api.demo ? part('gifts', 'section.gifts', tx('h2', 'giftsT'), tx('p', 'giftsP'), api.edit && h('p.upi', { k: 'upi', text: upi || 'Add your UPI ID here. Without it, this part stays hidden.' }), h('.shelf', gl.map(([n, a], i) => h('button.gift', { type: 'button', k: api.edit ? 'prices' : null, onclick: () => upi ? sheet(n, a, i) : api.demo && api.toast('In your page this opens your UPI app.') }, h('img', { src: `/img/gift${i % 6}.jpg`, alt: '', loading: 'lazy' }), h('span', { text: n }), h('b', { text: '₹' + a })))), N('gift').length ? h('ul.list', N('gift').map(n => h('li', h('p', { text: n.body || 'Sent a gift' }), h('b', { text: `${n.name}, ₹${n.n}` })))) : null) : null,
    api.edit && her()));
}
