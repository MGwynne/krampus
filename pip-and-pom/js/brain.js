// ---------------------------------------------------------------------------
// brain.js: code made of blocks, for an elf, a monster or a boss.
//   BLOCKS     every block there is, and what you can choose in it
//   cleanCode  checks a program that was saved
//   Brain      runs a program, one block at a time
//
// A program is a list of stacks. The first is "forever", the others start with "when".
// A block looks like this: { b: 'if', c: 'close', in: [ ...more blocks ] }
// ---------------------------------------------------------------------------
import { ATTACKS, BOSS_ATTACKS } from './parts.js';
import { BOSS_MOVES } from './bosses.js';
import { angleTo, dist, inside, turnTo } from '../../game/js/actor.js';
import { hasJingle } from '../../game/js/stronger.js';

const HERO = ['hero'], OTHERS = ['monster', 'boss'];
// c = the questions, t = who to go for, e = what starts a "when". who = who can use it (everybody, if it does not say).
export const ASK = {
  foe: { hero: 'a monster is here', other: 'an elf is here' }, low: { text: 'my health is under 30%' }, half: { text: 'my health is under 50%' }, close: { text: 'my target is close' }, far: { text: 'my target is far away' },
  red: { text: 'I am standing in red', who: HERO }, item: { text: 'my special item is ready', who: HERO }, boss: { text: 'the boss is here', who: HERO }, friend: { text: 'my friend is down', who: HERO }, luck: { text: '🎲 1 time in 2' },
};
const AIM = { near: { text: 'nearest' }, away: { text: 'furthest away' }, weak: { text: 'least health' }, strong: { text: 'most health' }, boss: { text: 'the boss', who: HERO } };
const START = { hurt: { text: 'I get hurt' }, half: { text: 'my health drops under half' }, boss: { text: 'the boss appears', who: HERO }, foe: { text: 'an elf comes in', who: OTHERS } };
const plain = L => Object.fromEntries(L.map(([k, text]) => [k, { text }]));
export const BLOCKS = {
  forever: { icon: '🔁', text: ['forever'], kind: 'hat', holds: true },
  when: { icon: '🚩', text: ['when', 'e'], of: { e: START }, kind: 'hat', holds: true },
  if: { icon: '❓', text: ['if', 'c'], of: { c: ASK }, kind: 'control', holds: true },
  ifelse: { icon: '❓', text: ['if', 'c'], of: { c: ASK }, kind: 'control', holds: true, or: true },
  repeat: { icon: '🔂', text: ['repeat', 'n', 'times'], of: { n: plain([['2', '2'], ['3', '3'], ['5', '5'], ['10', '10']]) }, kind: 'control', holds: true },
  wait: { icon: '⏱️', text: ['wait', 's', 'seconds'], of: { s: plain([['1', '1'], ['2', '2'], ['3', '3'], ['0.5', 'half a']]) }, kind: 'control' },
  target: { icon: '🎯', text: ['target the', 't'], of: { t: AIM }, kind: 'move' },
  walk: { icon: '👟', text: ['walk to my target'], kind: 'move' },
  run: { icon: '🏃', text: ['run away from my target'], kind: 'move' },
  round: { icon: '🌀', text: ['walk round my target'], kind: 'move' },
  dodge: { icon: '🤸', text: ['get out of the red'], kind: 'move', who: HERO },
  explore: { icon: '🧭', text: ['go where the arrow points'], kind: 'move', who: HERO },
  fetch: { icon: '💖', text: ['fetch hearts and stars'], kind: 'move', who: HERO },
  attack: { icon: '⚔️', text: ['attack'], kind: 'fight', who: HERO },
  hit: { icon: '⚔️', text: ['attack with', 'a'], of: { a: 'attacks' }, kind: 'fight', who: OTHERS },
  item: { icon: '✨', text: ['use my special item'], kind: 'fight', who: HERO },
  jingle: { icon: '🔔', text: ['Jingle Boom (level 8)'], kind: 'fight', who: HERO },
  snowman: { icon: '⛄', text: ['call my snowman'], kind: 'fight', who: HERO },
  help: { icon: '🤗', text: ['help my friend up'], kind: 'fight', who: HERO },
  say: { icon: '💬', text: ['say', 'w'], of: { w: plain([['ha', 'Ha ha!'], ['grr', 'Grrr!'], ['help', 'Help!'], ['yum', 'Yum yum!'], ['catch', "Can't catch me!"], ['merry', 'Merry Christmas!']]) }, kind: 'fight' },
};
const MOST = 60, DEEP = 6;
const allowed = (o, kind) => !o.who || o.who.includes(kind);
export const palette = kind => Object.keys(BLOCKS).filter(b => b !== 'forever' && allowed(BLOCKS[b], kind));
// What can be chosen in a block. A monster can only use the attacks that it has.
export function choices(block, key, kind, design) {
  const of = BLOCKS[block.b].of[key]; if (of === 'attacks') return { any: 'any attack', ...Object.fromEntries(design.attacks.map(a => { const o = (kind === 'boss' ? BOSS_ATTACKS : ATTACKS)[a]; return [a, `${o.icon} ${o.name}`]; })) };
  return Object.fromEntries(Object.entries(of).filter(([, o]) => allowed(o, kind)).map(([k, o]) => [k, o.text || (kind === 'hero' ? o.hero : o.other)]));
}
export const newBlock = (b, kind, design) => { const o = BLOCKS[b], out = { b }; for (const k in o.of || {}) [out[k]] = Object.keys(choices({ b }, k, kind, design)); if (o.holds) out.in = []; if (o.or) out.or = []; return out; };
export function cleanCode(code, kind, design) {
  if (!code || !Array.isArray(code.does)) return null; let n = 0;
  const list = (L, deep) => (Array.isArray(L) && deep < DEEP ? L : []).flatMap(q => { const o = Object.hasOwn(BLOCKS, q?.b) && BLOCKS[q.b]; if (!o || !allowed(o, kind) || (o.kind === 'hat') !== (deep === 0) || ++n > MOST) return []; const out = newBlock(q.b, kind, design); for (const k in o.of || {}) if (Object.hasOwn(choices(q, k, kind, design), q[k])) out[k] = q[k]; if (o.holds) out.in = list(q.in, deep + 1); if (o.or) out.or = list(q.or, deep + 1); return [out]; });
  const does = list(code.does, 0), first = does.find(q => q.b === 'forever') || { b: 'forever', in: [] }; return { on: !!code.on, does: [first, ...does.filter(q => q.b === 'when')] };
}
export const canAdd = (code, deep) => { let n = 0; const count = L => L.forEach(q => { n++; count(q.in || []); count(q.or || []); }); count(code.does); return n < MOST && deep < DEEP; };

