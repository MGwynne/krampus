// ---------------------------------------------------------------------------
// coder.js: the blocks on the screen.
//   codePage   the "Code" page in the Workshop, where you put blocks together by tapping
//   LiveCode   during a game: shows the blocks, and lights up the one that is running. Off until you press 🧩.
// ---------------------------------------------------------------------------
import { BLOCKS, MOST_MINE, PARTS, READY, blockName, canAdd, choices, cleanCode, cleanList, cleanMine, newBlock, nowCode, palette } from './brain.js';
import { CHALLENGES, HELP } from './help.js';
import { sfx } from './audio.js';

const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const copy = o => JSON.parse(JSON.stringify(o));
const nameOf = b => { const o = BLOCKS[b]; return `${o.icon} ${o.text.map(t => (o.of?.[t] ? '...' : t)).join(' ')}${o.or ? ', otherwise ...' : ''}`; };
// The palette, one drawer at a time.
const DRAWERS = { big: ['⭐', 'Big'], move: ['👟', 'Move'], fight: ['⚔️', 'Do'], control: ['❓', 'If'], mine: ['🧱', 'Mine'] };
const drawerOf = b => (['fetch', 'explore'].includes(b) ? 'big' : BLOCKS[b].kind === 'hat' ? 'control' : BLOCKS[b].kind);

// Draw a list of blocks. "tap" is for the Workshop: without it, the blocks are only to look at.
function draw(list, who, deep, tap, seen) {
  const box = make('div', 'code-list');
  list.forEach((q, i) => {
    const o = BLOCKS[q.b], e = make('div', `code ${o.kind}`), head = make('div', 'code-head'), here = tap && tap.at.list === list && tap.at.i === i && !tap.at.end; seen?.set(q, e); head.append(make('i', '', o.icon)); let open = null;
    for (const t of o.text) {
      if (!o.of?.[t]) { head.append(make('span', '', t)); continue; } const C = choices(q, t, who), p = make(tap ? 'button' : 'b', 'pill', C[q[t]] ?? C.any ?? '?'); head.append(p); if (!tap) continue;
      const on = tap.at.pill?.q === q && tap.at.pill.t === t; p.onclick = ev => { ev.stopPropagation(); tap.pill(list, i, deep, on ? null : { q, t }); };
      if (on) { open = make('div', 'pill-list'); for (const [k, text] of Object.entries(C)) { const b = make('button', 'pill' + (k === q[t] ? ' on' : ''), text); b.onclick = ev => { ev.stopPropagation(); q[t] = k; tap.at.pill = null; tap.changed(); }; open.append(b); } }
    }
    e.append(head); if (open) e.append(open); if (tap) { head.onclick = () => tap.pick(list, i, deep); if (here) { e.classList.add('picked-code'); head.append(tap.tools(list, i, deep)); } }
    if (o.holds) e.append(draw(q.in, who, deep + 1, tap, seen)); if (o.or) e.append(make('div', 'code-or', 'otherwise'), draw(q.or, who, deep + 1, tap, seen)); box.append(e);
  });
  if (tap && deep) { const on = tap.at.list === list && tap.at.end, b = make('button', 'code-here' + (on ? ' on' : ''), on ? 'the next block goes here' : '＋'); b.onclick = () => tap.pick(list, list.length - 1, deep, true); box.append(b); }
  return box;
}

