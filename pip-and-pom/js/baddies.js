// ---------------------------------------------------------------------------
// baddies.js: "Krampus's Bad Day". You are Krampus or Master Santa, and the elves will not leave you alone.
// ROLES says what each of them can do. The elves are ordinary enemies who look like Pip and Pom.
// ---------------------------------------------------------------------------
import { Extra, plainRoom, written } from './extras.js';
import { newStats } from './player.js';
import { HEROES, SOLO } from './config.js';
import { Boss, BOSS_MOVES } from './bosses.js';
import { popUp } from './dark.js';
import { thing } from './models.js';
import { petDesign } from './makers.js';
import { CATS } from './pet.js';
import { dist, pick } from '../../game/js/actor.js';
import { sfx } from './audio.js';

const front = (p, d) => ({ x: p.x + Math.sin(p.angle) * d, z: p.z + Math.cos(p.angle) * d });
const hitAll = (p, at, r, damage, push = 9) => { let n = 0; for (const e of [...p.game.enemies]) if (e.state !== 'dying' && dist(e, at) < r + e.radius) { e.hurt(damage, 'item', p.x, p.z, push); n++; } return n; };
const foes = p => p.game.enemies.filter(e => e.room === p.room && !['dying', 'sleep'].includes(e.state)).sort((a, b) => dist(a, p) - dist(b, p));
const smash = (p, d, r, k, color) => { const { game } = p, at = front(p, d); p.swingWait = 0.62; p.swing = 0.2; p.flip = !p.flip; sfx('swing'); game.fx.slash(p.x, p.z, p.angle, p.flip); game.fx.ring(at.x, at.z, r, color, 0.25); if (hitAll(p, at, r, p.s.sword * k)) game.fx.bump(0.06, p); };
const ready = (p, wait) => { if (p.itemWait > 0) { sfx('no'); return false; } p.itemWait = p.itemTotal = wait; return true; };

export const ROLES = {
  krampus: {
    icon: '😈', name: 'Krampus', text: 'He jumps, and calls up roots', body: 'krampus', slot: { icon: '🦘', name: 'Big jump' }, moves: 'BIG JUMP, spinning chains, and ROOTS',
    attack: p => smash(p, 1.15, 1.25, 1, 0xff7a2c),
    item: p => { if (!ready(p, 4)) return; const e = foes(p).find(q => dist(q, p) < 7), d = Math.min(e ? dist(e, p) : 3.6, p.game.world.reach(p.x, p.z, e ? Math.atan2(e.x - p.x, e.z - p.z) : p.angle, p.radius, 7)); if (e) p.angle = Math.atan2(e.x - p.x, e.z - p.z); p.leap = { t: 0, from: { x: p.x, z: p.z }, to: front(p, d) }; p.safe = Math.max(p.safe, 0.75); sfx('dash'); },
    use: p => { if (p.dashWait > 0) { sfx('no'); return; } p.dashWait = 3; p.whirl = 0.5; sfx('spin'); sfx('bells'); p.game.fx.ring(p.x, p.z, 2.6, 0xa9b2c2, 0.4); hitAll(p, p, 2.4, p.s.sword * 1.2, 12); },
    big: p => { sfx('roar'); sfx('root'); for (let i = 0; i < 12; i++) for (const far of [1.8, 3.4]) { const a = i / 12 * 6.283 + far, at = { x: p.x + Math.sin(a) * far, z: p.z + Math.cos(a) * far }; if (!p.game.world.blocked(at.x, at.z, 0.2)) p.game.after(far * 0.12, () => popUp(p.game, at, 1.1)); } p.game.fx.bump(0.3, p); hitAll(p, p, 4.2, p.s.sword * 2.4, 10); },
  },
  santa: {
    icon: '🎅', name: 'Master Santa', text: 'He throws presents and rides his sleigh', body: 'masterSanta', slot: { icon: '🎁', name: 'Giant presents' }, moves: 'GIANT PRESENTS, a sleigh ride, and a ring of STARS',
    attack: p => smash(p, 1.2, 1.2, 1.05, 0xffc93c),
    item: p => { if (!ready(p, 4)) return; const L = foes(p).filter(e => dist(e, p) < 8); for (let i = 0; i < 3; i++) { const e = L[i % Math.max(1, L.length)], f = front(p, 2.5 + i), to = e && i < L.length ? e : { x: f.x + (i - 1) * 1.1, z: f.z }; p.game.after(i * 0.16, () => p.game.items.lob({ from: p, to: { x: to.x, z: to.z }, model: 'giant', r: 1.6, damage: p.s.sword * 1.5, friendly: true, time: 0.6, y: 2 })); } p.swing = 0.2; },
    use: p => { if (p.dashWait > 0) { sfx('no'); return; } p.dashWait = 3; sfx('bells'); p.startRide(); },
    big: p => { sfx('magic'); sfx('boom'); p.game.fx.bump(0.3, p); hitAll(p, p, 2.6, p.s.sword * 1.2, 10); for (let i = 0; i < 14; i++) p.game.items.shoot({ from: p, angle: i / 14 * 6.283, speed: 7, model: 'star', damage: p.s.sword * 1.3, friendly: true, size: 1.3, life: 1.1 }); },
  },
};
// The parts of a baddie that move every frame.
function stepRole(p, dt) {
  if (p.leap) { const l = p.leap; l.t += dt; const k = Math.min(1, l.t / 0.5), x = l.from.x + (l.to.x - l.from.x) * k, z = l.from.z + (l.to.z - l.from.z) * k; if (!p.game.world.blocked(x, z, p.radius)) { p.x = x; p.z = z; } p.high = Math.sin(k * Math.PI) * 1.8; if (k === 1) { p.leap = null; p.high = 0; sfx('thump'); p.game.fx.bump(0.2, p); p.game.fx.explosion(p.x, p.z, 2.1, [0xff7a2c, 0xffffff, 0xffc93c]); hitAll(p, p, 2.1, p.s.sword * 2, 11); } }
  p.whirl = Math.max(0, (p.whirl || 0) - dt);
  if (p.ride) { p.rideTime -= dt; const v = 11 * dt; p.game.world.move(p, Math.sin(p.angle) * v, Math.cos(p.angle) * v); p.safe = Math.max(p.safe, 0.1); for (const e of [...p.game.enemies]) if (!p.bumped.has(e) && e.state !== 'dying' && dist(e, p) < e.radius + 1.1) { p.bumped.add(e); e.hurt(p.s.sword * 1.6, 'item', p.x, p.z, 13); } p.game.fx.burst(p.x, 0.3, p.z, { n: 2, colors: [0xffc93c, 0xffffff], speed: 2 }); if (p.rideTime <= 0) { p.game.scene.remove(p.ride); p.ride = null; } }
}

