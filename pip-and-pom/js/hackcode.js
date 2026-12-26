// ---------------------------------------------------------------------------
// hackcode.js: the second lock on every little computer in Hacker Elves is a program, and it has mistakes in it. Change
// the blocks until it works. There are three, and each has one idea:
//   Steps    one thing after another      (take the mouse to the cheese)
//   Loop     do it again, and again       (hang up the lights)
//   Sorter   if this, do that. Or else... (put everything in the right place)
//
// A program is a list of blocks, and some blocks have a hole: v[i] is what is in hole number i, and opts[i] is all that fits.
// run() does what the blocks say, and makes a list of everything that happened. Then we show that list, slowly.
// ---------------------------------------------------------------------------
import { sfx } from './audio.js';

const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text }), pick = L => L[Math.floor(Math.random() * L.length)], mixed = L => L.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
const GO = { '⬆️': [0, -1], '➡️': [1, 0], '⬇️': [0, 1], '⬅️': [-1, 0] };

class Code {
  help = 'This code has mistakes in it! Tap a block, change it, and press ▶.'; at = 0; note = ''; film = null; speed = 0.42;
  constructor(hard) { do this.create(hard); while (this.works()); }                    // it must be wrong at the start
  works() { return !!this.run().at(-1).ok; }
  // Break some of the blocks.
  spoil(n) { for (const i of mixed(this.v.map((_, k) => k)).slice(0, n)) this.v[i] = pick(this.opts[i].filter(o => o !== this.v[i] && o !== '')); }
  get now() { return this.film?.[this.frame]; }
  start() { this.film = this.run(); this.frame = 0; this.t = this.speed; this.note = ''; this.bad = -1; sfx('item'); }
  think(dt) {
    if (!this.film || (this.t -= dt) > 0) return false; const q = this.now; if (q.ok) { this.film = null; return 'solved'; } if (q.bad) { this.note = q.bad; this.bad = q.hot; this.film = null; if (q.hot >= 0) this.at = q.hot; sfx('no'); return true; }
    this.frame++; const n = this.now; this.t = n.ok ? 0.7 : n.bad ? 0.5 : this.speed; sfx(n.ok ? 'good' : 'land'); return true;
  }
  set(value) { if (this.film || this.at >= this.v.length) return; this.v[this.at] = value; this.bad = -1; this.note = ''; sfx('menu'); }
  press(a) {
    if (this.film) return false; const n = this.v.length, L = this.opts[this.at]; if (a === 'up' || a === 'down') { this.at = (this.at + (a === 'down' ? 1 : n)) % (n + 1); sfx('menu'); }
    if (L && (a === 'left' || a === 'right')) this.set(L[(L.indexOf(this.v[this.at]) + (a === 'right' ? 1 : L.length - 1)) % L.length]); if (a === 'attack') { if (this.at === n) this.start(); else this.at++; } return false;
  }
  draw(box, tap) {
    const all = make('div', 'code-both'), prog = make('div', 'code-list'), side = make('div', 'code-side'), hot = this.film ? this.now.hot : -1;
    for (const row of this.rows) { const has = row.parts.some(p => p === hot), b = make('div', `code-block ${row.kind}` + (has ? ' hot' : '') + (row.parts.some(p => p === this.bad) && !this.film ? ' bad' : '')); for (const p of row.parts) if (typeof p === 'string') b.append(make('span', '', p)); else { const h = make('button', 'code-hole' + (p === this.at && !this.film ? ' here' : ''), this.v[p] || '·'); h.onclick = () => tap(() => { if (!this.film) { this.at = p; sfx('menu'); } }); b.append(h); } prog.append(b); }
    const go = make('button', 'code-go' + (this.at === this.v.length ? ' here' : ''), this.film ? '👀 ...' : '▶ Run'); go.onclick = () => tap(() => { if (!this.film) { this.at = this.v.length; this.start(); } }); prog.append(go);
    this.stage(side); side.append(make('p', 'code-note', this.note || ' ')); const L = !this.film && this.opts[this.at], tray = make('div', 'hack-row code-tray'); for (const o of L || []) { const b = make('button', 'code-hole' + (o === this.v[this.at] ? ' chosen' : ''), o || '✖'); b.onclick = () => tap(() => this.set(o)); tray.append(b); } side.append(tray); all.append(prog, side); box.append(all);
  }
}