let clip = null;                                   // what you copied. It stays when you go to another monster
export function codePage(shop, design, kind) {
  const D = shop.designs, mine = D.blocks, who = { kind, design, mine }, hero = kind === 'hero', first = make('div', 'field'), row = make('div', 'opts'), code = design.code, out = [first], again = () => { shop.save(); shop.show(); };
  first.append(make('h4', '', hero ? 'Who plays this elf?' : 'What tells it what to do?'), row);
  const start = L => { design.code = cleanCode({ on: true, does: copy(L) }, kind, design, mine); shop.cursor = null; again(); };
  const ready = hero ? READY.hero : { '🔍 What it does by itself': nowCode(kind, design), ...READY[kind] }, begin = hero && D.heroes.indexOf(design) === 1 ? READY.hero['🤝 Helper'] : Object.values(ready)[0];
  row.append(shop.option({ icon: hero ? '🎮' : '🎲', name: hero ? 'You do' : 'It does it by itself' }, !code?.on, () => { if (code) code.on = false; again(); }), shop.option({ icon: '🤖', name: 'Your code' }, !!code?.on, () => { if (code) { code.on = true; again(); } else start(begin); }), shop.button('❓', 'opt help-me', () => showHelp(shop)));
  if (!code?.on) {
    if (hero) { first.append(make('p', 'tip', 'With code, this elf plays by itself. Choose 2 players and give one elf code: you play the other one on the whole screen, with a robot friend.')); return out; }
    const now = make('div', 'field'); now.append(make('h4', '', 'What it does now, in blocks'), draw(nowCode(kind, design), who, 0)); const b = make('div', 'opts'); b.append(shop.button(code ? '✏️ Go back to your code' : '✏️ Change it', 'opt', () => { if (code) { code.on = true; again(); } else start(begin); })); now.append(b); out.push(now); return out;
  }
  const from = make('div', 'field'), rr = make('div', 'opts'), sure = (b, text, fn) => { if (!b.sure) { b.sure = true; b.textContent = text; return; } fn(); }; from.append(make('h4', '', 'Start from a ready-made one'), rr);
  for (const [name, L] of Object.entries(ready)) rr.append(shop.button(name, 'opt', b => sure(b, `${name}: swap it?`, () => start(L)))); rr.append(shop.button('🧹 Empty', 'opt', b => sure(b, '🧹 Really?', () => start([{ b: 'forever', in: [] }]))));

  // Where does the next block go? At the end of "forever", until you tap somewhere else. "own" is one of your own blocks.
  const lists = new Map(), find = (L, own) => { lists.set(L, own); L.forEach(q => { if (q.in) find(q.in, own); if (q.or) find(q.or, own); }); }; find(code.does, null); mine.forEach(m => find(m.does, m));
  if (!shop.cursor || !lists.has(shop.cursor.list)) shop.cursor = { list: code.does[0].in, i: 0, deep: 1, end: true }; const at = shop.cursor; if (at.end) at.i = at.list.length - 1;
  const own = lists.get(at.list), ownWho = m => ({ kind: 'my', mine: mine.slice(0, mine.indexOf(m)) }), here = own ? ownWho(own) : who, full = () => { sfx('no'); shop.say('That is a lot of blocks! No more fit here.'); };
  const small = (t, label, fn) => { const b = make('button', 'code-tool', t); b.setAttribute('aria-label', label); b.onclick = e => { e.stopPropagation(); fn(); }; return b; };
  // Put some blocks in, after the one you picked or where the next block goes.
  const add = (L, go = true) => {
    const hats = L.filter(q => BLOCKS[q.b].kind === 'hat'), rest = L.filter(q => BLOCKS[q.b].kind !== 'hat'); if (hats.length) { if (!canAdd(code.does, 0, hats)) return full(); code.does.push(...hats); if (go) shop.cursor = { list: hats[0].in, i: -1, deep: 1, end: true }; }
    if (rest.length) {
      const c = shop.cursor, hat = c.list === code.does, list = hat ? code.does[c.i].in : c.list, deep = hat ? 1 : c.deep, i = hat ? list.length : c.i + 1; if (!canAdd(own ? own.does : code.does, deep, rest)) return full();
      list.splice(i, 0, ...rest); const q = rest[0]; shop.cursor = go && q.in ? { list: q.in, i: -1, deep: deep + 1, end: true } : { list, i: i + rest.length - 1, deep, end: hat || c.end };
    } sfx('menu'); again();
  };
  const parts = q => (q.b === 'my' ? mine.find(m => m.id === q.k)?.does : PARTS[own ? 'monster' : kind][q.b]);
  const tap = {
    at, changed: () => { sfx('menu'); again(); }, pick: (list, i, deep, end = false) => { sfx('menu'); shop.cursor = { list, i, deep, end }; shop.show(); }, pill: (list, i, deep, pill) => { sfx('menu'); shop.cursor = { list, i, deep, pill }; shop.show(); },
    tools: (list, i, deep) => {
      const t = make('span', 'code-tools'), q = list[i], low = list === code.does ? 1 : 0, move = k => { const j = i + k; if (i < low || j < low || j >= list.length) { sfx('no'); return; } [list[i], list[j]] = [list[j], list[i]]; at.i = j; tap.changed(); };
      if (q.b !== 'forever') t.append(small('⬆️', 'Up', () => move(-1)), small('⬇️', 'Down', () => move(1)));
      t.append(small('📋', 'Copy', () => { clip = copy(q.b === 'forever' ? q.in : [q]); if (!clip.length) { clip = null; sfx('no'); return; } sfx('good'); shop.say('Copied! 📋 Paste puts it where the next block goes.'); shop.show(); }));
      const inside = parts(q); if (inside) t.append(small('🔓', 'Open it up', () => { if (!canAdd(own ? own.does : code.does, deep, inside)) return full(); list.splice(i, 1, ...copy(inside)); shop.say('This is what was inside!'); tap.changed(); }));
      t.append(small('❓', 'What does it do?', () => showHelp(shop, q.b))); if (q.b !== 'forever') t.append(small('🗑️', 'Take away', () => { list.splice(i, 1); shop.cursor = null; tap.changed(); })); return t;
    },
  };
  const page = make('div', 'field'); page.append(make('h4', '', 'Your code. Tap ＋ to choose where the next block goes'), draw(code.does, who, 0, tap)); out.push(from, page);

  // The blocks you made yourself. Every elf, monster and boss in this game can use them.
  const box = make('div', 'field'); box.append(make('h4', '', '🧱 My own blocks')); if (!mine.length) box.append(make('p', 'tip', 'Make a block of your own, and use it as often as you like: here, and in any other elf, monster or boss.'));
  for (const m of mine) {
    const e = make('div', 'code mine'), head = make('div', 'code-head'), i = make('input'); i.type = 'text'; i.maxLength = 18; i.value = m.name; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', 'The name of this block'); i.onchange = () => { m.name = blockName(i.value); again(); }; i.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === 'Escape') i.blur(); };
    // Without it, everything that used it has to go too.
    const bin = make('button', 'code-tool', '🗑️'); bin.setAttribute('aria-label', 'Throw this block away'); bin.onclick = () => sure(bin, 'Really?', () => { D.blocks = cleanMine(mine.filter(q => q !== m)); for (const [L, k] of [[D.heroes, 'hero'], [D.monsters, 'monster'], [D.bosses, 'boss']]) for (const d of L) if (d.code) d.code = cleanCode(d.code, k, d, D.blocks); shop.cursor = null; sfx('menu'); again(); });
    head.append(make('i', '', '🧱'), i, bin); e.append(head, draw(m.does, ownWho(m), 1, tap)); box.append(e);
  }
  const makeOne = () => { if (mine.length >= MOST_MINE) return full(); let n = 1; while (mine.some(m => m.id === 'k' + n)) n++; const m = { id: 'k' + n, name: mine.length ? `my block ${n}` : 'my block', does: [] }; mine.push(m); shop.cursor = { list: m.does, i: -1, deep: 1, end: true }; shop.scrollTo = '.code.mine:last-of-type'; again(); };
  const more = make('div', 'opts'); more.append(shop.button('➕ Make a block', 'opt', makeOne)); box.append(more); out.push(box);

  const dock = make('div', 'code-dock'), tabs = make('div', 'code-tabs'), bar = make('div', 'code-bar'), now = shop.drawer ??= 'big'; for (const [k, [icon, name]] of Object.entries(DRAWERS)) tabs.append(shop.button(`${icon} ${name}`, 'code-tab' + (k === now ? ' on' : ''), () => { shop.drawer = k; shop.codeBar = 0; shop.show(); }));
  if (clip) tabs.append(shop.button('📋 Paste', 'code-tab paste', () => { const hats = cleanList(clip, here, 0), rest = cleanList(clip, here, 1), L = [...hats, ...rest]; if (!L.length || (own && hats.length)) { sfx('no'); shop.say('Those blocks do not fit here.'); return; } add(L, false); }));
  if (now === 'mine') { for (const m of here.mine) bar.append(shop.button(`🧱 ${m.name}`, 'code mine', () => add([{ b: 'my', k: m.id }]))); bar.append(shop.button('➕ Make a block', 'code', makeOne)); }
  else for (const b of palette(kind)) if (drawerOf(b) === now) bar.append(shop.button(nameOf(b), `code ${BLOCKS[b].kind}`, () => add([newBlock(b, here)])));
  bar.onscroll = () => { shop.codeBar = bar.scrollLeft; }; dock.append(tabs, bar); out.push(dock);
  requestAnimationFrame(() => { bar.scrollLeft = shop.codeBar || 0; if (shop.scrollTo) { [...document.querySelectorAll('#shop-form .code.mine')].filter(e => e.querySelector('input')).pop()?.scrollIntoView({ block: 'center' }); shop.scrollTo = null; } }); return out;
}

