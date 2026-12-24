import { blocks } from './blocks.js';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
$$('script[type="text/blocks"]').forEach(s => { const d = document.createElement('div'); d.innerHTML = blocks(s.textContent); s.replaceWith(d.firstChild); });

// ---- moving between slides: arrow keys, buttons, swipes ----
const slides = $$('.slide'); let at = Math.min(slides.length - 1, Math.max(0, (Number(location.hash.slice(1)) || 1) - 1));
function show(i) { at = Math.max(0, Math.min(slides.length - 1, i)); slides.forEach((s, k) => s.classList.toggle('on', k === at)); $('#where').textContent = `${at + 1} / ${slides.length}`; $('#bar i').style.width = `${(at + 1) / slides.length * 100}%`; $('#back').disabled = !at; $('#next').disabled = at === slides.length - 1; history.replaceState(null, '', `#${at + 1}`); slides[at].scrollTop = 0; }
$('#next').onclick = () => show(at + 1); $('#back').onclick = () => show(at - 1);
addEventListener('keydown', e => { if (e.target.matches('input, textarea')) return; if (['ArrowRight', 'PageDown'].includes(e.key)) show(at + 1); if (['ArrowLeft', 'PageUp'].includes(e.key)) show(at - 1); });
let tx = null, ty; addEventListener('touchstart', e => { tx = e.target.closest('input, .toy') ? null : e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) show(at + (dx < 0 ? 1 : -1)); });
addEventListener('hashchange', () => show(Number(location.hash.slice(1)) - 1));

// ---- "show me" buttons open one step at a time ----
$$('.reveal').forEach(box => { const steps = $$(':scope > .step', box); let n = 0; const b = document.createElement('button'); b.className = 'more'; const label = () => { b.textContent = steps[n]?.dataset.label || 'Show me one way'; b.hidden = n >= steps.length; }; b.onclick = () => { const s = steps[n++]; s.classList.add('open'); label(); s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; box.appendChild(b); label(); });

// ---- toys ----
const labels = $('#labels'); $('#label-btn').onclick = () => labels.classList.toggle('on');
{ // x and y
  let x = 0, y = 0, d = 'down'; const elf = $('#xy-elf'), draw = () => { elf.setAttribute('transform', `translate(${240 + x} ${180 - y})`); $('#xy-img').setAttribute('href', `sprites/elf-${d}-stand.png`); $('#xy-text').textContent = `x: ${x}   y: ${y}`; $('#xy-h').setAttribute('x2', 240 + x); $('#xy-h').setAttribute('y1', 180 - y); $('#xy-h').setAttribute('y2', 180 - y); $('#xy-v').setAttribute('x1', 240 + x); $('#xy-v').setAttribute('x2', 240 + x); $('#xy-v').setAttribute('y2', 180 - y); };
  $$('[data-go]').forEach(b => { b.onclick = () => { d = b.dataset.go; x += { left: -40, right: 40 }[d] || 0; y += { up: 40, down: -40 }[d] || 0; x = Math.max(-200, Math.min(200, x)); y = Math.max(-120, Math.min(120, y)); draw(); }; }); draw();
}
{ // sword reach
  const r = $('#reach'), draw = () => { const x = 130 + Number(r.value), hit = x - 38 < 205 + 46; $('#sw-mon').setAttribute('transform', `translate(${x} 0)`); $('#sw-zone').classList.toggle('hit', hit); $('#sw-say').textContent = hit ? 'HIT! The circles touch.' : 'Miss. The circles do not touch.'; }; r.oninput = draw; draw();
}
{ // the gingerbread's thoughts
  const say = { walk: ['"I can see the elf. Walk, walk, walk."', 'Point at the elf. Move 2 steps.', 'Changes when: the elf is close'], warn: ['"Got you! Lift the club..."', 'Stand still. Show the red circle.', 'Changes when: 0.6 seconds have passed'], hit: ['"WHACK!"', 'Is the elf still in the circle? Then it loses 5 health.', 'Changes when: straight away'], rest: ['"Phew. I need a breather."', 'Do nothing at all. Now is your chance!', 'Changes when: 1 second has passed'] };
  const pick = k => { $$('[data-state]').forEach(g => g.classList.toggle('now', g.dataset.state === k)); $('#think').innerHTML = `<b>${say[k][0]}</b><span>${say[k][1]}</span><em>${say[k][2]}</em>`; };
  $$('[data-state]').forEach(g => { g.onclick = () => pick(g.dataset.state); }); pick('walk');
}
{ // letters to rooms
  const map = ['#########', '#T.....T#', '#...g...#', '#.......D', '#..E....#', '#.....g.#', '#T.....T#', '#########'], C = { '#': '#5e6f94', '.': '#94a8c8', D: '#4dff88' }, pic = { T: null, g: 'grunt-down', E: 'elf-down-stand' };
  $('#letters').textContent = map.join('\n'); let s = ''; map.forEach((row, r) => [...row].forEach((c, i) => { s += `<rect x="${i * 40}" y="${r * 40}" width="39" height="39" rx="5" fill="${C[c] || C['.']}"/>`; }));
  map.forEach((row, r) => [...row].forEach((c, i) => { if (c === 'T') s += `<path d="M${i * 40 + 20} ${r * 40 - 8}l17 40h-34z" fill="#1c8a48" stroke="#1b1230" stroke-width="2.5"/><circle cx="${i * 40 + 20}" cy="${r * 40 - 8}" r="5" fill="#ffc93c"/>`; if (pic[c]) s += `<image href="sprites/${pic[c]}.png" x="${i * 40 - 4}" y="${r * 40 - 24}" width="48" height="62"/>`; })); $('#tiles').innerHTML = s;
}
{ // broadcast
  const svg = $('#radio'); $('#shout').onclick = () => { svg.classList.remove('go'); void svg.getBoundingClientRect(); svg.classList.add('go'); };
}
{ // build plan, remembered on this device
  let done = []; try { done = JSON.parse(localStorage.getItem('guide-plan')) || []; } catch { /* private mode */ }
  $$('#plan input').forEach((c, i) => { c.checked = done.includes(i); c.onchange = () => { try { localStorage.setItem('guide-plan', JSON.stringify($$('#plan input').flatMap((q, k) => q.checked ? [k] : []))); } catch { /* private mode */ } }; });
}
const packs = { 'The elf': ['down', 'left', 'right', 'up'].flatMap(d => ['stand', 'walk1', 'walk2', 'attack'].map(p => `elf-${d}-${p}`)), Monsters: ['grunt', 'sprite', 'nutcracker', 'pudding', 'turkey', 'gremlin'].flatMap(m => ['down', 'left', 'right', 'attack'].map(p => `${m}-${p}`)), Bosses: ['king', 'general', 'mimic', 'terror', 'krampus'].flatMap(m => ['down', 'left', 'right', 'attack'].map(p => `${m}-${p}`)), Things: ['chest', 'chest-open', 'key', 'gift', 'heart', 'peppermint', 'pie'], Backdrops: [1, 2, 3, 4, 5].flatMap(f => [`room-floor${f}`, `room-boss${f}`]) };
$('#packs').innerHTML = Object.entries(packs).map(([t, l]) => `<h3>${t}</h3><div>${l.map(n => `<a href="sprites/${n}.png" download title="${n}"><img loading="lazy" src="sprites/${n}.png" alt="${n}"></a>`).join('')}</div>`).join('');
show(at);
