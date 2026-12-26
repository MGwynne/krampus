// ---------------------------------------------------------------------------
// hack.js: you are the hacker. Krampus keeps his Naughty List on a computer, and you break in and rub it out.
// Three little computers, with two locks each: a puzzle, and then a program with mistakes in it, for you to mend (hackcode.js).
// Each one gives away one button of the SECRET COMBO. The rest you have to work out at the big computer, once all three are open: it shows which buttons are right. A wrong try lets some viruses out.
//   PUZZLES: { title, help, start(), press(button), draw(box), think(seconds) }.   press says true when it is solved.
// Everything on the screen can be tapped, too.
// ---------------------------------------------------------------------------
import { Extra, plainRoom, written } from './extras.js';
import { MINIONS } from './config.js';
import { thing } from './models.js';
import { pick } from '../../game/js/actor.js';
import { sfx } from './audio.js';
import { CODES } from './hackcode.js';

const $ = id => document.getElementById(id), KEYS = { up: '⬆️', left: '⬅️', down: '⬇️', right: '➡️', attack: '⭐' }, ALL = Object.keys(KEYS), WAYS = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text }), mixed = L => L.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]), TUNE = { up: 'good', left: 'item', down: 'land', right: 'menu', attack: 'magic' };

// ------------------------------------------------------------ the puzzles ---
// Watch the lights, then press the same.
class Lights {
  title = '💡 Copy the lights!'; help = 'Watch... then press the same buttons.';
  constructor(hard) { this.L = [pick(ALL.slice(0, 4))]; while (this.L.length < 3 + hard) this.L.push(pick(ALL.slice(0, 4).filter(k => k !== this.L.at(-1)))); this.long = 2; this.show(); }
  show() { this.at = 0; this.t = 0.9; this.lit = null; this.watch = true; }
  think(dt) {
    if ((this.flash = Math.max(0, (this.flash || 0) - dt)) === 0 && !this.watch && this.lit) { this.lit = null; return true; } if (!this.watch || (this.t -= dt) > 0) return false;
    if (this.lit) { this.lit = null; this.t = 0.18; if (this.at >= this.long) this.watch = false; } else { this.lit = this.L[this.at++]; this.t = 0.55; sfx(TUNE[this.lit]); if (this.at === 1) this.got = 0; } return true;
  }
  press(a) { if (this.watch || !WAYS[a]) return false; this.lit = a; this.flash = 0.22; if (a !== this.L[this.got]) { sfx('no'); this.show(); return false; } sfx(TUNE[a]); if (++this.got < this.long) return false; if (this.long === this.L.length) return true; this.long++; this.show(); return false; }
  draw(box) { const g = make('div', 'hack-cross'); for (const k of ALL.slice(0, 4)) { const b = make('button', `hack-key at-${k}` + (this.lit === k ? ' lit' : ''), KEYS[k]); b.dataset.key = k; g.append(b); } box.append(g, make('p', 'hack-dots', this.watch ? '👀 Watch!' : `Your turn!  ${'🟢'.repeat(this.got)}${'⚪'.repeat(this.long - this.got)}`)); }
}
// Turn the pieces, until the light can run from the plug to the bulb.
class Wires {
  title = '🔌 Mend the wires!'; help = 'Turn the pieces, until the light gets to the bulb.';
  constructor(hard) {
    this.W = hard > 1 ? 5 : 4; this.H = 3; const { W, H } = this, way = []; let x = 0, y = 1; way.push([x, y]); while (x < W - 1) { const y2 = pick([0, 1, 2]); while (y !== y2) { y += Math.sign(y2 - y); way.push([x, y]); } x++; way.push([x, y]); } while (y !== 1) { y += Math.sign(1 - y); way.push([x, y]); }
    this.cells = Array.from({ length: W * H }, () => ({ ends: pick([[0, 2], [0, 1]]), turn: Math.floor(Math.random() * 4) })); way.forEach(([a, b], i) => { const p = way[i - 1] || [-1, 1], n = way[i + 1] || [W, 1], dir = q => [[0, -1], [1, 0], [0, 1], [-1, 0]].findIndex(v => v[0] === q[0] - a && v[1] === q[1] - b), e = [dir(p), dir(n)]; this.cells[b * W + a] = { ends: Math.abs(e[0] - e[1]) === 2 ? [0, 2] : [0, 1], turn: Math.floor(Math.random() * 4) }; });
    this.at = W; while (this.run()) for (const c of this.cells) c.turn = Math.floor(Math.random() * 4);
  }
  open(c) { return c.ends.map(e => (e + c.turn) % 4); }
  // Follow the light from the plug. Says true if it comes out at the bulb.
  run() { const { W, H, cells } = this; cells.forEach(c => { c.on = false; }); let x = 0, y = 1, from = 3; for (let n = 0; n < 40; n++) { if (x === W && y === 1) return true; if (x < 0 || y < 0 || x >= W || y >= H) return false; const c = cells[y * W + x], o = this.open(c); if (!o.includes(from) || c.on) return false; c.on = true; const to = o[0] === from ? o[1] : o[0]; x += [0, 1, 0, -1][to]; y += [-1, 0, 1, 0][to]; from = (to + 2) % 4; } return false; }
  think() { return false; }
  turn(i) { this.at = i; this.cells[i].turn = (this.cells[i].turn + 1) % 4; sfx('land'); return this.run(); }
  press(a) { const { W, H } = this, v = WAYS[a]; if (!v) return a === 'attack' && this.turn(this.at); const x = this.at % W + v[0], y = Math.floor(this.at / W) + v[1]; if (x >= 0 && y >= 0 && x < W && y < H) { this.at = y * W + x; sfx('menu'); } return false; }
  draw(box, tap) {
    const row = make('div', 'hack-row'), g = make('div', 'hack-wires'); g.style.gridTemplateColumns = `repeat(${this.W}, 1fr)`; this.run(); const P = [[50, 0], [100, 50], [50, 100], [0, 50]];
    this.cells.forEach((c, i) => { const [a, b] = this.open(c).map(e => P[e]), d = make('button', 'hack-wire' + (c.on ? ' on' : '') + (i === this.at ? ' here' : '')); d.innerHTML = `<svg viewBox="0 0 100 100"><path d="M${a} Q50 50 ${b}"/></svg>`; d.onclick = () => tap(() => this.turn(i)); g.append(d); }); row.append(make('span', 'hack-big', '🔌'), g, make('span', 'hack-big', '💡')); box.append(row);
  }
}
// A row of things that goes on and on. Which one is next?
class Next {
  title = '🤔 What comes next?'; help = 'Look at the row, and pick the next one.';
  constructor(hard) { this.need = 3; this.got = 0; this.hard = hard; this.fresh(); }
  fresh() { const S = mixed(['🎄', '🎁', '⛄', '🔔', '🍪', '🦌', '🧦', '🐱']), [a, b, c] = S, rule = pick([[a, b], [a, a, b], [a, b, b], ...(this.hard ? [[a, b, c], [a, b, a, c]] : [[a, b, c]])]), n = 6 + Math.floor(Math.random() * 2); this.row = Array.from({ length: n }, (_, i) => rule[i % rule.length]); this.right = rule[n % rule.length]; this.opts = mixed([this.right, ...S.filter(q => q !== this.right).slice(0, 2)]); this.at = 1; }
  think() { return false; }
  choose(i) { if (this.opts[i] !== this.right) { sfx('no'); this.fresh(); return false; } sfx('good'); if (++this.got >= this.need) return true; this.fresh(); return false; }
  press(a) { if (a === 'left' || a === 'right') { this.at = (this.at + (a === 'right' ? 1 : 2)) % 3; sfx('menu'); } return a === 'attack' && this.choose(this.at); }
  draw(box, tap) { box.append(make('div', 'hack-list', `${this.row.join('')}❓`)); const r = make('div', 'hack-row'); this.opts.forEach((o, i) => { const b = make('button', 'hack-key' + (i === this.at ? ' here' : ''), o); b.onclick = () => tap(() => this.choose(i)); r.append(b); }); box.append(r, make('p', 'hack-dots', '🟢'.repeat(this.got) + '⚪'.repeat(this.need - this.got))); }
}
// The secret combo. The clues you have found are already filled in at the top.
class Combo {
  title = '🔐 The secret combo'; help = '🟢 right!   🟡 it is in there, but in another place   ⚫ not that one';
  constructor(game) { this.g = game; this.now = []; }
  think() { return false; }
  press(a) {
    const { combo, tries } = this.g; if (!KEYS[a]) return false; this.now.push(a); sfx(TUNE[a]); if (this.now.length < combo.length) return false; const now = this.now, left = combo.filter((k, i) => k !== now[i]); this.now = [];
    tries.push({ now, marks: now.map((k, i) => { if (k === combo[i]) return '🟢'; const at = left.indexOf(k); if (at < 0) return '⚫'; left.splice(at, 1); return '🟡'; }) }); if (now.every((k, i) => k === combo[i])) return true; sfx('no'); this.g.wrong(); return false;
  }
  draw(box) {
    const { combo, clues, tries } = this.g, line = (L, cls) => { const r = make('div', 'hack-row ' + cls); r.append(...L.map(t => make('span', 'hack-slot', t))); return r; }; box.append(make('p', '', 'What you found out:'), line(combo.map((k, i) => (clues.has(i) ? KEYS[k] : '❓')), 'clue'));
    for (const t of tries.slice(innerHeight < 500 ? -1 : -3)) { const r = make('div', 'hack-row try'); t.now.forEach((k, i) => { const s = make('span', 'hack-slot', KEYS[k]); s.append(make('i', '', t.marks[i])); r.append(s); }); box.append(r); }
    box.append(line(combo.map((_, i) => KEYS[this.now[i]] || '·'), 'now')); const keys = make('div', 'hack-row'); for (const k of ALL) { const b = make('button', 'hack-key', KEYS[k]); b.dataset.key = k; keys.append(b); } box.append(keys);
  }
}