// Ready-made programs, to play with and to change.
const B = (b, more = {}) => ({ b, ...more }), chase = [B('target', { t: 'near' }), B('walk')];
export const READY = {
  hero: {
    '🦁 Brave': [B('forever', { in: [B('ifelse', { c: 'foe', in: [...chase, B('if', { c: 'close', in: [B('attack')] })], or: [B('explore')] })] })],
    '🦊 Clever': [B('forever', { in: [B('ifelse', { c: 'foe', in: [B('if', { c: 'red', in: [B('dodge')] }), ...chase, B('if', { c: 'close', in: [B('attack')] }), B('if', { c: 'item', in: [B('item')] })], or: [B('fetch'), B('explore')] })] }), B('when', { e: 'half', in: [B('say', { w: 'help' }), B('repeat', { n: '5', in: [B('run')] })] })],
  },
  monster: {
    '🐺 Hunter': [B('forever', { in: [...chase, B('if', { c: 'close', in: [B('hit', { a: 'any' })] })] })],
    '🐭 Scaredy': [B('forever', { in: [B('target', { t: 'near' }), B('ifelse', { c: 'close', in: [B('run')], or: [B('hit', { a: 'any' }), B('walk')] })] }), B('when', { e: 'hurt', in: [B('say', { w: 'help' }), B('repeat', { n: '3', in: [B('run')] })] })],
    '🌀 Circler': [B('forever', { in: [B('target', { t: 'weak' }), B('walk'), B('repeat', { n: '5', in: [B('round')] }), B('hit', { a: 'any' })] })],
  },
  boss: {
    '👊 Fighter': [B('forever', { in: [...chase, B('walk'), B('walk'), B('hit', { a: 'any' })] })],
    '🎭 Show-off': [B('forever', { in: [B('target', { t: 'strong' }), B('repeat', { n: '5', in: [B('walk')] }), B('hit', { a: 'any' }), B('say', { w: 'ha' })] }), B('when', { e: 'half', in: [B('say', { w: 'grr' }), B('repeat', { n: '3', in: [B('hit', { a: 'any' })] })] })],
  },
};

