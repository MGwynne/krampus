// ---------------------------------------------------------------------------
// sums.js: the thinking behind the Number Kingdom and the casino. Only numbers in here, nothing to look at, so the tests can try
// every puzzle thousands of times. numbers.js and casino.js draw them.
// ---------------------------------------------------------------------------
// Really random, like a good shuffle: the numbers come from the browser's own source for secrets, and every one is as likely.
const pool = new Uint32Array(512); let used = 512; const word = () => { if (used === 512) { crypto.getRandomValues(pool); used = 0; } return pool[used++]; };
export function rand(n) { const top = Math.floor(2 ** 32 / n) * n; let v; do v = word(); while (v >= top); return v % n; }
export const from = (a, b) => a + rand(b - a + 1), one = L => L[rand(L.length)];
export function mixed(L) { const a = [...L]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const sum = L => L.reduce((a, b) => a + b, 0), times = (n, t) => (n === 1 ? t : n + t);
const gcd = (a, b) => (b ? gcd(b, a % b) : a); export const fraction = (a, b) => { const g = gcd(a, b) || 1; return b / g === 1 ? String(a / g) : `${a / g}/${b / g}`; };
export const percentOf = (a, b) => { const p = 100 * a / b; return p > 0 && p < 1 ? 'less than 1%' : `${Math.round(p)}%`; };

// ------------------------------------------------- floor 1: what is x? ---
// Both sides of the scales weigh the same: some boxes (x) and some weights. Whatever you do to one side, you do to the other.
export const side = s => [s.x && times(s.x, 'x'), (s.n || !s.x) && String(s.n)].filter(Boolean).join(' + ');
export class Balance {
  constructor(level) {
    const x = this.x = from(2, 9), [a, c] = [[1, 0], [from(2, 3), 0], [from(3, 4), from(1, 2)], [from(3, 5), 0]][level], d = c ? from(1, 6) : 0, b = level === 2 ? 0 : from(2, 9); this.level = level;
    const more = (a - c) * x; if (c) { this.L = { x: a, n: d }; this.R = { x: c, n: d + more }; if (d + more > 30) Object.assign(this, new Balance(level)); } else { this.L = { x: a, n: b }; this.R = { x: 0, n: more + b }; } this.first = { L: { ...this.L }, R: { ...this.R } }; this.steps = 0;
  }
  get text() { return `${side(this.L)} = ${side(this.R)}`; }
  get done() { const a = (p, q) => p.x === 1 && !p.n && !q.x; return a(this.L, this.R) || a(this.R, this.L); }
  // Returns '' if it worked, or why it cannot be done.
  take(what, n = 1) {
    const k = what === 'x' ? 'x' : 'n', S = [this.L, this.R], small = S.find(s => s[k] < n);
    if (small) return k === 'x' ? 'One side has no box to take off. It must be the same on both sides!' : `One side has only ${small.n} on it. You cannot take ${n} off both sides.`;
    S.forEach(s => { s[k] -= n; }); this.steps++; return '';
  }
  share(n) { const S = [this.L, this.R]; if (S.some(s => s.x % n || s.n % n)) return `You cannot share both sides into ${n} equal parts yet. Something would be left over.`; S.forEach(s => { s.x /= n; s.n /= n; }); this.steps++; return ''; }
  again() { this.L = { ...this.first.L }; this.R = { ...this.first.R }; }
  // "Is it 4?" Says what you would get with 4, never what it is.
  check(v) { const { L, R } = this.first, at = s => s.x * v + s.n, l = at(L), r = at(R); return v === this.x ? '' : `If x is ${v}, then ${side(L)} is ${l}${R.x ? `, but ${side(R)} is ${r}` : `, but it must be ${r}`}. So x is ${(l < r) === (L.x > R.x) ? 'bigger' : 'smaller'}.`; }
}
// ------------------------------------------- floor 2: two things at once ---
// Two prices, and clues about them. One clue has many answers. Two clues have one.
export const TOP = 12;
export class Receipts {
  constructor(level) {
    const [x, y] = this.right = level === 2 ? (q => [q + from(1, 4), q])(from(2, 6)) : (q => [q[0], q[1]])(mixed([2, 3, 4, 5, 6, 7])), C = (a, b) => ({ a, b, n: a * x + b * y }); this.level = level; this.clues = [[C(1, 1), C(2, 1)], [C(2, 1), C(2, 3)], [C(1, 1), C(1, -1)]][level]; this.found = []; this.open = level ? 2 : 1;
  }
  value(c, [x, y]) { return c.a * x + c.b * y; }
  fits(c, q) { return this.value(c, q) === c.n; }
  get shown() { return this.clues.slice(0, this.open); }
  // Every pair that makes the clues we can see true
  answers(clues = this.shown) { const L = []; for (let x = 1; x <= TOP; x++) for (let y = 1; y <= TOP; y++) if (clues.every(c => this.fits(c, [x, y]))) L.push([x, y]); return L; }
  // '' = not right yet, 'more' = right, but find another one too, 'clue' = here comes the second clue, 'done'
  tryOut(q) {
    if (!this.shown.every(c => this.fits(c, q))) return ''; if (this.open === 2) return 'done'; if (this.found.some(f => f.join() === q.join())) return 'same';
    this.found.push([...q]); if (this.found.length < 2) return 'more'; this.open = 2; return 'clue';
  }
}
// ------------------------------------------------ floor 3: angles and arcs ---
// How steep: how far up for every step along. Grown-ups call it the tangent.
export const STEEP = [[27, 0.5, '½'], [45, 1, '1'], [56, 1.5, '1½'], [63, 2, '2'], [72, 3, '3']];
export function straight() { const [angle, s] = one(STEEP), along = one(s === 0.5 || s === 1.5 ? [2, 4, 6] : s === 3 ? [2, 3] : [2, 3, 4]); return { angle, along, up: along * s }; }
export const tall = () => { const [angle, s, t] = one(STEEP.filter(q => q[1] !== 1)), along = one([4, 6, 8]); return { angle, along, t, up: along * s }; };
const G = 10, rad = a => a * Math.PI / 180; export const speedOf = power => 5 + power * 0.5;               // power 1 to 20
export const heightAt = (x, angle, power) => { const v = speedOf(power); return x * Math.tan(rad(angle)) - G * x * x / (2 * (v * Math.cos(rad(angle))) ** 2); };
export const lands = (angle, power) => speedOf(power) ** 2 * Math.sin(2 * rad(angle)) / G;
export const ANGLES = [15, 25, 35, 45, 55, 65, 75], POWERS = 20, NEAR = 0.6;
// The wall is in the middle, and the tower behind it. What happened to this shot?
export function shoot(q, angle, power) {
  const far = lands(angle, power), over = heightAt(q.wall, angle, power); if (far < q.wall) return { hit: '', far, text: `It landed ${far.toFixed(1)} along, in front of the wall.` };
  if (over < q.high) return { hit: 'wall', far: q.wall, text: `Bonk! It was ${over.toFixed(1)} up at the wall, and the wall is ${q.high} high.` };
  const d = far - q.along; if (Math.abs(d) <= NEAR) return { hit: 'tower', far, text: '' }; return { hit: '', far, text: `It landed ${far.toFixed(1)} along. The tower is ${q.along} along. ${d < 0 ? 'Too short!' : 'Too far!'}` };
}
export const works = q => ANGLES.flatMap(a => Array.from({ length: POWERS }, (_, i) => [a, i + 1])).filter(([a, p]) => shoot(q, a, p).hit === 'tower');
export function siege(along) { let q; do q = { along, wall: along / 2, high: one([3, 3.5, 4]) }; while (!works(q).length); return q; }

// --------------------------------------------- floor 4: chance and averages ---
export class Dice {
  constructor() { this.bad = rand(3); this.face = rand(6); this.rolls = [0, 1, 2].map(() => [0, 0, 0, 0, 0, 0]); }
  roll(d, n) { let f = 0; for (let i = 0; i < n; i++) { f = d === this.bad && rand(100) < 26 ? this.face : rand(6); this.rolls[d][f]++; } return f + 1; }
  count(d) { return sum(this.rolls[d]); }
}
// Piles of chocolate coins that can be shared out equally, and the same with one very rich elf.
export class Piles {
  constructor() { const n = 4, mean = this.mean = from(4, 7); let L; do { L = Array.from({ length: n - 1 }, () => from(1, 11)); L.push(mean * n - sum(L)); } while (L[3] < 1 || L[3] > 11 || new Set(L).size < 3 || L.includes(mean)); this.piles = L; this.now = [...L]; }
  share() { const hi = this.now.indexOf(Math.max(...this.now)), lo = this.now.indexOf(Math.min(...this.now)); if (this.now[hi] - this.now[lo] < 1) return false; this.now[hi]--; this.now[lo]++; return true; }
  get level() { return new Set(this.now).size === 1; }
}
export const middle = L => { const s = [...L].sort((a, b) => a - b), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2; }, mean = L => sum(L) / L.length;
export function rich() { const a = from(3, 5), L = mixed([a - 1, a, a, a + 1, from(56, 64) - a * 4]); return { list: L, mean: mean(L), middle: a }; }
// Two bags. In which one is a red bauble more likely? The one with more reds is often the wrong one.
export function bags(n) {
  for (;;) { const a = { red: from(1, 5), all: one([4, 5, 6]) }, b = { red: from(2, 8), all: one([8, 10, 12]) }; if (a.red >= a.all || b.red >= b.all) continue; const p = a.red / a.all, q = b.red / b.all; if (Math.abs(p - q) < 0.09 || Math.abs(p - q) > 0.4) continue; const trap = (p > q) === (a.red < b.red) && p > q; if ((n % 2 === 0) !== trap) continue; const L = mixed([{ ...a, best: p > q }, { ...b, best: q > p }]); return L; }
}

// ------------------------------------------------- floor 5: true and false ---
// Everybody here either always tells the truth or always tells a lie. A claim is true or false for a list like [true, false].
const N = ['Ada', 'Bo', 'Cy'], kind = t => (t ? 'always tells the truth' : 'always lies');
const claims = (me, n) => { const o = [0, 1, 2].filter(i => i !== me && i < n), L = []; for (const i of o) L.push({ text: `${N[i]} ${kind(false)}.`, is: w => !w[i] }, { text: `${N[i]} ${kind(true)}.`, is: w => w[i] }, { text: `${N[i]} and I are the same.`, is: w => w[i] === w[me] }, { text: `${N[i]} and I are different.`, is: w => w[i] !== w[me] }); L.push({ text: n === 2 ? 'We are both liars.' : 'We are all liars.', is: w => w.every(q => !q) }, { text: 'At least one of us is a liar.', is: w => w.some(q => !q) }); if (n === 3) L.push({ text: 'Exactly one of us tells the truth.', is: w => w.filter(Boolean).length === 1 }, { text: 'Exactly two of us tell the truth.', is: w => w.filter(Boolean).length === 2 }); return L; };
const worlds = n => Array.from({ length: 2 ** n }, (_, k) => Array.from({ length: n }, (_, i) => !!(k >> i & 1))), possible = (w, S) => S.every((s, i) => !s || s.is(w) === w[i]);
export class Guards {
  constructor(n) { this.n = n; this.names = N.slice(0, n); for (;;) { const S = Array.from({ length: n }, (_, i) => one(claims(i, n))); if (n === 2 && rand(2)) S[1] = null; const ok = worlds(n).filter(w => possible(w, S)); if (ok.length === 1 && new Set(S.filter(Boolean).map(s => s.text)).size === S.filter(Boolean).length) { this.says = S; this.right = ok[0]; return; } } }
  // '' if it all fits. If not: the first thing that cannot be.
  check(w) { const i = this.says.findIndex((s, k) => s && s.is(w) !== w[k]); if (i < 0) return ''; const s = this.says[i]; return `Let us try that. You say ${N[i]} ${kind(w[i])}. ${N[i]} says: "${s.text}" If you are right, that is ${s.is(w) ? 'TRUE' : 'FALSE'}. But ${w[i] ? 'somebody who always tells the truth cannot say something false' : 'a liar cannot say something true'}! So something is wrong.`; }
}
// The oldest puzzle of all: two guards, two doors, one question. One always lies, and you do not know which.
export const QUESTIONS = [
  { text: '"Are you the one who tells the truth?"', ask: () => 'yes', helps: false, why: 'BOTH of them say "yes" to that. The liar lies! So you did not find out anything.' },
  { text: '"Is the left door safe?"', ask: q => (q.safe === 0) === q.honest, helps: false, why: 'The answer is true if this is the honest one, and a lie if not. And you do not know which one it is.' },
  { text: '"Is it snowing?"', ask: q => !q.honest, helps: false, why: 'It is not snowing, so now you know who lies. But you had only ONE question, and you still do not know about the doors.' },
  { text: '"What would the OTHER guard say: is the left door safe?"', ask: q => q.safe !== 0, helps: true, why: 'There is exactly one lie in the answer, whoever you ask! So it is always wrong, and you go the other way.' },
];
export class Doors {
  constructor() { this.again(); } again() { this.safe = rand(2); this.honest = !!rand(2); this.asked = null; }
  ask(k) { const a = QUESTIONS[k].ask(this); this.asked = k; return this.said = a === 'yes' || a ? 'Yes.' : 'No.'; }
  // What the answer tells you, if it was the right question
  get known() { return this.asked === 3 ? (this.said === 'Yes.' ? 1 : 0) : null; }
}

// ------------------------------------------------------------- the cards ---
export const SUITS = ['♠', '♥', '♦', '♣'], FACES = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'], red = c => c.s === 1 || c.s === 2, name = c => FACES[c.n] + SUITS[c.s];
export const deck = () => mixed(Array.from({ length: 52 }, (_, i) => ({ n: i % 13 + 1, s: Math.floor(i / 13) })));
export function total(H) { let t = sum(H.map(c => Math.min(10, c.n))); const soft = H.some(c => c.n === 1) && t <= 11; return { t: soft ? t + 10 : t, soft }; }
export class Blackjack {
  constructor(bet) { const D = this.deck = deck(); this.bet = bet; this.me = [D.pop(), D.pop()]; this.it = [D.pop(), D.pop()]; this.over = ''; if (total(this.me).t === 21) this.end(); }
  hit() { if (this.over) return; this.me.push(this.deck.pop()); const { t } = total(this.me); if (t > 21) this.over = 'bust'; else if (t === 21) this.stand(); }
  twice() { if (this.over || this.me.length > 2) return; this.bet *= 2; this.me.push(this.deck.pop()); if (total(this.me).t > 21) this.over = 'bust'; else this.stand(); }
  stand() { if (this.over) return; while (total(this.it).t < 17) this.it.push(this.deck.pop()); this.end(); }
  end() { const a = total(this.me).t, b = total(this.it).t, A = a === 21 && this.me.length === 2, B = b === 21 && this.it.length === 2; this.over = A && !B ? 'blackjack' : B && !A ? 'lose' : b > 21 || a > b ? 'win' : a === b ? 'same' : 'lose'; }
  // How many coins you get back, with the bet you put down
  get pays() { return { blackjack: this.bet + Math.ceil(this.bet * 1.5), win: this.bet * 2, same: this.bet }[this.over] || 0; }
  // The cards you cannot see: the pack, and the one that lies face down. How many of them would be too much?
  get risk() { const L = [...this.deck, this.it[1]]; return { bad: L.filter(c => total([...this.me, c]).t > 21).length, all: L.length }; }
}
// The hands of poker, from the best to the worst, and how many of the 2,598,960 hands are that
export const HANDS = [['Straight flush', 40], ['Four of a kind', 624], ['Full house', 3744], ['Flush', 5108], ['Straight', 10200], ['Three of a kind', 54912], ['Two pairs', 123552], ['A pair', 1098240], ['Nothing', 1302540]], ALL = 2598960;
export function rank(H) {                                       // [which hand, then the cards that matter, high first]. Bigger is better
  const v = H.map(c => (c.n === 1 ? 14 : c.n)).sort((a, b) => b - a), C = {}; for (const n of v) C[n] = (C[n] || 0) + 1; const G = Object.entries(C).map(([n, k]) => [k, Number(n)]).sort((a, b) => b[0] - a[0] || b[1] - a[1]), flush = H.every(c => c.s === H[0].s), low = v.join() === '14,5,4,3,2', run = G.length === 5 && (v[0] - v[4] === 4 || low), k = G.map(q => q[0]).join('');
  const at = run && flush ? 0 : k === '41' ? 1 : k === '32' ? 2 : flush ? 3 : run ? 4 : k === '311' ? 5 : k === '221' ? 6 : k === '2111' ? 7 : 8; return [8 - at, ...(run ? [low ? 5 : v[0]] : G.map(q => q[1]))];
}
export const beats = (a, b) => { const x = rank(a), y = rank(b); for (let i = 0; i < Math.max(x.length, y.length); i++) if (x[i] !== y[i]) return Math.sign((x[i] || 0) - (y[i] || 0)); return 0; };
export const called = H => HANDS[8 - rank(H)[0]][0];
// Which cards somebody sensible would keep
export function keeps(H) { const r = rank(H)[0]; if ([8, 6, 5, 4].includes(r)) return H.map(() => true); const same = H.map(c => H.filter(q => q.n === c.n).length > 1); if (r) return same; const S = SUITS.map((_, s) => H.filter(c => c.s === s).length), four = S.indexOf(4); if (four >= 0) return H.map(c => c.s === four); const top = Math.max(...H.map(c => (c.n === 1 ? 14 : c.n))); return H.map(c => (c.n === 1 ? 14 : c.n) === top); }
export class Poker {
  constructor(ante) { const D = this.deck = deck(); this.ante = ante; this.pot = ante * 2; this.me = D.splice(0, 5); this.it = D.splice(0, 5); this.keep = [false, false, false, false, false]; this.stage = 'keep'; this.over = ''; }
  draw() { const swap = (H, k) => H.map((c, i) => (k[i] ? c : this.deck.pop())); this.me = swap(this.me, this.keep); const k = keeps(this.it); this.took = k.filter(q => !q).length; this.it = swap(this.it, k); this.stage = 'bet'; const good = rank(this.it)[0] >= 2, tells = rand(100) < 75; this.tell = good === tells ? 'good' : 'bad'; }       // three times out of four, Bob's face tells the truth
  raise(n) { const r = rank(this.it)[0], stays = r >= 2 || (r === 1 && rand(100) < 65) || rand(100) < 15; if (!stays) { this.over = 'scared'; this.stage = 'end'; return; } this.pot += n * 2; this.raised = n; this.show(); }
  show() { const b = beats(this.me, this.it); this.over = b > 0 ? 'win' : b < 0 ? 'lose' : 'same'; this.stage = 'end'; }
  fold() { this.over = 'fold'; this.stage = 'end'; }
  get pays() { return { win: this.pot, scared: this.pot, same: this.pot / 2 }[this.over] || 0; }
}
// The roulette wheel: 1 to 36, and one 0. The red ones are where they are on a real wheel.
export const WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], REDS = new Set(WHEEL.filter((n, i) => i % 2)), color = n => (n ? (REDS.has(n) ? 'red' : 'black') : 'green');
export const BETS = { red: { name: '🔴 Red', is: n => color(n) === 'red', pays: 2 }, black: { name: '⚫ Black', is: n => color(n) === 'black', pays: 2 }, odd: { name: 'Odd', is: n => n % 2 === 1, pays: 2 }, even: { name: 'Even', is: n => n > 0 && n % 2 === 0, pays: 2 }, low: { name: '1 to 12', is: n => n > 0 && n < 13, pays: 3 }, mid: { name: '13 to 24', is: n => n > 12 && n < 25, pays: 3 }, high: { name: '25 to 36', is: n => n > 24, pays: 3 } };
export const betOn = b => (typeof b === 'number' ? { name: `Number ${b}`, is: n => n === b, pays: 36 } : BETS[b]), chances = b => WHEEL.filter(betOn(b).is).length, spin = () => rand(37);

