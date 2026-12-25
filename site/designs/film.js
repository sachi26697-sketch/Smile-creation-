// "Our film": a painted cinema poster, scenes, interval, credits, and a last scene that asks the question.
import { h, tools, form, burst, rain, wait, lock, names, shy, calm } from './kit.js';
export const id = 'film';
export const themes = [['teal', 'Teal', '#0c4a50'], ['maroon', 'Maroon', '#5a1020'], ['indigo', 'Indigo', '#23235f']];
export const song = 'waltz';
export const parts = [
  { id: 'cert', name: 'Certificate', must: 1, fields: [...names('Who is it for?'), { k: 'film', label: 'Film name', max: 34 }, { k: 'length', label: 'Running time', max: 50 }, { k: 'rated', label: 'Rating', max: 60 }] },
  { id: 'poster', name: 'Poster', must: 1, fields: [{ k: 'poster', label: 'Poster picture', type: 'photos', max: 1, ratio: .96, plain: 1 }, { k: 'tag', label: 'Line under the title', max: 90 }] },
  { id: 'scenes', name: 'Scenes', fields: [{ k: 'scenes', label: 'Scenes (photo and subtitle)', type: 'photos', max: 8, ratio: 16 / 9, len: 160 }] },
  { id: 'interval', name: 'Interval', fields: [{ k: 'interval', label: 'Text', type: 'area', max: 200 }] },
  { id: 'credits', name: 'Credits', fields: [{ k: 'credits', label: 'Credits', type: 'pairs', max: 10, a: 'Job', b: 'Who' }] },
  { id: 'climax', name: 'The question', must: 1, fields: [{ k: 'before', label: 'Before the question', type: 'area', max: 500 }, { k: 'question', label: 'Question', max: 90 }, { k: 'yes', label: 'Yes button', max: 24 }, { k: 'no', label: 'Other button', max: 24 }, { k: 'run', label: 'The other button runs away a few times', type: 'yes' }] },
  { id: 'after', name: 'After yes', must: 1, fields: [{ k: 'afterT', label: 'Big line', max: 40 }, { k: 'after', label: 'Text', type: 'area', max: 400 }] },
];
export const sample = { to: 'Priya', from: 'Rahul', film: 'Haan Keh Do', length: '14 months, still running', rated: 'For {to} only. No previews for friends.',
  poster: [{ src: 'img:film-poster', cap: '' }], tag: 'He forgot his umbrella. She never let him forget it.',
  scenes: [{ src: 'img:film-1', cap: 'It was raining. I said I like the rain. I was lying.' }, { src: 'img:film-2', cap: 'You held on tight. I drove slowly on purpose.' }],
  interval: 'Interval. Get some water, sit down again.\nThe next part took me months to write.',
  credits: [['Lead actress', '{to}'], ['Lead actor', '{from}'], ['Music', 'Your laugh at 1 am'], ['Stunts', 'Parking near your house'], ['Catering', 'Your mom\'s rajma'], ['Continuity', 'You, remembering every date']],
  before: 'Every film needs an ending. I have tried to write this one many times and I can\'t do it alone, {to}.', question: 'Will you be mine?', yes: 'Haan!', no: 'Not yet', run: true,
  afterT: 'The beginning', after: 'Call me. I am standing much closer than you think.\n\n{from}' };