// Which way to walk to get there, round the walls and the furniture? Straight there if nothing is in the way.
export function wayTo(world, me, to) {
  const straight = angleTo(me, to), far = dist(me, to); if (far < 0.05 || world.reach(me.x, me.z, straight, 0.34, far) >= far - 0.6) if (!world.bumpers.some(b => { const k = (b.x - me.x) * Math.sin(straight) + (b.z - me.z) * Math.cos(straight), off = Math.abs((b.x - me.x) * Math.cos(straight) - (b.z - me.z) * Math.sin(straight)); return k > 0 && k < far - 1.4 && off < b.r + 0.36; })) return straight;
  const c0 = Math.round(me.x), r0 = Math.round(me.z), W = world.grid[0].length, key = (c, r) => r * W + c, seen = new Set([key(Math.round(to.x), Math.round(to.z))]), todo = [[Math.round(to.x), Math.round(to.z)]];
  const shut = (c, r) => world.grid[r]?.[c] !== 0 || world.bumpers.some(b => Math.hypot(b.x - c, b.z - r) < b.r + 0.3);
  for (let i = 0; i < todo.length && i < 3000; i++) { const [c, r] = todo[i]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + a, z = r + b; if (x === c0 && z === r0) return angleTo(me, { x: c, z: r }); if (seen.has(key(x, z)) || shut(x, z)) continue; seen.add(key(x, z)); todo.push([x, z]); } }
  return straight;
}

const TICK = 0.03;
export class Brain {
  constructor(host, kind, design) { this.host = host; this.kind = kind; this.design = design; this.code = design.code; this.game = host.game; this.target = null; this.now = null; this.lit = 0; this.pause = 0; this.want = null; this.was = {}; this.busy = false; }
  // For elves and monsters. A boss has its own clock, and calls main() itself.
  step(dt) {
    this.want = null; this.every?.(dt); this.pause -= dt; let guard = 0; this.script ??= this.main();
    while (this.pause <= 0 && guard++ < 40) { const n = this.script.next(); if (n.done) { this.script = this.main(); this.pause = TICK; } else this.pause = n.value; }
  }
  set doing(fn) { if (this.kind === 'boss') this.host.every = fn; else this.every = fn; }
  // Forever, one block after another. Something for a "when"? Do that first, and then carry on.
  *main() {
    this.busy = false; const [main, ...when] = this.code.does, it = this.list(main.in);
    for (;;) { const w = !this.busy && when.find(q => this.started(q)); if (w) { this.light(w); yield* this.list(w.in); this.doing = null; } const n = it.next(); if (n.done) { this.light(main); yield TICK; return; } yield n.value; }
  }
  started(q) {
    const { was } = this, now = { hurt: this.health, half: this.share < 0.5, boss: !!this.boss, foe: this.foes.length > 0 }[q.e], id = this.code.does.indexOf(q), old = was[id]; was[id] = now;
    return q.e === 'hurt' ? now < old : now && !old && (old !== undefined || q.e !== 'half');
  }
  *list(L) { for (const q of L) { this.light(q); yield* this.block(q); } }
  light(q) { this.now = q; this.lit = this.game.clock; }