// One step after another. As many blocks as the shortest way, and one to spare.
export class Steps extends Code {
  title = '🐭 Take the mouse to the cheese!';
  create(hard) {
    const W = this.W = 5, H = this.H = 4, want = 4 + hard; let way; do { this.walls = new Set(mixed(Array.from({ length: W * H }, (_, i) => i)).slice(0, 5 + hard)); const [a, b] = mixed(Array.from({ length: W * H }, (_, i) => i).filter(i => !this.walls.has(i))); this.from = [a % W, Math.floor(a / W)]; this.goal = [b % W, Math.floor(b / W)]; way = this.way(); } while (way?.length !== want || new Set(way).size < 2);
    this.answer = [...way, '']; this.v = [...this.answer]; this.opts = this.v.map(() => [...Object.keys(GO), '']); this.rows = this.v.map((_, i) => ({ kind: 'move', parts: ['🐭 go', i] })); const k = this.v.length; this.spoil(2); if (this.v[k - 1] !== '') this.v[k - 1] = '';
  }
  free(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H && !this.walls.has(y * this.W + x); }
  // The shortest way there: look one step further, again and again.
  way() { let edge = [[...this.from, []]]; const seen = new Set([this.from.join()]); while (edge.length) { const next = []; for (const [x, y, L] of edge) { if (x === this.goal[0] && y === this.goal[1]) return L; for (const [k, [a, b]] of Object.entries(GO)) if (this.free(x + a, y + b) && !seen.has(`${x + a},${y + b}`)) { seen.add(`${x + a},${y + b}`); next.push([x + a, y + b, [...L, k]]); } } edge = next; } return null; }
  run() { let [x, y] = this.from; const out = [{ hot: -1, x, y }]; for (let i = 0; i < this.v.length; i++) { const d = GO[this.v[i]]; if (!d) continue; if (!this.free(x + d[0], y + d[1])) { out.push({ hot: i, x, y, bad: 'Bonk! There is no way through there.' }); return out; } x += d[0]; y += d[1]; out.push({ hot: i, x, y }); if (x === this.goal[0] && y === this.goal[1]) { out.push({ hot: i, x, y, ok: true }); return out; } } out.push({ hot: -1, x, y, bad: 'The code is finished, but the mouse is not there yet!' }); return out; }
  stage(box) { const g = make('div', 'code-grid'), q = this.now || { x: this.from[0], y: this.from[1] }; g.style.gridTemplateColumns = `repeat(${this.W}, 1fr)`; for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) { const wall = !this.free(x, y); g.append(make('span', wall ? 'wall' : '', q.x === x && q.y === y ? '🐭' : this.goal[0] === x && this.goal[1] === y ? '🧀' : wall ? '🎁' : '')); } box.append(g); }
}