export function render(root, d, api) {
  const { t, val, tx, pics, img, part, list } = tools(d, api), th = themes.some(x => x[0] === d.theme) ? d.theme : 'teal';
  root.className = 'd-film th-' + th;
  const enter = h('button.go', { type: 'button', text: 'Dim the lights' }), row = (a, ...b) => h('.row', h('span', a), ...b);
  const cert = h('section.cert', { 'data-part': 'cert' }, h('.sheet', h('p.board', 'Dil Board of Film Certification'), h('.film', tx('b', 'film')),
    row('Starring', h('b', tx('span', 'to'), ' and ', tx('span', 'from'))), row('Running time', tx('b', 'length')), row('Rated', tx('b', 'rated')), h('.stamp', { 'aria-hidden': 'true', svg: '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" stroke-width="2"/><path d="M60 54c-3-12-24-11-22 3 2 12 16 18 22 25 6-7 20-13 22-25 2-14-19-15-22-3Z" fill="currentColor"/></svg>' })), enter);
  const count = h('.leader', { hidden: true, 'aria-hidden': 'true' }, h('b')), P = pics('poster')[0], S = pics('scenes');
  enter.onclick = async () => { api.start(); cert.classList.add('bye'); count.hidden = false; for (const n of ['3', '2', '1']) { count.firstChild.textContent = n; count.classList.remove('go3'); void count.offsetWidth; count.classList.add('go3'); await wait(780); } cert.remove(); count.remove(); lock(false); root.classList.add('playing'); };
  const yes = tx('button.go.yes', 'yes', { type: 'button' }), no = tx('button.no', 'no', { type: 'button' }), end = h('.end', { hidden: !api.edit, 'data-part': 'after' }, h('p.theend', 'The end'), tx('h2.begin', 'afterT'), tx('p', 'after')), ask = h('.ask', tx('p.pre', 'before'), tx('h2.q', 'question'), h('.btns', yes, no), h('p.said', { role: 'status' }));
  if (t.run && !api.edit) shy(no);
  const answer = async v => { const r = await api.act('answer', { v }).catch(() => ({ error: 1 })); return r; };
  yes.onclick = async () => { yes.disabled = true; const r = await answer('yes'); if (r.error) { yes.disabled = false; ask.querySelector('.said').textContent = 'That didn\'t go through. Check your internet and tap again.'; return; }
    ask.hidden = true; end.hidden = false; end.classList.add('roll'); burst(end, { n: 90, colors: ['#f7b32b', '#e4401b', '#fff'], shapes: ['petal'], size: 1.3 }); rain({ n: 200, secs: 6, colors: ['#f7b32b', '#ff8a1f', '#e4401b', '#ffd97a'], shapes: ['petal'], size: 1.2 }); };
  no.onclick = async () => { await answer('talk'); ask.querySelector('.said').textContent = `That\'s okay. No rush at all. ${val('from')} would still love to hear from you.`; };
  const cr = list('credits');
  root.replaceChildren(!api.edit || true ? cert : '', count, h('main',
    h('section.poster', { 'data-part': 'poster' }, h('.art', P ? img(P, '', { k: 'poster', loading: 'eager' }) : h('.noart', { k: 'poster' })), h('.titles', h('p.names', tx('span', 'to'), h('i', '&'), tx('span', 'from')), tx('h1', 'film'), tx('p.tag', 'tag'))),
    part('scenes', 'section.scenes', S.length ? S.map((p, i) => h('.scene', { 'data-part': 'scenes' }, h('p.no3', 'Scene ' + (i + 1)), h('figure.frame', img(p, '', { k: 'scenes' }), p.cap && h('figcaption', { k: 'scenes', text: p.cap })))) : api.edit && h('button.go', { k: 'scenes', type: 'button', text: 'Add photos' })),
    part('interval', 'section.interval', h('.cup', { 'aria-hidden': 'true', svg: '<svg viewBox="0 0 160 190"><path d="M26 74h108l-14 108H40Z" fill="#fbefd5"/><path d="M44 74h16l4 108H52Zm32 0h16l-2 108H78Zm32 0h18l-14 108h-12Z" fill="#e4401b"/><g fill="#ffd97a" stroke="#b8791a" stroke-width="3"><circle class="pc" cx="42" cy="58" r="18"/><circle class="pc" cx="72" cy="48" r="20"/><circle class="pc" cx="104" cy="54" r="19"/><circle class="pc" cx="122" cy="66" r="14"/><circle class="pc" cx="88" cy="30" r="15"/><circle class="pc" cx="56" cy="32" r="14"/></g></svg>' }), tx('p', 'interval')),
    part('credits', 'section.credits', h('.roll', { k: api.edit ? 'credits' : null }, h('dl', cr.map(([a, b]) => [h('dt', { text: a }), h('dd', { text: b })])))),
    h('section.climax', { 'data-part': 'climax' }, ask, end)));
  if (api.result === 'yes' && !api.edit) { ask.hidden = true; end.hidden = false; }
  document.querySelectorAll('.d-film .scene').forEach(s => { if (api.edit || calm) return s.classList.add('in'); new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); s.classList.add('in'); } }, { threshold: .3 }).observe(s); });
  if (!api.edit) lock(true);
}
