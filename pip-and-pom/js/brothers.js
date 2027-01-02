// ---------------------------------------------------------------------------
// brothers.js: the brothers' ring. One of you is an elf, and the other one is any boss you have beaten. A pillow fight!
// Nobody is really hurt: every bonk takes one feather away. The elf is quick, and the boss is big and slow.
// KITS says what every boss can do. Playing alone? Then the Sparring partner at the bottom plays the other one.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add } from '../../game/js/models.js';
import { angleTo, dist, pick, turnTo } from '../../game/js/actor.js';
import { Extra, plainRoom, written, progress, keepProgress } from './extras.js';
import { newStats } from './player.js';
import { BOSSES } from './config.js';
import { FLOORS } from './floors.js';
import { GAME_BOSSES } from './parts.js';
import { person, thing } from './models.js';
import { petDesign } from './makers.js';
import { AREAS } from './areas.js';
import { CATS, wag } from './pet.js';
import { ROPES, drawRing } from './ring.js';
import { sfx, music } from './audio.js';

const FEATHERS = { elf: 7, boss: 9 }, WHITE = [0xffffff, 0xf3f0e6, 0xdfe8ff], GOLD = 0xffc93c, PARTY = [0xff4b5c, 0xffc93c, 0x4be07a, 0x4da6ff];

// Every boss you can be: its special pillow (item), its trick (use), and what they are called.
const KITS = {
  megaElf: ['quake', 'Belly flop', 'hop', 'Mega jump'], smallSanta: ['fan', 'Lots of pillows', 'dash', 'Tiny sprint'], snowman: ['blanket', 'Snowy blanket', 'twirl', 'Snow spin'], reindeer: ['roll', 'Antler charge', 'hop', 'Prance'], masterSanta: ['rain', 'Pillows from the sack', 'blink', 'Down the chimney'],
  gnarlwick: ['quake', 'Root stomp', 'twirl', 'Whirling branches'], mamaBramble: ['ring', 'Pillow seeds', 'blink', 'Dig under'], nightwhisper: ['blanket', 'Sleepy blanket', 'blink', 'Into the dark'], krampus: ['rain', 'Naughty pillows', 'twirl', 'Chain spin'],
  foreman: ['fan', 'Pillow machine', 'dash', 'Turbo'], washer: ['ring', 'Spin cycle', 'twirl', 'Extra rinse'], santa2: ['fan', 'Update: pillows', 'dash', 'Rocket boots'], kingPixel: ['rain', 'Falling blocks', 'hop', 'Super jump'], gameOver: ['ring', 'Extra lives', 'blink', 'Lag'],
  donTurron: ['quake', 'Nutty stomp', 'dash', 'Slide'], granPinata: ['ring', 'Fiesta!', 'twirl', 'Party spin'], granTio: ['rain', 'Presents. Oh dear.', 'hop', 'Log roll'], reyCamello: ['blanket', 'Camel blanket', 'dash', 'Gallop'], medianoche: ['ring', 'Twelve bells', 'blink', 'Tick, tock'],
  bigX: ['quake', 'X marks the spot', 'twirl', 'Cross spin'], exwhy: ['fan', 'Both sides', 'blink', 'Swap over'], triangus: ['roll', 'Downhill', 'hop', 'Highland fling'], theHouse: ['rain', 'Jackpot!', 'dash', 'Double or nothing'], infinity: ['ring', 'Endless pillows', 'blink', 'Loop the loop'],
  gravyBoat: ['rain', 'Gravy shower', 'dash', 'Full sail'], kingEdward: ['roll', 'Potato roll', 'hop', 'Royal hop'], bigPig: ['blanket', 'The biggest blanket', 'twirl', 'Piggy spin'], brusselMuscle: ['quake', 'Parp!', 'dash', 'Star jump'], baronPudding: ['ring', 'Pudding party', 'twirl', 'Flaming twirl'],
  goblinKing: ['fan', 'Stolen pillows', 'dash', 'Sneak off'], megaMimic: ['quake', 'Lid slam', 'hop', 'Hungry hop'], beholder: ['ring', 'Ten little looks', 'blink', 'Blink'], archlich: ['rain', 'Books everywhere', 'blink', 'Turn invisible'], cinderclaw: ['fan', 'Hot pillows', 'hop', 'Flap'], demogorgon: ['fan', 'Two heads throw', 'twirl', 'Tentacle twirl'], dungeonSanta: ['rain', 'Roll for pillows', 'blink', 'Turn the page'],
};
const FACE = { megaElf: '🧝', smallSanta: '🎅', snowman: '⛄', reindeer: '🦌', masterSanta: '👑', gnarlwick: '🌳', mamaBramble: '🌿', nightwhisper: '🌙', krampus: '😈', foreman: '🤖', washer: '🧦', santa2: '🚀', kingPixel: '👾', gameOver: '🕹️', donTurron: '🍫', granPinata: '🪅', granTio: '🪵', reyCamello: '🐪', medianoche: '🕛', gravyBoat: '⛵', archlich: '💀', cinderclaw: '🐉', kingEdward: '🥔', bigPig: '🐷', brusselMuscle: '🥬', baronPudding: '🍮', goblinKing: '👺', megaMimic: '🧰', beholder: '👁️', demogorgon: '🐙', dungeonSanta: '🎲', bigX: '✖️', exwhy: '💞', triangus: '📐', theHouse: '🎰', infinity: '♾️' };
const ICON = { quake: '💥', fan: '🪶', blanket: '🛌', roll: '🦌', rain: '🌧️', ring: '🌟' };
export const canBe = Object.keys(KITS);
// The bosses you have beaten, in the story, the secret places, or the boxing ring. Everybody has at least Mega Elf.
export function beatenBosses() {
  const f = progress.found, L = new Set(['megaElf', ...(f.ring || [])]), upTo = (from, n) => { for (let i = 0; i < (n || 0); i++) L.add(FLOORS[from + i]?.boss); }; upTo(0, f.floors); for (const A of AREAS) upTo(A.from, f[A.id]); if (progress.krampus) L.add('krampus'); return GAME_BOSSES.filter(o => KITS[o.id] && L.has(o.id));
}