// The ❓ page: how it works, some challenges, and every block with a sentence and an example.
function showHelp(shop, b = null) {
  const box = document.getElementById('shop-help'), body = document.getElementById('shop-help-body'), { kind } = shop.kindNow, who = { kind: 'my', mine: [] }, about = make('div', 'help-block'), tell = b => { const [text, example] = HELP[b]; about.replaceChildren(make('h3', '', nameOf(b).replace('🧱 ...', '🧱 Your own block')), make('p', '', text)); if (example) about.append(make('p', 'tip', 'For example:'), draw(copy(example), who, 1)); body.scrollTop = 0; };
  const list = make('div', 'opts'); for (const k of ['forever', ...palette(kind), 'my']) { const e = make('button', `code ${BLOCKS[k].kind}`, k === 'my' ? '🧱 your own block' : nameOf(k)); e.onclick = () => { sfx('menu'); tell(k); }; list.append(e); }
  about.append(make('h3', '', 'How does it work?')); for (const t of ['Everything inside "forever" is done from top to bottom, again and again.', 'Tap a block to move it, copy it, open it up or take it away. Tap the white part to change it.', '⭐ Big blocks do a lot in one go. 🔓 shows you what is inside.', 'While you play, 🧩 shows the blocks at work.']) about.append(make('p', '', t));
  const tries = make('div', ''); tries.append(make('h3', '', 'Can you...?')); for (const [name, text] of CHALLENGES) { const p = make('p'); p.append(make('b', '', name + ' '), text); tries.append(p); }
  body.replaceChildren(about, make('h3', '', 'Tap a block to see what it does'), list, tries); if (b) tell(b); box.classList.remove('hidden'); body.scrollTop = 0; document.getElementById('shop-help-ok').onclick = () => { sfx('menu'); box.classList.add('hidden'); };
}

