// ---------------------------------------------------------------------------
// casino.js: the Lucky Snowflake. Three tables, where you play with chocolate coins: blackjack, poker with Bob, and roulette. Every
// card and number is really random. At each table you can ask what the chances are, and find out why the house always wins in the end.
// The tables are in the Number Kingdom (numbers.js), and in a game of their own on the title page. The rules are in sums.js.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add } from './models.js';
import { Extra, plainRoom, written, progress, keepProgress } from './extras.js';
import { person } from './models.js';
import { melt } from './build.js';
import { Desk, el, put, lines } from './desk.js';
import { ALL, BETS, Blackjack, HANDS, Poker, WHEEL, betOn, called, chances, color, fraction, name, percentOf, rand, red, spin, total } from './sums.js';
import { picture } from './jobs.js';
import { sfx } from './audio.js';

export const START = 50, GOAL = 200; const STAKES = [5, 10, 20];
export class Purse {
  constructor(on) { this.coins = START; this.on = on; this.played = 0; }
  add(n) { this.coins += n; this.on?.(this); }
  text() { return `🪙 ${this.coins} chocolate coins`; }
}
const card = c => el('span', 'pcard' + (!c ? ' back' : red(c) ? ' red' : ''), c ? name(c) : '❄️');
// What all the tables have: your coins, how much you put down, and somebody kind when it is all gone.
class Table {
  constructor(purse) { this.purse = purse; this.bet = 5; this.rules = purse.played === 0; this.look = 'felt'; this.ask = 0; }
  stop() { if (this.live?.()) { /* what is on the table stays there until you come back */ } }
  top(P) { P.append(el('p', 'desk-coins', this.purse.text())); }
  stakes(P, D) { put(P, 'hack-row', el('span', '', 'Put down:'), ...STAKES.map(n => D.button(`🪙 ${n}`, () => { this.bet = n; sfx('coin'); }, { key: 'bet' + n, cls: this.bet === n ? 'on' : '', off: n > this.purse.coins }))); if (this.bet > this.purse.coins) this.bet = STAKES.filter(n => n <= this.purse.coins).at(-1) || 5; }
  broke(P, D) { if (this.purse.coins >= 5) return false; P.append(el('p', '', 'All your coins are gone! That happens to everybody who stays long enough. Lucky that it was only chocolate.')); put(P, 'hack-row', D.button('🐱 The cat lends you 30', () => { sfx('purr'); this.purse.add(30 - this.purse.coins); D.say('Meow. (I want them back. With fish.)', true); }, { key: 'lend', cls: 'yes' })); return true; }
  pay(n) { this.purse.add(-n); this.purse.played++; }
  book(P, D, L) { if (this.rules) { const b = put(P, 'desk-rules', ...L.map(t => el('p', '', t))); b.append(D.button('OK!', () => { this.rules = false; }, { key: 'rules', cls: 'small yes' })); } return this.rules; }
  more(D) { return D.button('📖 How to play', () => { this.rules = true; }, { key: 'how', cls: 'small' }); }
}
// ------------------------------------------------------------- blackjack ---
export class BlackjackTable extends Table {
  title = '♠ Blackjack ♥';
  live() { return this.g && !this.g.over; }
  deal(D) { this.pay(this.bet); this.g = new Blackjack(this.bet); this.ask = 0; sfx('paper'); this.end(D); }
  end(D) { const { g } = this; if (!g.over) return; const n = g.pays; if (n) this.purse.add(n); sfx(['win', 'blackjack'].includes(g.over) ? 'good' : g.over === 'same' ? 'coin' : 'no'); const t = total(g.it).t; D.say({ blackjack: `BLACKJACK! An ace and a ten. You get ${n} coins!`, win: t > 21 ? `The dealer has ${t}. Too much! You get ${n} coins.` : `You are nearer to 21! You get ${n} coins.`, same: 'The same! You get your coins back.', lose: `The dealer has ${t}. The house wins this one.`, bust: `${total(g.me).t}! That is more than 21. The house wins.` }[g.over], n > g.bet); }
  draw(P, D) {
    this.top(P); if (this.book(P, D, ['Get as near to 21 as you can, but not over it!', 'Number cards are what they say. J, Q and K are 10. An ace is 1 or 11, whichever is better.', 'The dealer shows one card, and must take cards until 17 or more. If you go over 21, you lose at once, even if the dealer does too.'])) return;
    const { g } = this; if (!g) { if (this.broke(P, D)) return; this.stakes(P, D); put(P, 'hack-row', D.button('🃏 Deal the cards', () => this.deal(D), { key: 'deal', cls: 'yes' }), this.more(D)); return; }
    const me = total(g.me), show = g.over ? total(g.it).t : total([g.it[0]]).t; put(P, 'desk-hand', el('span', '', `🎩 Dealer: ${show}${g.over ? '' : ' and ?'}`), ...g.it.map((c, i) => card(i === 1 && !g.over ? null : c))); put(P, 'desk-hand', el('span', '', `🧝 You: ${me.t}`), ...g.me.map(card));
    if (g.over) { this.g = g; put(P, 'hack-row', D.button('🔁 Again', () => { this.g = null; if (this.purse.coins >= this.bet) this.deal(D); }, { key: 'again', cls: 'yes' }), D.button('Change my bet', () => { this.g = null; }, { key: 'change', cls: 'small' }), this.more(D)); return; }
    put(P, 'hack-row', D.button('👆 One more card', () => { g.hit(); this.ask = 0; sfx('paper'); this.end(D); }, { key: 'hit', cls: 'yes' }), D.button('✋ Stop', () => { g.stand(); this.end(D); }, { key: 'stand' }), D.button('✌️ Double, and one card', () => { this.purse.add(-g.bet); g.twice(); this.end(D); }, { key: 'double', off: g.me.length > 2 || this.purse.coins < g.bet })); put(P, 'hack-row', D.button('🔍 What are my chances?', () => this.chance(D), { key: 'odds', cls: 'small' }));
  }
  // First a question, then how to count it, and only then the number.
  chance(D) { const { g } = this, { bad, all } = g.risk, me = total(g.me), left = 21 - me.t, n = this.ask++; if (!bad) { D.say(me.soft ? 'Your ace can count as 1 instead of 11. So the next card can never be too much!' : `You have ${me.t}. Even a 10 is not too much. So how dangerous is one more card?`, true); return; } D.say([`You have ${me.t}, so you can still take ${left}. Which cards are too big?`, `Every card of ${left + 1} or more is too much. Remember that 10, J, Q and K are all ten! You cannot see ${all} of the cards. About how many of them are too big?`, `It is ${bad} of the ${all} cards: ${percentOf(bad, all)}. ${bad / all > 0.5 ? 'More than half!' : 'Less than half.'} But if you stop at ${me.t}, the dealer may beat you. What is worse?`][Math.min(2, n)], true); }
}
// ----------------------------------------------------------------- poker ---
const TELL = { good: ['Bob is humming a little song.', 'Bob has sat up very straight.', 'Bob is counting your coins already.'], bad: ['Bob is biting his mitten.', 'Bob looked at his cards, and sighed.', 'Bob has gone a bit pink.'] };
export class PokerTable extends Table {
  title = '♦ Poker with Bluffing Bob ♣';
  live() { return this.g && this.g.stage !== 'end'; }
  deal() { this.pay(this.bet); this.g = new Poker(this.bet); this.list = false; sfx('paper'); }
  end(D) { const { g } = this, n = g.pays; if (n) this.purse.add(n); sfx(['win', 'scared'].includes(g.over) ? 'good' : g.over === 'same' ? 'coin' : 'no'); D.say({ win: `${called(g.me)} beats ${called(g.it).toLowerCase()}! You get ${n} coins.`, same: 'The very same! You each get your coins back.', lose: `Bob has: ${called(g.it).toLowerCase()}. He wins this one.`, scared: `Bob threw his cards away! You get ${n} coins. You will never know what he had.`, fold: 'You threw your cards away. You only lost what was already on the table. Sometimes that is the clever thing to do.' }[g.over], n > g.pot / 2); }
  ladder(P, D) { put(P, 'desk-rules desk-ladder', ...HANDS.map(([t, n]) => el('p', '', `${t}: ${n > ALL / 4 ? percentOf(n, ALL) + ' of all hands' : `1 in ${Math.round(ALL / n).toLocaleString('en')}`}`)), el('p', '', 'The best is at the top. Do you see why? The rarer it is, the more it is worth.'), D.button('OK!', () => { this.list = false; }, { key: 'listed', cls: 'small yes' })); }
  draw(P, D) {
    this.top(P); if (this.list) { this.ladder(P, D); return; } if (this.book(P, D, ['You and Bob each get five cards. Tap the ones you want to KEEP. You get new ones for the rest, once.', 'Cards that are the same are good: a pair, two pairs, three of a kind. So are five in a row, or five of the same suit.', 'Then put down more coins, or show your cards, or give up. Bob gives up too if he is scared. His face tells you something, but not ALWAYS the truth!'])) return;
    const { g } = this, hands = D.button('🏅 Which hands win?', () => { this.list = true; }, { key: 'list', cls: 'small' }); if (!g) { if (this.broke(P, D)) return; this.stakes(P, D); put(P, 'hack-row', D.button('🃏 Deal the cards', () => this.deal(), { key: 'deal', cls: 'yes' }), hands, this.more(D)); return; }
    const end = g.stage === 'end', seen = end && ['win', 'lose', 'same'].includes(g.over); put(P, 'desk-hand', el('span', '', `⛄ Bob${seen ? ': ' + called(g.it) : ''}`), ...g.it.map(c => card(seen ? c : null))); P.append(el('p', '', `On the table: 🪙 ${g.pot}`));
    if (g.stage === 'keep') { put(P, 'desk-hand', ...g.me.map((c, i) => { const b = D.button(name(c), () => { g.keep[i] = !g.keep[i]; sfx('coin'); }, { key: 'card' + i, cls: 'pcard' + (red(c) ? ' red' : '') + (g.keep[i] ? ' kept' : '') }); return b; })); const n = g.keep.filter(k => !k).length; P.append(el('p', '', g.keep.some(Boolean) ? 'Golden cards stay. The others are swapped.' : 'Tap the cards that you want to keep.')); put(P, 'hack-row', D.button(n ? `Swap ${n} ${n === 1 ? 'card' : 'cards'}` : 'Keep them all', () => { g.draw(); this.face = TELL[g.tell][rand(3)]; sfx('paper'); D.say(`Bob swapped ${g.took || 'no'} ${g.took === 1 ? 'card' : 'cards'}. ${this.face}`, true); }, { key: 'swap', cls: 'yes' }), hands); return; }
    put(P, 'desk-hand', el('span', '', `🧝 You: ${called(g.me)}`), ...g.me.map(card)); if (end) { put(P, 'hack-row', D.button('🔁 Again', () => { this.g = null; if (this.purse.coins >= this.bet) this.deal(); }, { key: 'again', cls: 'yes' }), D.button('Change my bet', () => { this.g = null; }, { key: 'change', cls: 'small' }), hands, this.more(D)); return; }
    if (!D.note) D.say(this.face, true); put(P, 'hack-row', D.button(`⬆️ ${g.ante} more coins`, () => { g.raise(g.ante); if (g.raised) this.purse.add(-g.ante); this.end(D); }, { key: 'raise', cls: 'yes', off: this.purse.coins < g.ante }), D.button('👀 Show the cards', () => { g.show(); this.end(D); }, { key: 'show' }), D.button('🏳️ Give up', () => { g.fold(); this.end(D); }, { key: 'fold' })); put(P, 'hack-row', D.button('🔍 What does his face say?', () => D.say('Bob\'s face tells the truth about three times out of four. That is a clue, not a fact! What else do you know? How many cards did he swap?', true), { key: 'odds', cls: 'small' }), hands);
  }
}
// -------------------------------------------------------------- roulette ---
export class RouletteTable extends Table {
  title = '🎡 Roulette'; on = 'red'; history = []; i = 0;
  live() { return this.run > 0; }
  tick(dt) {
    if (!(this.run > 0)) return false; this.run -= dt; this.clock = (this.clock || 0) - dt; if (this.clock > 0 && this.run > 0) return false; this.clock = 0.045 + 0.3 * Math.max(0, 1 - this.run / 1.6) ** 2; this.i = (this.i + 1) % 37; sfx('menu');
    if (this.run <= 0) { this.i = WHEEL.indexOf(this.n); this.run = 0; const b = betOn(this.on), ok = b.is(this.n), D = this.desk; this.history = [this.n, ...this.history].slice(0, 8); if (ok) this.purse.add(this.down * b.pays); sfx(ok ? 'good' : 'no'); D.say(`${this.n}, ${color(this.n)}! ${ok ? `You get ${this.down * b.pays} coins!` : this.n ? 'Not this time.' : 'ZERO! Neither red nor black. Everything goes to the house.'}`, ok); } return true;
  }
  start(D) { this.desk = D; if (this.run > 0) this.run = Math.min(this.run, 1); }
  strip(P) { put(P, 'desk-wheel', ...[-2, -1, 0, 1, 2].map(k => { const n = WHEEL[(this.i + k + 37) % 37]; return el('span', `slot ${color(n)}${k ? '' : ' mid'}`, String(n)); })); }
  // A hundred quick turns with pretend coins: a line that goes up and down, but mostly down.
  hundred(D) { const b = betOn(this.on); let c = 100; const L = [c]; for (let i = 0; i < 100; i++) { c += b.is(spin()) ? b.pays - 1 : -1; L.push(c); } this.line = L; const k = chances(this.on); this.ends = [...(this.ends || []), c].slice(-5); D.say(`You started with 100 pretend coins, and ended with ${c}. ${this.ends.length > 1 ? `Your last ${this.ends.length} tries: ${this.ends.join(', ')}. ` : 'Try it a few more times! '}${this.ends.length > 2 ? `You win ${k} times in 37, but they pay as if it were ${k} in 36. Where did the other number go?` : 'Is it more often above 100, or below it?'}`, true); }
  draw(P, D) {
    this.top(P); if (this.book(P, D, ['The wheel has the numbers 1 to 36, and one 0. The ball can land on any of them.', 'Say where it will land. Red, odd or even pay you double. A group of twelve pays three times. One single number pays 36 times!'])) return;
    this.strip(P); if (this.run > 0) { P.append(el('p', '', 'Round and round it goes...')); return; }
    if (this.line) { const lo = Math.min(...this.line, 60), hi = Math.max(...this.line, 140), y = v => (96 - 92 * (v - lo) / (hi - lo)).toFixed(1); put(P, 'desk-graph', lines([['#ffffff88', 1, `M0 ${y(100)} L100 ${y(100)}`], ['#ffc93c', 2, this.line.map((v, i) => `${i ? 'L' : 'M'}${i} ${y(v)}`).join(' ')]])); put(P, 'hack-row', D.button('100 more', () => this.hundred(D), { key: 'hundred', cls: 'yes' }), D.button('Back to the table', () => { this.line = null; }, { key: 'back' })); return; }
    if (this.broke(P, D)) return; const B = (k, t) => D.button(t, () => { this.on = k; sfx('coin'); }, { key: 'on' + k, cls: 'small' + (this.on === k ? ' on' : '') }), one = typeof this.on === 'number'; put(P, 'hack-row desk-bets', ...Object.entries(BETS).map(([k, b]) => B(k, b.name)), B(one ? this.on : 7, one ? `Only ${this.on}` : 'One number')); if (one) put(P, 'hack-row', D.button('−', () => { this.on = (this.on + 36) % 37; }, { key: 'less' }), el('b', 'hack-big', String(this.on)), D.button('+', () => { this.on = (this.on + 1) % 37; }, { key: 'plus' }));
    this.stakes(P, D); put(P, 'hack-row', D.button('🎡 Spin!', () => { this.down = this.bet; this.pay(this.down); this.n = spin(); this.run = 3; this.clock = 0; sfx('spin'); }, { key: 'spin', cls: 'yes' }), D.button('🔍 What are my chances?', () => { const k = chances(this.on); D.say(this.ask++ % 2 ? `${k} of the 37 numbers win: ${fraction(k, 37)}, or ${percentOf(k, 37)}. And if you win, you get your coins ${betOn(this.on).pays} times.` : 'How many numbers are on the wheel? (Do not forget the 0!) And how many of them make you win?', true); }, { key: 'odds', cls: 'small' }), D.button('📈 100 quick turns', () => this.hundred(D), { key: 'hundred', cls: 'small' }), this.more(D)); if (this.history.length) P.append(el('p', 'desk-last', `Last: ${this.history.map(n => `${{ red: '🔴', black: '⚫', green: '🟢' }[color(n)]}${n}`).join('  ')}`));
  }
}
export const TABLES = { blackjack: { page: BlackjackTable, icon: '🃏', name: 'Blackjack', text: 'Play blackjack' }, poker: { page: PokerTable, icon: '⛄', name: 'Poker', text: 'Play poker with Bob' }, roulette: { page: RouletteTable, icon: '🎡', name: 'Roulette', text: 'Play roulette' } };

