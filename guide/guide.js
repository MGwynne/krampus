import { $, $$, ticks } from './deck.js';
// ---- toys ----
const labels = $('#labels'); $('#label-btn').onclick = () => labels.classList.toggle('on');
{ // x and y: MakeCode's screen is 160 across and 120 down, and starts at the top left
  let x = 80, y = 60, d = 'down'; const elf = $('#xy-elf'), set = (e, o) => { for (const k in o) $(e).setAttribute(k, o[k]); };
  const draw = () => { elf.setAttribute('transform', `translate(${x * 3} ${y * 3})`); $('#xy-img').setAttribute('href', `sprites/elf-${d}-stand.png`); $('#xy-text').textContent = `x: ${x}   y: ${y}`; set('#xy-h', { x1: 0, x2: x * 3, y1: y * 3, y2: y * 3 }); set('#xy-v', { x1: x * 3, x2: x * 3, y1: 0, y2: y * 3 }); };
  $$('[data-go]').forEach(b => { b.onclick = () => { d = b.dataset.go; x += { left: -10, right: 10 }[d] || 0; y += { up: -10, down: 10 }[d] || 0; x = Math.max(10, Math.min(150, x)); y = Math.max(20, Math.min(110, y)); draw(); }; }); draw();
}
{ // sword reach
  const r = $('#reach'), draw = () => { const x = 130 + Number(r.value), hit = x - 38 < 205 + 46; $('#sw-mon').setAttribute('transform', `translate(${x} 0)`); $('#sw-zone').classList.toggle('hit', hit); $('#sw-say').textContent = hit ? 'HIT! The circles touch.' : 'Miss. The circles do not touch.'; }; r.oninput = draw; draw();
}
{ // the gingerbread's thoughts
  const say = { walk: ['"I can see the elf. Walk, walk, walk."', 'Follow the elf.', 'Changes when: the elf is close'], warn: ['"Got you! Lift the club..."', 'Stand still. Show the red circle.', 'Changes when: 0.6 seconds have passed'], hit: ['"WHACK!"', 'Is the elf still in the circle? Then it loses a life.', 'Changes when: straight away'], rest: ['"Phew. I need a breather."', 'Do nothing at all. Now is your chance!', 'Changes when: 1 second has passed'] };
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
ticks($('#plan'), 'guide-plan-2');
const packs = { 'The elf': ['down', 'left', 'right', 'up'].flatMap(d => ['stand', 'walk1', 'attack'].map(p => `elf-${d}-${p}`)), Monsters: ['grunt', 'sprite', 'nutcracker', 'pudding', 'turkey', 'gremlin'].flatMap(m => ['down', 'attack'].map(p => `${m}-${p}`)), Bosses: ['king', 'general', 'mimic', 'terror', 'krampus'].flatMap(m => ['down', 'attack'].map(p => `${m}-${p}`)), Things: ['chest', 'chest-open', 'key', 'gift', 'heart', 'peppermint', 'pie'] };
$('#packs').innerHTML = Object.entries(packs).map(([t, l]) => `<h3>${t}</h3><div>${l.map(n => `<span title="${n}"><img loading="lazy" src="sprites/${n}.png" alt="${n}"></span>`).join('')}</div>`).join('');
{ // the game loop, one turn at a time
  const say = ['Which buttons are down?', 'Move every sprite a tiny bit.', 'Is anything touching? Run those blocks.', 'Run your "on game update" blocks.', 'Draw the picture. Go again!']; let i = -1;
  const step = () => { i = (i + 1) % 5; $$('#loop [data-n]').forEach((g, k) => g.classList.toggle('now', k === i)); $('#loop-say').textContent = say[i]; };
  $('#loop-go').onclick = step; step();
}