for (const o of Object.values(ROLES)) o.step = stepRole;

// Four kinds of cross little elf.
const ELVES = {
  elfPip: { family: 'elf', brain: 'swing', hp: 24, damage: 9, speed: 2.7, windup: 0.75, rest: 1.1, size: 0.82 },
  elfPom: { family: 'elf', brain: 'shoot', hp: 20, damage: 8, speed: 2, windup: 0.8, rest: 1.9, size: 0.82, what: 'snowball', shotSpeed: 6 },
  elfGinger: { family: 'elf', brain: 'pounce', hp: 40, damage: 11, speed: 2.2, windup: 0.8, rest: 1.4, size: 0.95, blast: 1.1, leap: 3.2 },
  elfMaster: { family: 'elf', brain: 'lob', hp: 30, damage: 11, speed: 1.8, windup: 0.7, rest: 2.1, size: 0.88, what: 'mint', blast: 1.35 },
};
const SAYS = ['Get him!', 'For Christmas!', 'Give it back!', 'Naughty list!', 'Hee hee!', 'Attack!', 'Oi, big nose!'];
// A very big cat lands on somebody.
const catFall = b => b.lobs(() => { const o = petDesign(CATS[0]).root; o.scale.setScalar(2.6); return o; }, 3, 1.7, { gap: 0.6 });