// ------------------------------------------------------------- bonking ---
const front = (p, d) => ({ x: p.x + Math.sin(p.angle) * d, z: p.z + Math.cos(p.angle) * d }), on = p => p.game.extra?.on && p.game.state === 'playing';
const bonk = (p, at, r) => { const o = p.mate; if (on(p) && dist(o, at) < r + o.radius) o.hurt(1, p.x, p.z); };
const later = (p, s, fn) => p.game.after(s, () => { if (on(p)) fn(); });
const wait = (p, s) => { if (p.itemWait > 0) { sfx('no'); return false; } p.itemWait = p.itemTotal = s; return true; };
const aim = p => { const to = angleTo(p, p.mate), off = Math.atan2(Math.sin(to - p.angle), Math.cos(to - p.angle)); if (Math.abs(off) < 0.8) p.angle = to; };
const toss = (p, angle, o = {}) => p.game.items.shoot({ from: p, angle, speed: 7.5, model: 'pillow', damage: 1, size: 1.1, life: 1.7, by: p, ...o });
// A pillow falls out of the sky. The circle shows where.
const drop = (p, at, time = 0.9, r = 0.95) => { const { game: g } = p; g.fx.warn({ ...at, r }, time, 0xff9ab8); const o = thing('pillow'); o.scale.setScalar(2.2); g.fx.play(o, time, k => { o.position.set(at.x, 0.3 + (1 - k) * 7, at.z); o.rotation.y = k * 6; }); later(p, time, () => { sfx('land'); g.fx.burst(at.x, 0.4, at.z, { n: 18, colors: WHITE, speed: 3, up: 2, grav: 2, life: 1 }); bonk(p, at, r); }); };
const SPECIAL = {
  quake: p => { const { game: g } = p; g.fx.warn({ x: p.x, z: p.z, r: 2.2 }, 0.65, 0xff9ab8); const at = { x: p.x, z: p.z }; p.leap = { t: 0, time: 0.65, from: at, to: at, high: 1.5 }; later(p, 0.65, () => { sfx('thump'); g.fx.bump(0.2, p); g.fx.ring(at.x, at.z, 2.4, GOLD, 0.35); bonk(p, at, 2.2); }); },
  fan: p => { aim(p); for (let i = -2; i <= 2; i++) toss(p, p.angle + i * 0.27); },
  blanket: p => { aim(p); toss(p, p.angle, { model: 'pillow', size: 2.3, speed: 5.5, dizzy: true }); },
  roll: p => { aim(p); p.rush = { t: 0.6, speed: 9.5, hit: true }; sfx('dash'); },
  rain: p => { const o = p.mate; for (let i = 0; i < 4; i++) later(p, i * 0.28, () => drop(p, { x: o.x + (i ? (Math.random() - 0.5) * 2.4 : 0), z: o.z + (i ? (Math.random() - 0.5) * 2.4 : 0) })); },
  ring: p => { for (let i = 0; i < 9; i++) toss(p, p.angle + i / 9 * 6.283, { speed: 6, life: 1.1 }); },
};
const TRICK = {
  dash: p => { p.rush = { t: 0.35, speed: 10 }; p.safe = Math.max(p.safe, 0.35); sfx('dash'); },
  hop: p => { const f = front(p, 3); p.leap = { t: 0, time: 0.5, from: { x: p.x, z: p.z }, to: f, high: 1.8 }; p.safe = Math.max(p.safe, 0.5); sfx('dash'); },
  blink: p => { const o = p.mate, { game: g } = p, puff = () => g.fx.burst(p.x, 0.8, p.z, { n: 26, colors: [0x5a4a8a, 0xffffff], speed: 3 }); puff(); const a = o.angle + Math.PI; p.x = o.x + Math.sin(a) * 1.9; p.z = o.z + Math.cos(a) * 1.9; g.extra.keepIn(p); p.angle = angleTo(p, o); puff(); sfx('magic'); p.swingWait = Math.max(p.swingWait, 0.35); },
  twirl: p => { p.whirl = 0.9; sfx('spin'); },                                // pillows bounce off while you spin
};
function stepRole(p, dt) {
  if (p.leap) { const l = p.leap; l.t += dt; const k = Math.min(1, l.t / l.time); p.x = l.from.x + (l.to.x - l.from.x) * k; p.z = l.from.z + (l.to.z - l.from.z) * k; p.high = Math.sin(k * Math.PI) * l.high; p.game.extra.keepIn(p); if (k === 1) { p.leap = null; p.high = 0; sfx('land'); } }
  if (p.rush) { const r = p.rush; r.t -= dt; p.game.world.move(p, Math.sin(p.angle) * r.speed * dt, Math.cos(p.angle) * r.speed * dt); p.game.fx.burst(p.x, 0.2, p.z, { n: 1, colors: WHITE, speed: 1.5 }); if (r.hit) bonk(p, p, 0.75); if (r.t <= 0) p.rush = null; }
  if ((p.whirl = Math.max(0, (p.whirl || 0) - dt)) > 0) { p.model.rotation.y = p.whirl * 22; if (Math.random() < dt * 30) p.game.fx.burst(p.x, 0.7, p.z, { n: 1, colors: WHITE, speed: 3 }); bonk(p, p, 1.15); } p.big = Math.max(0, (p.big || 0) - dt); if (p.pillow) p.pillow.scale.setScalar(p.big > 0 ? 2.4 : p.boss ? 1.5 : 1);
}
function hurt(p, _, x, z, how) {
  const { game: g } = p; if (p.safe > 0 || !on(p)) return false; if (p.whirl > 0) { g.fx.text(p.x, 2, p.z, 'Boing!', 'ice'); p.safe = 0.2; return false; }
  p.s.health--; p.safe = 1.1; p.paint.flash(); sfx('splat'); g.fx.text(p.x, 2, p.z, pick(['BONK!', 'POOF!', 'Flump!', 'Feathers!', 'Oof! Soft!']), 'ice'); g.fx.burst(p.x, 1.1, p.z, { n: 34, colors: WHITE, speed: 3.5, up: 3, grav: 1.6, life: 1.7, size: 0.1 }); const a = Math.atan2(p.x - x, p.z - z), k = p.boss ? 5 : 9; p.pushX = Math.sin(a) * k; p.pushZ = Math.cos(a) * k; if (how?.dizzy) { p.dizzy = 1.6; g.fx.text(p.x, 2.5, p.z, 'So sleepy...', 'ice'); }
  g.extra.cheer(); if (p.s.health <= 0) g.extra.won(p.mate); return true;
}
const swing = (p, reach, r) => { p.swing = 0.2; p.flip = !p.flip; sfx('swing'); const at = front(p, reach); p.game.fx.slash(p.x, p.z, p.angle, p.flip); bonk(p, at, r * (p.big > 0 ? 1.7 : 1)); };
const ELF = {
  slot: { icon: '🪶', name: 'Pillow throw' }, step: stepRole, hurt,
  attack(p) { if (!on(p)) return; p.swingWait = 0.5; aim(p); swing(p, 0.85, 0.6); },
  item(p) { if (!on(p) || !wait(p, 3)) return; aim(p); toss(p, p.angle, { speed: 9 }); },
  use(p) { if (!on(p) || p.dashWait > 0) return; p.dashWait = 1.3; TRICK.dash(p); },
  big(p) { if (!on(p)) return; const { game: g } = p; sfx('spin'); g.fx.text(p.x, 2.4, p.z, 'Feather storm!', 'xp'); g.fx.ring(p.x, p.z, 2.7, 0xffffff, 0.5); for (let i = 0; i < 5; i++) later(p, i * 0.1, () => g.fx.burst(p.x, 0.8, p.z, { n: 20, colors: WHITE, speed: 7, up: 2, grav: 1, life: 1.2, size: 0.1 })); bonk(p, p, 2.5); },
};
// A boss swings slowly, and the floor shows where. That gives a little elf time to jump away.
const bossRole = id => { const [item, name, use] = KITS[id]; return {
  slot: { icon: ICON[item], name }, step: stepRole, hurt,
  attack(p) { if (!on(p)) return; p.swingWait = 0.95; aim(p); const at = front(p, 1.25); p.game.fx.warn({ ...at, r: 1.05 * (p.big > 0 ? 1.5 : 1) }, 0.3, 0xff9ab8); later(p, 0.3, () => { p.swing = 0.2; sfx('swing'); p.game.fx.slash(p.x, p.z, p.angle, true); bonk(p, at, 1.05 * (p.big > 0 ? 1.5 : 1)); }); },
  item(p) { if (on(p) && wait(p, 5)) SPECIAL[item](p); },
  use(p) { if (!on(p) || p.dashWait > 0) return; p.dashWait = 3.2; TRICK[use](p); },
  big(p) { if (!on(p)) return; sfx('roar'); p.game.fx.text(p.x, 2.8, p.z, 'Pillow rain!', 'xp'); for (let i = 0; i < 9; i++) later(p, 0.2 + i * 0.13, () => { const R = p.game.extra.ring, o = p.mate; drop(p, i % 3 === 2 ? { x: o.x, z: o.z } : { x: R.x + (Math.random() - 0.5) * ROPES.x * 2, z: R.z + (Math.random() - 0.5) * ROPES.z * 2 }, 1); }); },
}; };