// --------------------------------------------------------------- the game ---
const PUZZLES = [Lights, Wires, Next], OK = ['ACCESS GRANTED!', 'You are IN!', 'Beep boop. Hello, boss!'];
export class Hack extends Extra {
  wardrobe = true;
  start() {
    const { game: g } = this, R0 = (at, seed, o = {}) => { const map = plainRoom(15, 11, { layout: 'open', amount: 4, ...o }, seed); for (let r = 1; r < 5; r++) for (let c = 5; c < 10; c++) if ('oO'.includes(map[r][c])) map[r][c] = '.'; return { at, map: written(map), boss: o.boss }; }, start = R0([0, 0], 31, { amount: 3 }); start.map[7] = start.map[7].slice(0, 3) + '@' + start.map[7].slice(4); this.hard = { easy: 0, normal: 1, hard: 2, extreme: 2 }[g.modeName]; this.puzzle = null;
    this.floor({ name: "Krampus's computer", theme: 'cyber', rooms: { start, a: R0([1, 0], 32, { layout: 'posts' }), b: R0([1, 1], 33, { layout: 'ring' }), boss: { ...R0([2, 1], 35, { boss: true, amount: 2 }), look: 'glitch' } }, doors: [['start', 'e', 'a'], ['a', 's', 'b'], ['b', 'e', 'boss']] }, this.mine(), { song: 'dark', intro: 'You are the hacker! Crack the little computers, and mend their code. Each one gives away a bit of the secret combo.' });
    const R = g.world.rooms, more = g.solo ? 0 : 1, add = (t, x, z, r) => this.virus(t, x, z, r); this.crowd(R.a, ['crossCard', 'giftHop', 'crossCard', ...Array(more).fill('giftHop')], add, 1, 'w'); this.crowd(R.b, ['giftHop', 'crossCard', 'snowThrow', 'crossCard', ...Array(more).fill('giftHop')], add, 2, 'n'); this.settle();
    const n = [3, 4, 4, 5][['easy', 'normal', 'hard', 'extreme'].indexOf(g.modeName)]; this.combo = Array.from({ length: n }, () => pick(ALL)); if (new Set(this.combo).size < 2) this.combo[0] = ALL.find(k => k !== this.combo[1]); this.clues = new Set(); this.tries = []; const spots = mixed(this.combo.map((_, i) => i)), kinds = mixed(PUZZLES), codes = mixed(CODES);
    this.screens = [R.start, R.a, R.b].map((r, i) => this.computer(r, 1, { locks: [kinds[i], codes[i]], lock: 0, clue: n > 3 || i < 2 ? spots[i] : -1 })); this.main = this.computer(R.boss, 1.7, { main: true }); g.hud.banner('Hacker Elves', 'Shhh! Break into the computer');
  }
  virus(t, x, z, r) { return this.minion(t, x, z, r, { ...MINIONS[t], xp: 0, size: 0.9 }); }
  computer(r, size, more) {
    const { game: g } = this, o = thing('computer'), q = { x: r.x, z: r.z0 + 1.2, room: r, range: 1.6 + size * 0.5, done: false, ...more }; o.scale.setScalar(size); o.position.set(q.x, 0, q.z); g.scene.add(o); g.extras.push(o); g.world.bumpers.push({ x: q.x, z: q.z, r: 0.6 * size });
    q.label = () => (g.state !== 'playing' || q.done ? '' : g.enemies.some(e => e.room === r && !['dying', 'sleep'].includes(e.state)) ? '👾 The viruses first!' : q.main && this.screens.some(s => !s.done) ? '🔒 Crack the small computers first' : '💻 Hack it!'); q.use = () => { if (q.done || !q.label().startsWith('💻')) { sfx('no'); return; } this.open(q); }; return g.addThing(q);
  }
  // ---------------------------------------------------------- the screen ---
  open(q) { const { game: g } = this; if (g.state !== 'playing') return; this.at = q; this.puzzle = q.main ? new Combo(this) : (q.puzzle ??= new q.locks[q.lock](this.hard)); this.wait = 0; g.state = 'hack'; g.input.letGo(); document.body.classList.add('hacking'); sfx('magic'); this.draw(); }
  close() { const { game: g } = this; this.puzzle = null; document.body.classList.remove('hacking'); if (g.state === 'hack') g.state = 'playing'; g.input.letGo(); }
  draw(done = '') {
    const box = $('hack'), y = box.firstChild?.scrollTop || 0, P = make('div', 'hack-screen' + (done ? ' done' : '')); if (done) P.append(make('h2', '', done), make('p', 'hack-list', this.more ? '🔓 One lock is open. Now mend the code!' : this.at.main ? '🎄🎁🎄' : this.at.clue >= 0 ? `Clue: number ${this.at.clue + 1} is ${KEYS[this.combo[this.at.clue]]}` : 'No more clues here!')); else { P.append(make('h2', '', this.puzzle.title), make('p', '', this.puzzle.help)); this.puzzle.draw(P, fn => this.after(fn())); for (const b of P.querySelectorAll('[data-key]')) b.onclick = () => this.press(0, b.dataset.key); const x = make('button', 'hack-out', '✖ Stop for now'); x.onclick = () => this.close(); P.append(x); } box.replaceChildren(P); P.scrollTop = y;
  }
  press(i, a) { if (!this.puzzle) return false; if (this.wait > 0) return true; if (a === 'use') { this.close(); return true; } this.after(this.puzzle.press(a)); return true; }
  after(solved) { if (!this.puzzle) return; if (!solved) { this.draw(); return; } const q = this.at; this.more = !q.main && q.lock < q.locks.length - 1; q.done = !this.more; if (q.done && q.clue >= 0) this.clues.add(q.clue); sfx('solve'); this.wait = this.more ? 1.5 : 2.2; this.draw(pick(OK)); }
  escape() { if (!this.puzzle) return false; if (!(this.wait > 0)) this.close(); return true; }
  think(dt) { if (this.wait > 0) { if ((this.wait -= dt) <= 0) this.cracked(); } else { const r = this.puzzle?.think(dt); if (r) this.after(r === 'solved'); } }
  cracked() {
    const { game: g, at: q } = this; if (this.more) { this.more = false; q.lock++; this.puzzle = q.puzzle = new q.locks[q.lock](this.hard); this.draw(); return; } this.close(); g.fx.explosion(q.x, q.z + 0.6, 1.6, [0x4dffb0, 0xffffff, 0xffc93c]); if (!q.main) { g.players.forEach(p => { p.cheer = 1; p.heal(40); }); g.hud.toastAll(`💻 ${this.screens.every(s => s.done) ? 'That was the last clue. Now for the big one!' : 'One more computer cracked!'}`, 3.5); return; }
    g.world.rooms.boss.cleared = true; for (const e of [...g.enemies]) e.hurt(1e6, 'item', q.x, q.z); g.players.forEach(p => { p.cheer = 3; }); g.hud.banner('Naughty List: deleted!', 'Everybody gets a present'); sfx('bells'); for (let i = 0; i < 14; i++) g.after(0.1 * i, () => { const o = thing(pick(['box1', 'box2', 'box3', 'present'])), R = q.room, x = R.x + (Math.random() - 0.5) * 11, z = R.z + (Math.random() - 0.3) * 6; g.scene.add(o); g.extras.push(o); g.fx.play(null, 0.7, k => { o.position.set(x, 7 * (1 - k) * (1 - k), z); }, () => sfx('land')); });
    const x = this; g.after(3.2, () => { if (g.extra === x) this.finish('You hacked <span>Krampus!</span>', 'The Naughty List is empty, and nobody will ever know that it was you. (His password was "password".)', `🔐 ${this.combo.map(k => KEYS[k]).join(' ')}   ·   ${this.tries.length} ${this.tries.length === 1 ? 'try' : 'tries'}`); });
  }
  // A wrong combo sets off the alarm.
  wrong() { const { game: g } = this, R = g.world.rooms.boss; if (this.tries.length % 2 || g.enemies.filter(e => e.room === R).length > 2) return; this.close(); sfx('intro'); g.fx.bump(0.3); g.hud.toastAll('🚨 Alarm! Here come some viruses. Your tries are still on the screen.', 4); for (const x of g.solo ? [-3, 3] : [-3, 0, 3]) { const at = g.world.freeSpot(R.x + x, R.z + 2, 0.5), e = this.virus('giftHop', at.x, at.z, R); e.set('walk'); g.fx.explosion(at.x, at.z, 0.8, [0xff4b5c, 0x4dffb0]); } }
  goal() { const { screens: L, combo, clues } = this, n = L.filter(q => q.done).length; return this.main.done ? '' : `💻 ${n} of ${L.length}   ·   🔐 ${combo.map((k, i) => (clues.has(i) ? KEYS[k] : '❓')).join(' ')}`; }
  fallen() { return 'The viruses got you! Turn yourself off and on again.'; }
  leave() { this.close(); }
}