  // ------------------------------------------------------- what it can see ---
  get health() { return this.kind === 'hero' ? this.host.s.health : this.host.hp; }
  get share() { return this.health / (this.kind === 'hero' ? this.host.maxHealth : this.host.maxHp); }
  get foes() { const { host, game } = this; return this.kind === 'hero' ? game.enemies.filter(e => e.room === host.room && e.state !== 'dying' && e.state !== 'sleep') : game.players.filter(p => !p.down && game.world.roomAt(p.x, p.z) === host.room); }
  get boss() { const b = this.foes.find(e => e.isBoss); return b || null; }
  aim(t = 'near') {
    const L = this.foes, life = e => e.hp ?? e.s.health, by = { near: e => dist(e, this.host), away: e => -dist(e, this.host), weak: life, strong: e => -life(e), boss: e => (e.isBoss ? 0 : 99) + dist(e, this.host) }[t]; return this.target = L.length ? L.reduce((a, b) => (by(b) < by(a) ? b : a)) : null;
  }
  get aimed() { return this.target && this.foes.includes(this.target) ? this.target : this.aim(); }
  gap(t) { return dist(t, this.host) - t.radius - this.host.radius; }
  inRed(x = this.host.x, z = this.host.z) { return this.game.dangers.some(d => [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(([a, b]) => inside(d.s, x + a, z + b))); }
  ask(c) {
    const { host } = this, t = c === 'close' || c === 'far' ? this.aimed : null;
    return { foe: () => this.foes.length > 0, low: () => this.share < 0.3, half: () => this.share < 0.5, close: () => !!t && this.gap(t) < (this.kind === 'boss' ? 2.2 : 0.95), far: () => !!t && this.gap(t) > 3.2, red: () => this.inRed(), item: () => !!host.s.item && host.itemWait <= 0, boss: () => !!this.boss, friend: () => !!host.mate?.down, luck: () => Math.random() < 0.5 }[c]();
  }

  // ------------------------------------------------------- what it can do ---
  go(angle, dt) {
    const { host, kind } = this; if (kind === 'hero') { this.want = [Math.sin(angle), Math.cos(angle)]; return; } if (kind === 'monster') { host.go(angle, host.base.speed, dt); return; }
    host.moving = true; host.angle = turnTo(host.angle, angle, dt * 6); const v = host.cfg.speed * host.speed * dt; this.game.world.move(host, Math.sin(angle) * v, Math.cos(angle) * v); host.stayHome();
  }
  *steps(way, seconds = 0.24) { this.doing = dt => { const a = way(); if (a !== null && a !== undefined) this.go(a, dt); }; yield seconds; this.doing = null; }
  to(q) { let a = null, when = -1; return () => { const { clock, world } = this.game; if (clock - when > 0.12) { when = clock; a = wayTo(world, this.host, q); } return a; }; }
  *block(q) {
    const { host, game, kind } = this;
    if (q.b === 'if' || q.b === 'ifelse') { if (this.ask(q.c)) yield* this.list(q.in); else yield* this.list(q.or || []); return; }
    if (q.b === 'repeat') { for (let i = 0; i < Number(q.n); i++) { this.light(q); yield* this.list(q.in); yield 0.01; } return; }
    if (q.b === 'wait') { yield Number(q.s); return; }
    if (q.b === 'target') { this.aim(q.t); return; }
    if (q.b === 'say') { game.fx.text(host.x, host.tall || 2.1, host.z, choices(q, 'w', kind)[q.w], 'xp'); yield 0.15; return; }
    if (['walk', 'run', 'round'].includes(q.b)) {
      const t = this.aimed; if (!t) { yield TICK; return; } if (q.b === 'walk') { const near = kind === 'boss' ? 1.2 : 0.55, way = this.to(t); if (this.gap(t) > near) yield* this.steps(() => (this.gap(t) > near ? way() : null)); else yield TICK; return; }
      yield* this.steps(q.b === 'run' ? () => this.away(t) : () => angleTo(host, t) + (dist(host, t) < 2.4 ? 2 : 1.4)); return;
    }
    if (q.b === 'hit') { yield* kind === 'boss' ? this.bossHit(q.a) : this.monsterHit(q.a); return; }
    // Only for elves from here on.
    if (q.b === 'attack') { this.face(); for (let i = 0; i < 40 && host.swingWait > 0; i++) yield TICK; this.face(); host.attack(); yield 0.12; }
    if (q.b === 'item') { this.face(); if (host.s.item && host.itemWait <= 0 && !(host.s.item === 'heart' && host.s.health >= host.maxHealth)) game.items.use(host); yield 0.1; }
    if (q.b === 'jingle') { if (hasJingle(host.s) && host.jingleWait <= 0) host.jingle(); yield 0.1; }
    if (q.b === 'snowman') { if (host.s.friend && host.friendWait <= 0) host.callFriend(); yield 0.1; }
    if (q.b === 'dodge') { if (this.inRed()) yield* this.steps(() => this.safeWay(), 0.12); else yield TICK; }
    if (q.b === 'fetch') {                                                              // keep going until it has it. Is it taking too long? Then forget about that one
      const skip = this.skip ??= new Set(), L = game.pickups.filter(p => !skip.has(p) && p.t > 0.5 && p.kind !== 'item' && game.world.roomAt(p.x, p.z) === host.room && (p.owner === undefined || p.owner === host.i) && !(p.kind === 'heart' && host.s.health >= host.maxHealth)); if (!L.length) { yield TICK; return; }
      const it = L.reduce((a, b) => (dist(b, host) < dist(a, host) ? b : a)), way = this.to(it); for (let i = 0; i < 24 && game.pickups.includes(it) && !this.foes.length; i++) yield* this.steps(way); if (game.pickups.includes(it) && !this.foes.length) skip.add(it);
    }
    if (q.b === 'help') { if (host.mate?.down) yield* this.help(host.mate); else yield TICK; }
    if (q.b === 'explore') { const g = game.findGoal(host); if (!g) { yield 0.1; return; } if (g.help) { yield* this.help(host.mate); return; } if (g.use && host.near && dist(host.near, g) < 1.6) { host.near.use(host); yield 0.5; return; } yield* this.steps(this.to(g)); }
  }
  *help(mate) { if (dist(mate, this.host) > 1.2) yield* this.steps(this.to(mate)); else { this.doing = dt => { if (mate.down) { this.host.helping = mate; mate.beingHelped = dt; } }; yield 0.2; this.doing = null; } }
  face() { const t = this.aimed; if (t) this.host.angle = angleTo(this.host, t); return t; }
  // Straight away from it, unless there is a wall. Then along the wall.
  away(t) { const a = angleTo(t, this.host), { world } = this.game, r = this.host.radius; return [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8].map(k => [Math.min(2, world.reach(this.host.x, this.host.z, a + k, r, 2)) - Math.abs(k) * 0.35, a + k]).sort((x, y) => y[0] - x[0])[0][1]; }
  safeWay() { const { host } = this, { world } = this.game; for (const d of [0.6, 1.1, 1.7, 2.4, 3.2]) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = host.x + Math.sin(a) * d, z = host.z + Math.cos(a) * d; if (!this.inRed(x, z) && world.reach(host.x, host.z, a, 0.3, d) >= d - 0.05) return a; } return null; }
  // The red warning and the rest afterwards are the same as always, so code can never make an attack unfair.
  *monsterHit(a) { const { host } = this, t = this.aimed; if (!t) { yield TICK; return; } for (let i = 0; i < 60 && host.wait > 0; i++) yield TICK; host.choose(this.design.attacks.includes(a) ? a : undefined); host.windup(t); yield 0.05; }
  *bossHit(a) { const { host } = this, L = host.cfg.moves[host.phase - 1], m = this.design.attacks.includes(a) ? BOSS_MOVES[a] : L[Math.floor(Math.random() * L.length)]; if (!host.target) { yield 0.1; return; } this.busy = true; yield* m(host); host.act2 = 'rest'; yield 0.9 / host.speed; host.act2 = ''; this.busy = false; }
}