// -------------------------------------------------------- what they look like ---
const WOOD = 0x8a4a26, FELT = 0x1f8a52, GOLD = 0xffc93c, RED = 0xd8283f, WHITE = 0xffffff, INK = 0x2a1a2e;
export function tableModel(kind) {
  const g = new T.Group(), flat = { rot: [Math.PI / 2, 0, 0] }; add(g, 'cyl', [0.22, 0.4, 0.6, 14], WOOD, [0, 0.3, 0]);
  if (kind === 'roulette') { add(g, 'cyl', [1, 0.8, 0.24, 30], WOOD, [0, 0.7, 0]); add(g, 'tor', [0.98, 0.06], GOLD, [0, 0.82, 0], flat); const w = new T.Group(); w.position.y = 0.84; for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; add(w, 'raw', [0.13, 0.05, 0.28], i ? i % 2 ? RED : INK : FELT, [Math.sin(a) * 0.75, 0, Math.cos(a) * 0.75], { rot: [0, a, 0] }); } add(w, 'cone', [0.56, 0.2, 24], 0xb8692e, [0, 0.06, 0]); for (let i = 0; i < 4; i++) add(w, 'cap', [0.03, 0.34], GOLD, [Math.sin(i * 1.571) * 0.2, 0.22, Math.cos(i * 1.571) * 0.2], { rot: [Math.PI / 2, 0, -i * 1.571] }); add(w, 'sph', [0.09], GOLD, [0, 0.26, 0]); add(w, 'sph', [0.06], WHITE, [0.6, 0.08, 0.4]); melt(w); g.add(w); g.wheel = w; }
  else { add(g, 'cyl', [1.15, 1.05, 0.16, 30], WOOD, [0, 0.68, 0], { scale: [1, 1, 0.72] }); add(g, 'cyl', [1.05, 1.05, 0.05, 30], kind === 'poker' ? 0x2f5fb0 : FELT, [0, 0.775, 0], { scale: [1, 1, 0.72] }); for (let i = 0; i < 5; i++) { add(g, 'raw', [0.17, 0.02, 0.24], i > 2 ? RED : WHITE, [-0.44 + i * 0.22, 0.81, 0.3], { rot: [0, (2 - i) * 0.12, 0] }); if (i < 3) add(g, 'gem', [0.035], i % 2 ? INK : RED, [-0.44 + i * 0.22, 0.825, 0.3]); } for (const [x, z, n, c] of [[-0.6, -0.1, 4, RED], [-0.4, -0.3, 6, GOLD], [0.55, -0.15, 5, 0x2f8bff]]) for (let i = 0; i < n; i++) add(g, 'cyl', [0.1, 0.1, 0.035, 14], i % 2 ? WHITE : c, [x, 0.82 + i * 0.037, z]); }
  return g;
}
// A table in a room, with somebody behind it. open(kind): when somebody sits down.
export function addTable(game, kind, m, open) {
  const o = tableModel(kind), T0 = TABLES[kind], who = person(kind === 'poker' ? 'snowman' : kind === 'roulette' ? 'realSanta' : 'snowThrow'); o.position.set(m.x, 0, m.z); game.scene.add(o); game.extras.push(o); who.root.scale.multiplyScalar(kind === 'blackjack' ? 1 : 0.5); who.root.position.set(m.x, 0, m.z - 1.25); game.scene.add(who.root); game.extras.push(who.root); const pic = picture(T0.icon, 0.8); pic.position.set(m.x, 2.5, m.z - 0.6); game.scene.add(pic); game.extras.push(pic);
  for (const x of [-0.7, 0, 0.7]) game.world.bumpers.push({ x: m.x + x, z: m.z, r: 0.5 }); game.world.bumpers.push({ x: m.x, z: m.z - 1.25, r: 0.5 }); let t = Math.random() * 9;
  game.addThing({ x: m.x, z: m.z, range: 1.9, table: kind, label: () => (game.state === 'playing' && !m.room?.cleared && !game.extra ? '' : T0.text), use: () => open(kind) }); return { tick(dt) { t += dt; if (o.wheel) o.wheel.rotation.y += dt * 1.2; if (who.p.head) who.p.head.rotation.z = Math.sin(t * 1.7) * 0.08; if (who.p.armR?.rotation) who.p.armR.rotation.x = -0.9 + Math.sin(t * 3) * 0.25; pic.position.y = 2.5 + Math.sin(t * 2) * 0.07; } };
}
// Everybody shares one purse. Your pages wait for you: if you stand up in the middle, the cards are still there.
export class Casino {
  constructor(game, on) { this.game = game; this.purse = new Purse(on); this.pages = {}; }
  open(kind) { if (this.game.state !== 'playing') return; if (!progress.found.casino) { progress.found.casino = true; keepProgress(this.game); this.news = true; } const { page: Page } = TABLES[kind]; return new Desk(this.game, this.pages[kind] ??= new Page(this.purse)); }
}

