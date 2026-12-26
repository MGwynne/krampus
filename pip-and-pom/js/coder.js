// ---------------------------------------------------------------------------
// coder.js: the blocks on the screen.
//   codePage   the "Code" page in the Workshop, where you put blocks together by tapping
//   LiveCode   during a game: shows the blocks, and lights up the one that is running. Off until you press 🧩.
// ---------------------------------------------------------------------------
import { BLOCKS, READY, canAdd, choices, newBlock, palette } from './brain.js';
import { sfx } from './audio.js';

const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const copy = o => JSON.parse(JSON.stringify(o));
const nameOf = b => { const o = BLOCKS[b]; return `${o.icon} ${o.text.map(t => (o.of?.[t] ? '...' : t)).join(' ')}${o.or ? ', otherwise ...' : ''}`; };

// Draw a list of blocks. "tap" is for the Workshop: without it, the blocks are only to look at.
function draw(list, kind, design, deep, tap, seen) {
  const box = make('div', 'code-list');
  list.forEach((q, i) => {
    const o = BLOCKS[q.b], e = make('div', `code ${o.kind}`), head = make('div', 'code-head'); seen?.set(q, e); head.append(make('i', '', o.icon));
    for (const t of o.text) { if (!o.of?.[t]) { head.append(make('span', '', t)); continue; } const C = choices(q, t, kind, design), p = make(tap ? 'button' : 'b', 'pill', C[q[t]] ?? C.any); if (tap) p.onclick = ev => { ev.stopPropagation(); const K = Object.keys(C); q[t] = K[(K.indexOf(q[t]) + 1) % K.length]; tap.changed(); }; head.append(p); }
    e.append(head); if (tap) { head.onclick = () => tap.pick(list, i, deep); if (tap.at.list === list && tap.at.i === i && !tap.at.end) { e.classList.add('picked-code'); head.append(tap.tools(list, i, deep)); } }
    if (o.holds) e.append(draw(q.in, kind, design, deep + 1, tap, seen)); if (o.or) e.append(make('div', 'code-or', 'otherwise'), draw(q.or, kind, design, deep + 1, tap, seen)); box.append(e);
  });
  if (tap && deep) { const b = make('button', 'code-here' + (tap.at.list === list && tap.at.end ? ' on' : ''), tap.at.list === list && tap.at.end ? 'the next block goes here' : '＋'); b.onclick = () => tap.pick(list, list.length - 1, deep, true); box.append(b); }
  return box;
}

export function codePage(shop, design, kind) {
  const hero = kind === 'hero', who = make('div', 'field'), row = make('div', 'opts'), code = design.code, out = [who], again = () => { shop.save(); shop.show(); };
  who.append(make('h4', '', hero ? 'Who plays this elf?' : 'What tells it what to do?'), row);
  const start = L => { design.code = { on: true, does: copy(L) }; shop.cursor = null; again(); };
  row.append(shop.option({ icon: hero ? '🎮' : '🎲', name: hero ? 'You do' : 'It does it by itself' }, !code?.on, () => { if (code) code.on = false; again(); }), shop.option({ icon: '🧩', name: 'Your code' }, !!code?.on, () => { if (code) { code.on = true; again(); } else start(Object.values(READY[kind])[0]); }));
  if (!code?.on) return out;
  const ready = make('div', 'field'), rr = make('div', 'opts'); ready.append(make('h4', '', 'Start from a ready-made one'), rr);
  for (const [name, L] of Object.entries(READY[kind])) rr.append(shop.button(name, 'opt', b => { if (!b.sure) { b.sure = true; b.textContent = `${name}: swap it?`; return; } start(L); })); rr.append(shop.button('🧹 Empty', 'opt', b => { if (!b.sure) { b.sure = true; b.textContent = '🧹 Really?'; return; } start([{ b: 'forever', in: [] }]); }));
  // Where does the next block go? At the end of "forever", until you tap somewhere else.
  const lists = new Set(), find = L => { lists.add(L); L.forEach(q => { if (q.in) find(q.in); if (q.or) find(q.or); }); }; find(code.does);
  if (!shop.cursor || !lists.has(shop.cursor.list)) shop.cursor = { list: code.does[0].in, i: code.does[0].in.length - 1, deep: 1, end: true }; const at = shop.cursor; if (at.end) at.i = at.list.length - 1;
  const small = (t, label, fn) => { const b = make('button', 'code-tool', t); b.setAttribute('aria-label', label); b.onclick = e => { e.stopPropagation(); fn(); }; return b; };
  const tap = {
    at, changed: () => { sfx('menu'); again(); }, pick: (list, i, deep, end = false) => { sfx('menu'); shop.cursor = { list, i, deep, end }; shop.show(); },
    tools: (list, i) => { const t = make('span', 'code-tools'), first = list === code.does ? 1 : 0, move = k => { const j = i + k; if (i < first || j < first || j >= list.length) { sfx('no'); return; } [list[i], list[j]] = [list[j], list[i]]; at.i = j; tap.changed(); }; if (list[i].b !== 'forever') t.append(small('⬆️', 'Up', () => move(-1)), small('⬇️', 'Down', () => move(1)), small('🗑️', 'Take away', () => { list.splice(i, 1); shop.cursor = null; tap.changed(); })); return t; },
  };
  const page = make('div', 'field'); page.append(make('h4', '', 'Your code. Tap ＋ to choose where the next block goes'), draw(code.does, kind, design, 0, tap)); out.push(ready, page);
  const bar = make('div', 'code-bar'); for (const b of palette(kind)) { const e = shop.button(nameOf(b), `code ${BLOCKS[b].kind}`, () => {
    const q = newBlock(b, kind, design), hat = BLOCKS[b].kind === 'hat', c = shop.cursor; if (!canAdd(code, hat ? 0 : c.deep)) { sfx('no'); shop.say('That is a lot of blocks! No more fit here.'); return; }
    if (hat) code.does.push(q); else if (c.list === code.does) code.does[c.i].in.push(q); else c.list.splice(c.i + 1, 0, q);
    if (q.in) shop.cursor = { list: q.in, i: -1, deep: hat ? 1 : (c.list === code.does ? 2 : c.deep + 1), end: true }; else if (c.list === code.does && !hat) shop.cursor = { list: code.does[c.i].in, i: 0, deep: 1, end: true }; else if (!c.end) c.i++; again();
  }); bar.append(e); } shop.codeBar = shop.codeBar || 0; bar.scrollLeft = 0; bar.onscroll = () => { shop.codeBar = bar.scrollLeft; }; requestAnimationFrame(() => { bar.scrollLeft = shop.codeBar; }); out.push(bar);
  return out;
}