export class Brothers extends Extra {
  above = true;
  start() {
    const { game: g } = this; this.was = g.count; g.count = 2; g.setAlone(this.was === 1 ? 0 : null); const old = g.extraStats, map = plainRoom(15, 11, { layout: 'open', amount: 0 }, 4); for (const row of map) for (let c = 0; c < row.length; c++) row[c] = '.'; map[5][7] = '@';
    this.floor({ name: "Brothers' ring", theme: 'fortress', rooms: { boss: { at: [0, 0], look: 'barracks', map: written(map) } } }, [0, 1].map(i => ({ ...newStats(), outfit: old[i]?.outfit || 'plain', jingle: true, health: FEATHERS.elf, maxHealth: FEATHERS.elf })), { song: 'title' }); this.settle();
    const R = this.ring = g.world.rooms.boss; drawRing(g, R); this.place(); this.fans = ['elfSword', 'snowThrow', 'santaSwing', 'elfBow', 'robotElf', 'treeStar'].map((t, i) => { const m = person(t), x = R.x + (i - 2.5) * 2.2, z = R.z0 - 0.1; m.root.scale.setScalar(0.62); m.root.position.set(x, 0, z); g.scene.add(m.root); g.extras.push(m.root); return m; });
    const k = old.findIndex(s => s.pet); if (k >= 0) { this.cat = petDesign(CATS[k]); this.cat.root.position.set(R.x - ROPES.x - 0.95, 0.75, R.z); this.cat.root.rotation.y = 1.2; const stool = new T.Group(); add(stool, 'cyl', [0.42, 0.36, 0.75, 14], 0xb81f3a, [0, 0.37, 0]); stool.position.set(R.x - ROPES.x - 0.95, 0, R.z); for (const o of [stool, this.cat.root]) { g.scene.add(o); g.extras.push(o); } }
    this.who();
  }
  place() { const { game: g, ring: R } = this; g.players.forEach((p, i) => { p.x = R.x + (i ? 3.6 : -3.6); p.z = R.z; p.vx = p.vz = 0; p.angle = i ? -Math.PI / 2 : Math.PI / 2; g.looks[i].set(p.x, 0, p.z); }); }
  menu(p, title, sub, cards, onPick) { const { game: g } = this; g.hud.choose(p.i, { title, sub, cards, onPick: c => { g.input.of(p.i).pressed.clear(); onPick(c); } }); }
  // First: who is the boss? Then that player picks one. (Alone, you pick for both of you.)
  who() {
    const { game: g } = this, [a, b] = g.players, solo = this.was === 1; this.menu(a, 'Who is the boss?', solo ? 'The computer plays the other one' : 'The other one is a quick little elf', [{ i: 0, icon: '👹', name: solo ? 'Me!' : a.name, text: 'Big and slow' }, { i: 1, icon: '🧝', name: solo ? 'Not me' : b.name, text: solo ? 'I am the elf' : 'Big and slow' }, { i: -1, icon: '🎲', name: 'Surprise!', text: 'Anybody at all' }], c => {
      const boss = g.players[c.i < 0 ? (Math.random() < 0.5 ? 0 : 1) : c.i], L = beatenBosses(); if (c.i < 0) { this.begin(boss, pick(L).id); return; }
      this.menu(solo ? a : boss, solo && boss !== a ? 'Who will you fight?' : 'Which boss are you?', `You have beaten ${L.length} of ${canBe.length}`, L.map(o => ({ id: o.id, icon: FACE[o.id], name: o.name, text: `${ICON[KITS[o.id][0]]} ${KITS[o.id][1]}` })), q => this.begin(boss, q.id));
    });
  }
  begin(boss, id) {
    const { game: g } = this, elf = boss.mate, key = (p, a) => g.input.name(p.i, a); this.boss = boss; this.elf = elf; this.type = id; elf.role = ELF; boss.boss = true; boss.role = bossRole(id); boss.s.body = id; boss.s.name = BOSSES[id].name; boss.s.maxHealth = boss.s.health = FEATHERS.boss; boss.radius = 0.55; boss.dress(); g.hud.names(); sfx('roar'); g.fx.explosion(boss.x, boss.z, 1.4, PARTY);
    for (const p of g.players) { p.p.sword.children.forEach(o => { o.visible = false; }); const o = p.pillow = thing('pillow'); if (p.boss && !p.p.armless) { o.position.set(0, -0.45, 0.35); p.p.armR.add(o); } else if (p.boss) { o.position.set(0.6, 0.8, 0.4); p.model.add(o); } else { o.position.set(0, 0, 0.35); o.rotation.y = Math.PI / 2; p.p.sword.add(o); } }
    if (this.was === 1) g.players[1].brain = new Sparring(g.players[1]); const [, name, , trick] = KITS[id], say = (p, t) => g.hud.toast(p.i, t, 7); say(elf, `${key(elf, 'attack')} bonks, ${key(elf, 'item')} throws, ${key(elf, 'use')} dodges, ${key(elf, 'jingle')} is a FEATHER STORM!`); say(boss, `${key(boss, 'attack')} bonks, ${key(boss, 'item')}: ${name}, ${key(boss, 'use')}: ${trick}, ${key(boss, 'jingle')} is PILLOW RAIN!`);
    music(''); const only = fn => () => { if (g.extra === this) fn(); }; ['3', '2', '1'].forEach((n, i) => g.after(1 + i * 0.6, only(() => { sfx('drum1'); g.hud.banner(n, '', 0.5); }))); g.after(2.8, only(() => { this.place(); sfx('bells'); g.hud.banner('Ding ding!', 'Pillow fight!', 1); music('boss'); this.on = true; this.gold = 7; }));
  }
  keepIn(p) { const R = this.ring; p.x = Math.max(R.x - ROPES.x, Math.min(R.x + ROPES.x, p.x)); p.z = Math.max(R.z - ROPES.z, Math.min(R.z + ROPES.z, p.z)); }
  cheer() { this.joy = 1.2; }
  tick(dt) {
    const { game: g } = this; this.t = (this.t || 0) + dt; this.joy = Math.max(0, (this.joy || 0) - dt); for (const p of g.players) { this.keepIn(p); if (p.boss) p.root.position.y = p.high || 0; } this.fans.forEach((m, i) => { m.root.position.y = Math.abs(Math.sin(this.t * (this.joy ? 9 : 3) + i)) * (this.joy ? 0.4 : 0.06); }); if (this.cat) { wag(this.cat.p, this.t, 0); this.cat.root.position.y = 0.75 + (this.joy > 0.9 ? 0.2 : 0); }
    if (!this.on) return; this.gold -= dt; if (this.gold <= 0 && !this.prize) { const R = this.ring, o = thing('pillow'); o.traverse(m => { if (m.material) { m.material = m.material.clone(); m.material.color?.set(GOLD); } }); o.scale.setScalar(1.6); o.position.set(R.x + (Math.random() - 0.5) * 6, 0.6, R.z + (Math.random() - 0.5) * 4); g.scene.add(o); g.extras.push(o); this.prize = o; sfx('magic'); g.hud.toastAll('✨ A golden pillow! Get it first!', 2.5); }
    if (this.prize) { const o = this.prize; o.rotation.y += dt * 3; o.position.y = 0.7 + Math.sin(this.t * 4) * 0.12; const p = g.players.find(q => Math.hypot(q.x - o.position.x, q.z - o.position.z) < 0.9); if (p) { g.scene.remove(o); this.prize = null; this.gold = 13; p.big = 6; sfx('outfit'); g.fx.text(p.x, 2.4, p.z, 'GIANT PILLOW!', 'xp'); } }
  }
  won(p) {
    const { game: g } = this; if (!this.on) return; this.on = false; this.winner = p.i; this.forFilm = { boss: this.type, bossAt: this.boss.i, bossWon: p === this.boss }; p.cheer = 3; this.joy = 3; music(''); const n = progress.found.pillow ??= [0, 0]; n[p === this.boss ? 1 : 0]++; keepProgress(g);
    g.after(1.3, () => { if (g.extra === this) this.finish(`${p.name} <span>wins!</span>`, pick(['There are feathers in the lamp, in the cat, and in the soup.', 'Shake hands! Then swap: now the other one is the boss.', 'Whoever loses has to pick up the feathers. (That is the rule.)']), `🧝 Elves ${n[0]}   ·   👹 Bosses ${n[1]}`); });
  }
  goal() { if (!this.boss) return '👹 Who is the boss?'; return [this.elf, this.boss].map(p => `${p.name} ${'🪶'.repeat(Math.max(0, p.s.health))}`).join('   ·   '); }
  leave() { this.game.count = this.was; this.game.setAlone(null); }
}
// It comes close, bonks, and backs off again. It is not too clever, and slower when the game is easy.
class Sparring {
  constructor(p) { this.p = p; this.wait = 1.5; this.turn = 0; this.side = 1; this.want = [0, 0]; this.wins = 0; this.back = 0; }
  step(dt) {
    const { p } = this, { game: g } = p, o = p.mate, slow = { easy: 1.7, normal: 1.2, hard: 0.85, extreme: 0.6 }[g.modeName]; if (!on(p)) { this.want = [0, 0]; return; } this.wait -= dt; this.back -= dt; if ((this.turn -= dt) <= 0) { this.turn = 0.7 + Math.random(); this.side = Math.random() < 0.5 ? -1 : 1; }
    const gold = g.extra.prize?.position, to = gold && dist(gold, p) < 4 ? angleTo(p, gold) : angleTo(p, o), d = dist(p, o), near = p.boss ? 1.9 : 1.3, a = this.back > 0 ? to + Math.PI + this.side * 0.7 : d < near ? to + this.side * 1.5 : to + this.side * 0.25, v = p.boss ? 0.55 : 0.72; this.want = [Math.sin(a) * v, Math.cos(a) * v];
    if (this.wait > 0) return; if (d < near + 0.3) { p.angle = angleTo(p, o); p.role.attack(p); this.wait = (0.7 + Math.random() * 0.7) * slow; this.back = 0.5 + Math.random() * 0.8; } else if (d < 6 && p.itemWait <= 0 && Math.random() < 0.5) { p.angle = angleTo(p, o); p.role.item(p); this.wait = 0.9 * slow; } else if (p.dashWait <= 0 && Math.random() < 0.3) { p.angle = turnTo(p.angle, to, 9); p.role.use(p); this.wait = 0.6 * slow; } else if (p.jingleWait <= 0 && Math.random() < 0.15) { p.jingle(); this.wait = slow; } else this.wait = 0.35 * slow;
  }
}