export class Baddies extends Extra {
  above = true;                                                          // only from above: you are much too big to look out of your own eyes
  start() {
    const room = (at, layout, seed, more = {}) => ({ at, map: written(plainRoom(15, 11, { layout, amount: 4, ...more }, seed)), ...more }), start = room([0, 0], 'open', 3), boss = room([1, 1], 'open', 9, { boss: true, amount: 2 }); start.map[5] = start.map[5].slice(0, 3) + '@' + start.map[5].slice(4);
    this.floor({ name: "Krampus's Bad Day", theme: 'fortress', bossLine: 'They are HUGE!', rooms: { start, hall: { ...room([1, 0], 'posts', 5), look: 'fortress' }, toys: { ...room([2, 0], 'walls', 6), look: 'workshop' }, cold: { ...room([2, 1], 'ring', 7), look: 'snow' }, boss }, doors: [['start', 'e', 'hall'], ['hall', 'e', 'toys'], ['toys', 's', 'cold'], ['cold', 'w', 'boss']] }, this.game.stats.map((s, i) => ({ ...newStats(), name: 'Baddie', health: 240, maxHealth: 240, sword: 15, jingle: true, outfit: 'plain' })), { song: 'boss' });
    const { game: g } = this, R = g.world.rooms, more = g.solo ? 0 : 2; g.getUps = Math.max(1, g.getUps);
    const elf = (t, x, z, r) => this.minion(t, x, z, r, { ...ELVES[t], xp: 0 }); this.crowd(R.hall, ['elfPip', 'elfPip', 'elfPip', 'elfPom', ...Array(more).fill('elfPip')], elf, 1, 'w'); this.crowd(R.toys, ['elfPom', 'elfPom', 'elfGinger', 'elfPip', 'elfPip', ...Array(more).fill('elfPom')], elf, 2, 'w'); this.crowd(R.cold, ['elfMaster', 'elfMaster', 'elfGinger', 'elfPip', 'elfPom', 'elfPip', ...Array(more).fill('elfGinger')], elf, 3, 'n');
    const M = BOSS_MOVES, big = (type, name, x, moves) => this.add(new Boss(g, type, R.boss.x + x, R.boss.z, R.boss, { name, hp: Math.round(330 * (g.solo ? SOLO.bossHealth : 1.2)), radius: 0.85, speed: 1.9, damage: 14, xp: 0, colors: [HEROES[x < 0 ? 0 : 1].color, 0xffffff], moves: [moves] }));
    this.two = [big('giantPip', 'Giant Pip', -2.5, [M.smash, M.charge, M.snowballs, M.stomp]), big('giantPom', 'Giant Pom', 2.5, [M.snowballs, M.smash, catFall, M.leap])]; g.boss = this.two[0]; this.settle();
    g.hud.banner("Krampus's Bad Day", 'The elves are in your house!'); g.players.forEach(p => this.choose(p)); this.shout = 3;
  }
  choose(p) { this.game.hud.choose(p.i, { title: 'Who are you?', cards: ['krampus', 'santa'].map(id => ({ id, ...ROLES[id] })), at: p.i, onPick: c => this.become(p, c.id) }); }
  become(p, id) {
    const o = ROLES[id], { game: g } = this, key = a => g.input.name(p.i, a); p.s.name = o.name; p.s.body = o.body; p.role = o; p.radius = 0.5; p.dress(); g.hud.names(); sfx('roar'); g.fx.explosion(p.x, p.z, 1.4, [0xff7a2c, 0xe2273b, 0xffffff]); g.input.of(p.i).pressed.clear();
    g.hud.toast(p.i, `You are ${o.name}! ${key('item')}, ${key('use')} and ${key('jingle')} are your big moves: ${o.moves}.`, 8);
  }
  tick(dt) { const { game: g } = this, [a, c] = this.two, d = dist(a, c); if (d < 2.3 && a.state === 'fight' && c.state === 'fight' && !a.leaping && !c.leaping) { const x = (a.x - c.x) / (d || 1) * dt * 1.6 || dt, z = (a.z - c.z) / (d || 1) * dt * 1.6; g.world.move(a, x, z); g.world.move(c, -x, -z); }
    if ((this.shout -= dt) > 0) return; this.shout = 2.5 + Math.random() * 3; const e = pick(g.enemies.filter(q => q.state === 'walk' && !q.isBoss)); if (e) g.fx.text(e.x, 1.7, e.z, pick(SAYS), 'xp'); }
  goal() { const { game: g } = this, R = Object.values(g.world.rooms), left = R.filter(r => !r.cleared && !r.boss).length; return g.world.rooms.boss.awake ? '' : left ? `🧝 Throw the elves out! ${left} ${left === 1 ? 'room' : 'rooms'} to go` : '🧝 Something big is stamping about...'; }
  roomClear(room) { const { game: g } = this; g.hud.toastAll(pick(['And STAY out!', 'Peace and quiet!', 'My poor carpet...']), 3); g.players.forEach(p => p.heal(60)); }
  bossDown(b) { const { game: g } = this, other = this.two.find(q => q !== b && q.state !== 'dying'); if (!other) return false; g.boss = other; g.enemies = g.enemies.filter(e => e !== b); g.hud.toastAll(`${other.name} is very cross now!`, 3.5); other.speed *= 1.2; return true; }
  bossGone() { this.finish('The elves <span>ran home!</span>', 'Krampus had a mince pie, put his feet up, and nobody hit him with a candy cane all afternoon. A very good day after all.', `⏱️ ${Math.round(this.game.floorTime)} seconds`); }
  fallen() { return 'Beaten by little elves... again!'; }
}