export class LiveCode {
  constructor(game) {
    this.game = game; this.on = false; this.who = null; this.views = []; this.button = document.getElementById('btn-code'); this.box = document.getElementById('live-code'); const head = make('div', 'live-head'), arrow = (t, k, label) => { const b = make('button', '', t); b.setAttribute('aria-label', label); b.onclick = () => this.next(k); return b; };
    this.title = make('b'); this.arrows = [arrow('◀', -1, 'The one before'), arrow('▶', 1, 'The next one')]; head.append(this.arrows[0], this.title, this.arrows[1]); this.body = make('div', 'live-body'); this.box.append(head, this.body, make('div', 'live-tip', 'Tap a monster or an elf to see its code')); this.button.onclick = () => this.toggle();
    this.marks = [0, 1].map(() => { const m = make('div', 'code-mark hidden', '🧩'); document.getElementById('view').after(m); return m; });
    // Every elf on code wears a little sign, so you can always see who is a robot.
    this.signs = [0, 1].map(() => [0, 1].map(() => { const m = make('div', 'bot-sign hidden', '🤖'); document.getElementById('view').after(m); return m; }));
    addEventListener('pointerdown', e => { if (this.showing && !e.target.closest?.('button, .pad, .round, .screen, #live-code')) this.tapped(e.clientX, e.clientY); });
  }
  get showing() { const { game } = this; return this.on && !!game.mine && !!game.coded && ['playing', 'cards'].includes(game.state) && !game.open; }
  toggle() { this.on = !this.on; sfx('menu'); this.button.classList.toggle('on', this.on); }
  reset() { [...this.signs.flat(), ...this.marks].forEach(m => m.classList.add('hidden')); this.on = false; this.who = null; this.shown = null; this.views = []; this.button.classList.remove('on'); }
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
  view(i, toScreen, left, width, first) {
    this.signs[i].forEach((m, k) => { const p = this.game.players[k], on = p?.brain && ['playing', 'cards'].includes(this.game.state) && !(first && k === i), at = on && toScreen(p.x, 2.05, p.z), see = !!at && at.seen && at.x > 0 && at.x < width; m.classList.toggle('hidden', !see); if (see) { m.style.setProperty('--me', p.i ? '#5aa9ff' : '#ff9a3c'); m.style.transform = `translate(${left + at.x}px, ${at.y}px) translate(-50%, -100%)`; } });
    this.views[i] = { toScreen, left, width }; const m = this.marks[i], q = this.showing && this.who, at = q && toScreen(q.x, q.isBoss ? 3.4 : q.s ? 2.9 : 2.1, q.z), see = !!at && at.x > -20 && at.x < width + 20 && toScreen(q.x, 0.5, q.z).seen; m.classList.toggle('hidden', !see); if (see) m.style.transform = `translate(${left + at.x}px, ${Math.max(34, at.y)}px) translate(-50%, -100%)`;
  }
  update() {
    if (!['playing', 'cards'].includes(this.game.state)) this.signs.flat().forEach(m => m.classList.add('hidden'));
    const { game } = this, show = this.showing; this.button.hidden = !(game.mine && game.coded && ['playing', 'cards', 'paused'].includes(game.state)); this.box.classList.toggle('hidden', !show); if (!show) { this.marks.forEach(m => m.classList.add('hidden')); return; }
    const L = this.all(); this.arrows.forEach(b => { b.hidden = L.length < 2; });
    if (!L.length) { this.who = this.shown = null; this.title.textContent = 'Nobody with code is awake here'; this.body.replaceChildren(); return; }
    if (!L.includes(this.who)) this.who = L[0]; const { brain } = this.who, name = this.who.name || brain.design.name, title = `${name}${L.length > 1 ? ` (${L.indexOf(this.who) + 1} of ${L.length})` : ''}`; if (this.title.textContent !== title) this.title.textContent = title;
    if (this.shown !== brain) { this.shown = brain; this.seen = new Map(); this.body.replaceChildren(draw(brain.code.does, { kind: brain.kind, design: brain.design, mine: brain.mine }, 0, null, this.seen)); this.body.scrollTop = 0; this.was = null; }
    if (this.was === brain.now) return; this.seen.get(this.was)?.classList.remove('lit'); this.was = brain.now; const e = this.seen.get(brain.now); if (!e) return; e.classList.add('lit');
    const a = e.getBoundingClientRect(), b = this.body.getBoundingClientRect(); if (a.top < b.top || a.top + 30 > b.bottom) this.body.scrollTop += a.top - b.top - 40;
  }
}
