// Fills in what the owner can change: names, order, prices, notice. The page works without it too.
const $ = s => document.querySelector(s), rs = n => '₹' + Number(n).toLocaleString('en-IN');
try { if (localStorage.getItem('sc-r')) $('#login').textContent = 'My pages'; } catch { /* private window */ }
rpc('sc_home').then(d => {
  if (d.contact && $('#contact')) $('#contact').textContent = d.contact; if (!$('.cards')) return;
  for (const p of d.plans) { const e = $(`[data-plan=${p.id}]`), b = e?.tagName === 'B' ? e : e?.querySelector('b'); if (b) b.textContent = rs(p.price); }
  $('[data-min]').textContent = rs(Math.min(...d.plans.map(p => p.price)));
  const box = $('.cards');
  for (const a of [...box.children]) if (!d.designs.some(x => x.id === a.dataset.id)) a.remove();
  d.designs.forEach((x, i) => { const a = box.querySelector(`[data-id="${x.id}"]`); if (!a) return; a.querySelector('h3').textContent = x.name; a.querySelector('.line').textContent = x.line; if (x.badge) { const b = document.createElement('span'); b.className = 'badge'; b.textContent = x.badge; a.append(b); } if (box.children[i] !== a) box.insertBefore(a, box.children[i] || null); });
  if (d.notice) { $('#notice').textContent = d.notice; $('#notice').hidden = false; }
  if (d.hours) $('#hours').textContent = d.hours + ' Then your page goes live.';
}).catch(() => 0);