// ------------------------------------------------ what the bosses shout ---
// q: the question, right: the answer, wrong: two that are nearly right, why: what to think about next time
const ask = (q, right, near, why) => ({ q, right: String(right), wrong: mixed([...new Set(near.map(String))].filter(v => v !== String(right))).slice(0, 2), why }), about = n => [n + 1, n - 1, n + 2, n + 3].filter(v => v >= 0);
export const SHOUTS = {
  x: [() => { const x = from(2, 9), a = from(2, 9); return ask(`x + ${a} = ${x + a}`, x, [...about(x), x + a + a], `Take ${a} off both sides`); }, () => { const x = from(2, 9), a = from(2, 5); return ask(`${a}x = ${a * x}`, x, [...about(x), a * x - a], `Share both sides by ${a}`); }, () => { const x = from(4, 12), a = from(1, 3); return ask(`x − ${a} = ${x - a}`, x, [x - a, x + 1, x + 2, x + a].filter(v => v > 0), `Put ${a} back on both sides`); }],
  xy: [() => { const x = from(2, 8), y = from(2, 8); return ask(`x + y = ${x + y}   x = ${x}`, `y = ${y}`, about(y).map(v => `y = ${v}`), `Put ${x} where the x is`); }, () => { const x = from(2, 6), y = from(2, 8); return ask(`2x + y = ${2 * x + y}   x = ${x}`, `y = ${y}`, [...about(y), x + y].map(v => `y = ${v}`), `2x is two lots of ${x}`); }, () => { const y = from(2, 6); return ask(`x = y + 3   y = ${y}`, `x = ${y + 3}`, [y - 3, y + 2, y + 4, 3 * y].filter(v => v > 0).map(v => `x = ${v}`), `Put ${y} where the y is`); }],
  angle: [() => { const a = one([30, 40, 50, 60, 70]), b = one([40, 50, 60]); return ask(`A triangle: ${a}°, ${b}° and ...`, `${180 - a - b}°`, [170 - a - b, 190 - a - b, 90].map(v => `${v}°`), 'The three corners of a triangle make 180°'); }, () => { const a = one([20, 30, 40, 60, 70]); return ask(`A square corner: ${a}° and ...`, `${90 - a}°`, [180 - a, 100 - a, 80 - a].map(v => `${v}°`), 'A square corner is 90°'); }, () => { const [a, , t] = one(STEEP.filter(q => q[1] >= 1)), s = STEEP.find(q => q[0] === a)[1]; return ask(`2 along, ${2 * s} up`, `${a}°`, STEEP.map(q => `${q[0]}°`), `Steepness is up ÷ along: ${t}`); }],
  chance: [() => { const r = from(1, 4), w = from(1, 4); return ask(`${'🔴'.repeat(r)}${'⚪'.repeat(w)}  Chance of 🔴?`, `${r} in ${r + w}`, [`${w} in ${r + w}`, `${r} in ${w}`, `${r + 1} in ${r + w}`, `1 in ${r + w + 1}`], 'Count the reds, and then count ALL of them'); }, () => { const a = from(2, 6), d = from(1, 2); return ask(`Mean of ${a - d}, ${a}, ${a + d}`, a, [a + 1, a - 1, 3 * a], 'Share it all out equally'); }, () => ask('Chance of an even number on a die?', '3 in 6', ['1 in 6', '2 in 6', '4 in 6'], '2, 4 and 6 are even')],
  logic: [() => ask('A liar says: "It is raining."', 'Dry', ['Raining', 'Nobody knows'], 'A liar always says what is NOT so'), () => ask('"All cats are cross." Pud is a cat.', 'Pud is cross', ['Pud is nice', 'Pud is a dog'], 'What is so for ALL cats is so for Pud'), () => { const a = from(2, 5); return ask(`${a}, ${a * 2}, ${a * 4}, ...`, a * 8, [a * 6, a * 5, a * 7], 'Each one is double the one before'); }],
};