export class LiveCode {
  constructor(game) {
    this.game = game; this.on = false; this.who = null; this.views = []; this.button = document.getElementById('btn-code'); this.box = document.getElementById('live-code'); const head = make('div', 'live-head'), arrow = (t, k, label) => { const b = make('button', '', t); b.setAttribute('aria-label', label); b.onclick = () => this.next(k); return b; };
    this.title = make('b'); this.arrows = [arrow('◀', -1, 'The one before'), arrow('▶', 1, 'The next one')]; head.append(this.arrows[0], this.title, this.arrows[1]); this.body = make('div', 'live-body'); this.box.append(head, this.body, make('div', 'live-tip', 'Tap a monster or an elf to see its code')); this.button.onclick = () => this.toggle();
    this.marks = [0, 1].map(() => { const m = make('div', 'code-mark hidden', '🧩'); document.getElementById('view').after(m); return m; });
    addEventListener('pointerdown', e => { if (this.showing && !e.target.closest?.('button, .pad, .round, .screen, #live-code')) this.tapped(e.clientX, e.clientY); });
  }
  get showing() { const { game } = this; return this.on && !!game.mine && !!game.coded && ['playing', 'cards'].includes(game.state) && !game.open; }
  toggle() { this.on = !this.on; sfx('menu'); this.button.classList.toggle('on', this.on); }
  reset() { this.on = false; this.who = null; this.shown = null; this.views = []; this.button.classList.remove('on'); }
  // Everybody with code who is awake in a room with an elf in it: the elves first, then every monster, one by one.
  all() { const { players, enemies } = this.game, rooms = players.map(p => p.room); return [...players, ...enemies.filter(e => e.state !== 'dying' && e.state !== 'sleep' && rooms.includes(e.room))].filter(q => q.brain); }
  next(k) { const L = this.all(); if (L.length) this.who = L[(L.indexOf(this.who) + k + L.length) % L.length]; sfx('menu'); }
  // Which one is nearest to your finger?
  tapped(x, y) {
    const { game } = this; let best = null, low = 60;
    this.views.forEach(v => { if (!v || x < v.left || x > v.left + v.width) return; for (const q of [...game.players, ...game.enemies]) { if (q.state === 'dying' || q.state === 'sleep') continue; const at = v.toScreen(q.x, q.isBoss ? 1.4 : 0.7, q.z), d = Math.hypot(at.x + v.left - x, at.y - y) - (q.isBoss ? 40 : 0); if (at.seen && d < low) { low = d; best = q; } } });
    if (!best) return; if (best.brain) { this.who = best; sfx('menu'); } else game.fx.text(best.x, best.tall || 1.9, best.z, 'No code', 'xp');
  }
  // game.js tells us how each half of the screen is drawn, so the 🧩 can sit on top of the one you picked.
  view(i, toScreen, left, width) {
    this.views[i] = { toScreen, left, width }; const m = this.marks[i], q = this.showing && this.who, at = q && toScreen(q.x, q.isBoss ? 3.4 : 2.1, q.z), see = !!at && at.x > -20 && at.x < width + 20 && toScreen(q.x, 0.5, q.z).seen; m.classList.toggle('hidden', !see); if (see) m.style.transform = `translate(${left + at.x}px, ${Math.max(34, at.y)}px) translate(-50%, -100%)`;
  }
  update() {
    const { game } = this, show = this.showing; this.button.hidden = !(game.mine && game.coded && ['playing', 'cards', 'paused'].includes(game.state)); this.box.classList.toggle('hidden', !show); if (!show) { this.marks.forEach(m => m.classList.add('hidden')); return; }
    const L = this.all(); this.arrows.forEach(b => { b.hidden = L.length < 2; });
    if (!L.length) { this.who = this.shown = null; this.title.textContent = 'Nobody with code is awake here'; this.body.replaceChildren(); return; }
    if (!L.includes(this.who)) this.who = L[0]; const { brain } = this.who, name = this.who.name || brain.design.name, title = `${name}${L.length > 1 ? ` (${L.indexOf(this.who) + 1} of ${L.length})` : ''}`; if (this.title.textContent !== title) this.title.textContent = title;
    if (this.shown !== brain) { this.shown = brain; this.seen = new Map(); this.body.replaceChildren(draw(brain.code.does, brain.kind, brain.design, 0, null, this.seen)); this.body.scrollTop = 0; this.was = null; }
    if (this.was === brain.now) return; this.seen.get(this.was)?.classList.remove('lit'); this.was = brain.now; const e = this.seen.get(brain.now); if (!e) return; e.classList.add('lit');
    const a = e.getBoundingClientRect(), b = this.body.getBoundingClientRect(); if (a.top < b.top || a.top + 30 > b.bottom) this.body.scrollTop += a.top - b.top - 40;
  }
}