// ------------------------------------------------------------- the game ---
export class CasinoGame extends Extra {
  start() {
    const { game: g } = this, map = plainRoom(17, 13, { layout: 'open', amount: 0 }, 4); for (const row of map) for (let c = 0; c < row.length; c++) if (row[c] !== '.') row[c] = '.'; for (const [x, z] of [[0, 0], [16, 0], [0, 12], [16, 12]]) map[z][x] = 'O'; map[10][8] = '@';
    this.floor({ name: 'The Lucky Snowflake', theme: 'casino', size: [17, 13], rooms: { boss: { at: [0, 0], map: written(map) } } }, this.mine(), { song: 'casino' }); this.settle(); const R = g.world.rooms.boss; this.casino = new Casino(g, p => { this.best(p.coins); if (p.coins >= GOAL && !this.rich) { this.rich = true; sfx('solve'); if (!progress.done.casino) { progress.done.casino = true; keepProgress(g); } g.hud.toastAll(`🏆 ${GOAL} coins! That was luck AND thinking. A clever elf would stop now...`, 6); } });
    this.tables = [['blackjack', -5, -2], ['roulette', 0, -3.4], ['poker', 5, -2]].map(([k, x, z]) => addTable(g, k, { x: R.x + x, z: R.z + z, room: R }, () => this.casino.open(k))); this.best(START); g.hud.banner('The Lucky Snowflake', 'Everything is chocolate. Nothing is real money!'); g.after(2.6, () => g.hud.toastAll(`Walk up to a table and sit down. Can you get ${GOAL} coins?`, 5));
  }
  tick(dt) { for (const t of this.tables) t.tick(dt); }
  goal() { return `🪙 ${this.casino.purse.coins} · 🏆 Best: ${progress.best.casino || START}`; }
}