// A loop: the same few blocks, again and again.
export class Loop extends Code {
  title = '🎄 Hang up the lights!'; speed = 0.3;
  create(hard) {
    const C = ['🔴', '🟡', '🔵'], n = hard ? 3 : 2, body = [pick(C)]; while (body.length < n) body.push(pick(C.filter(c => c !== body[0]))); const times = 2 + Math.floor(Math.random() * (hard ? 3 : 4)); this.answer = [String(times), ...body]; this.v = [...this.answer]; this.opts = [['1', '2', '3', '4', '5', '6'], ...body.map(() => C)]; this.want = Array.from({ length: times * n }, (_, i) => body[i % n]);
    this.rows = [{ kind: 'loop', parts: ['🔁 do this', 0, 'times:'] }, ...body.map((_, i) => ({ kind: 'move in', parts: ['hang up', i + 1] }))]; const wrong = this.opts[0].filter(o => o !== this.v[0]); this.v[0] = pick(wrong); const i = 1 + Math.floor(Math.random() * n); this.v[i] = pick(C.filter(c => c !== this.v[i]));
  }
  run() { const L = [], out = [{ hot: 0, L: [] }], say = (hot, more) => out.push({ hot, L: [...L], ...more }); for (let r = 0; r < Number(this.v[0]); r++) for (let i = 1; i < this.v.length; i++) { const k = L.length; L.push(this.v[i]); if (k >= this.want.length) { say(0, { bad: 'Too many lights!' }); return out; } if (this.want[k] !== this.v[i]) { say(i, { bad: 'That is the wrong colour!' }); return out; } say(i); } if (L.length < this.want.length) say(0, { bad: 'Not enough lights!' }); else say(-1, { ok: true }); return out; }
  stage(box) { const row = L => { const r = make('div', 'code-lights'); r.append(...L.map(c => make('span', '', c))); return r; }; const L = this.now?.L || []; box.append(make('p', '', 'It should look like this:'), row(this.want), make('p', '', 'Yours:'), row(this.want.map((_, i) => L[i] || '⚪').concat(L.slice(this.want.length)))); }
}

// If, or if, or else: a rule for everything that comes along. The first rule that fits is the one that counts.
export class Sorter extends Code {
  title = '📦 Put everything in the right place!'; speed = 0.5;
  create(hard) {
    const [[a, A], [b, B]] = mixed([['🎁', '🛷'], ['🐟', '🐱'], ['🥕', '🐰'], ['🍪', '🎅'], ['🍌', '🐵']]), junk = mixed(['🧦', '🍂', '🥄', '👟']).slice(0, 2), J = '🗑️'; this.home = { [a]: A, [b]: B }; this.bins = [A, B, J]; this.items = mixed([a, a, b, b, ...junk, ...(hard ? [pick([a, b])] : [])]);
    const kinds = mixed([a, b, ...junk]), bins = mixed(this.bins); this.answer = [a, A, b, B, J]; this.v = [...this.answer]; this.opts = [kinds, bins, kinds, bins, bins]; this.rows = [{ kind: 'if', parts: ['if it is', 0, 'put it in', 1] }, { kind: 'if', parts: ['or if it is', 2, 'put it in', 3] }, { kind: 'if', parts: ['or else put it in', 4] }]; if (hard) this.spoil(2 + (hard > 1 ? 1 : 0)); else { const i = pick([1, 3]); [this.v[i], this.v[4]] = [this.v[4], this.v[i]]; }
  }
  run() { const got = Object.fromEntries(this.bins.map(b => [b, []])), out = [{ hot: -1, n: 0, got: {} }], [k1, b1, k2, b2, b3] = this.v; let n = 0; for (const it of this.items) { const [bin, hot] = it === k1 ? [b1, 1] : it === k2 ? [b2, 3] : [b3, 4], right = this.home[it] || '🗑️'; got[bin].push(it); n++; const q = { hot, n, got: structuredCloneOf(got) }; if (bin !== right) { out.push({ ...q, bad: `Oh no! ${it} went to ${bin}.` }); return out; } out.push(q); } out.push({ ...out.at(-1), hot: -1, ok: true }); return out; }
  stage(box) { const q = this.now || { n: 0, got: {} }, line = make('div', 'code-lights'), r = make('div', 'hack-row'), wants = Object.entries(this.home).map(([k, b]) => `${k} → ${b}`); line.append(...this.items.slice(q.n).map(i => make('span', '', i))); for (const b of this.bins) { const o = make('div', 'code-bin', b); o.append(make('small', '', (q.got[b] || []).join('') || '·')); r.append(o); } box.append(make('p', '', `${wants.join('     ')}     the rest → 🗑️`), line, r); }
}
const structuredCloneOf = o => Object.fromEntries(Object.entries(o).map(([k, L]) => [k, [...L]]));        // old iPads have no structuredClone
export const CODES = [Steps, Loop, Sorter];
