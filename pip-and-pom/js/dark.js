// ---------------------------------------------------------------------------
// dark.js: the dark door on floor 4, the lanterns, and the things that come out of the ground
// (tendrils in the Tanglewood) or fall from the sky (icicles, on Extreme).
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { TENDRILS, STORM, BLOCKS, HEROES } from './config.js';
import { MAIN } from './floors.js';
import { part } from './later.js';
import { thing } from './models.js';
import { creepingRoots } from './creatures.js';
import { melt } from './build.js';
import { sfx } from './audio.js';

// The clues: two little roots poke out of the snow by the wall. Every few seconds a purple crack flickers
// there, the fairy lights above it turn purple, and it whispers when an elf comes close. When the room is
// safe, dark roots creep out across the snow. No arrow points at it. Look closer and it opens.
export function addDoor(game, m) {
  const put = (name, z, y = 0) => { const o = thing(name); o.position.set(m.x, y, z); game.scene.add(o); game.extras.push(o); return o; };
  const sprout = put('sprout', m.z - 0.3), crack = put('crack', m.z - 0.38, 0.1), door = { x: m.x, z: m.z, room: m.room, open: false, secret: true, range: 1.45, t: 0 }; let ring = null, swirl = null;
  // These sit over the real fairy lights, and only show while they flicker.
  const bulbs = []; for (let x = m.x - 2; x <= m.x + 2; x++) for (const k of [-0.25, 0.25]) { const b = new T.Mesh(new T.SphereGeometry(0.115, 10, 8), new T.MeshBasicMaterial({ color: 0xb04dff })); b.position.set(x + k, 0.62 - Math.abs(k) * (x % 2 ? 0.3 : 0), m.z - 0.46); b.visible = false; game.scene.add(b); game.extras.push(b); bulbs.push(b); }
  const trail = creepingRoots(6).map(({ x, z, g }) => { const o = melt(g); o.position.set(m.x + x, 0, m.z - 0.2 + z); o.visible = false; game.scene.add(o); game.extras.push(o); return o; }); let grown = 0;
  door.tick = dt => {
    door.t += dt; const beat = door.t % 4.6, near = Math.min(...game.players.map(p => Math.hypot(p.x - m.x, p.z - m.z)));
    crack.visible = !door.open && (beat < 0.12 || (beat > 0.25 && beat < 0.7) || (beat > 0.8 && beat < 0.9)); sprout.rotation.z = Math.sin(door.t * 2) * 0.12;
    bulbs.forEach((b, i) => { b.visible = !door.open && beat < 1.5; if (b.visible) b.material.color.set(Math.sin(door.t * 31 + i * 2.6) > -0.2 ? 0xb04dff : 0x2a1440); });
    if (m.room.cleared && grown < 6) { if (!grown && near < 14) sfx('root'); grown = Math.min(6, grown + dt * 1.3); trail.forEach((o, i) => { const k = Math.max(0, Math.min(1, grown - i)); o.visible = k > 0; o.scale.setScalar(Math.max(0.01, k)); }); }
    if (!door.open && beat < dt && near < 5) sfx('whisper');
    if (door.open) { door.grow = Math.min(1, door.grow + dt * 1.4); ring.scale.setScalar(Math.max(0.01, door.grow)); swirl.children.forEach((s, i) => { s.rotation.z += dt * (1.2 + i * 0.7) * (i % 2 ? -1 : 1); }); if (Math.random() < dt * 9) game.fx.burst(m.x, 1.2, m.z + 0.1, { n: 1, colors: [0xb48cff, 0x5cffd8], speed: 1.6, up: 2, grav: 0.5, spread: 0.7, life: 1.2 }); }
  };
  door.label = () => !m.room.cleared ? '' : door.open ? (door.grow === 1 ? 'Go in...' : '') : 'What is that?';
  door.use = () => {
    if (door.open) { game.found = true; sfx('portal'); game.startFloor(MAIN); return; }
    door.open = true; door.grow = 0; door.range = 1.9; game.found = true; game.save(); sfx('portal'); sfx('wind'); game.fx.bump(0.3, m); game.fx.explosion(m.x, m.z, 1.6, [0xb48cff, 0x5cffd8, 0x5a3fa8]);
    ring = new T.Group(); ring.add(thing('portal')); swirl = makeSwirl(); swirl.position.set(0, 1.15, -0.03); ring.add(swirl); ring.position.set(m.x, 0, m.z - 0.2); ring.rotation.x = -0.15; game.scene.add(ring); game.extras.push(ring); game.hud.banner('A dark door!', 'Something is whispering on the other side...', 4);
  };
  return game.addThing(door);
}
// The way into the glitch world: a tile on floor 2 that is not quite right. It jumps about and buzzes, and for a moment
// you can see through it. When the room is safe, elves who walk over it hear that it is hollow.
export function addTile(game, m) {
  const C = [0x39f3ff, 0xff3fd0, 0xffffff], quad = (w, h, color, y, opacity = 1) => { const q = new T.Mesh(new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); q.position.set(m.x, y, m.z); game.scene.add(q); game.extras.push(q); return q; };
  const hole = quad(1, 1, 0x0a0620, 0.02), bits = Array.from({ length: 9 }, (_, i) => quad(1, 1, C[i % 3], 0.03 + i * 0.003, 0.85)), tile = { x: m.x, z: m.z, room: m.room, open: false, secret: true, tile: true, range: 1.3, t: 0, grow: 0 }; hole.visible = false;
  tile.tick = dt => {
    tile.t += dt; const beat = tile.t % 3.8, on = tile.open || beat < 0.5 || (beat > 0.7 && beat < 0.85), near = Math.min(...game.players.map(p => Math.hypot(p.x - m.x, p.z - m.z))); if (!tile.open && beat < dt && near < 5) sfx('bzzt'); if (tile.open) tile.grow = Math.min(1, tile.grow + dt * 1.6); const big = tile.open ? 1 + tile.grow * 1.1 : 1;
    hole.visible = tile.open || (beat > 0.12 && beat < 0.24); hole.scale.set(big, 1, big); if ((tile.next = (tile.next || 0) - dt) < 0) { tile.next = 0.09; for (const b of bits) { b.visible = on && Math.random() < 0.75; b.scale.set(0.12 + Math.random() * 0.5, 1, 0.06 + Math.random() * 0.16); const edge = tile.open ? 0.5 : 0.35, a = Math.random() * 6.283, far = tile.open ? big * edge * (0.85 + Math.random() * 0.3) : Math.random() * edge; b.position.x = m.x + Math.sin(a) * far; b.position.z = m.z + Math.cos(a) * far; } }
    if (tile.open && Math.random() < dt * 12) game.fx.burst(m.x, 0.2, m.z, { n: 1, colors: C, speed: 1, up: 5, grav: 1, life: 1 });
  };
  tile.label = () => !m.room.cleared ? '' : tile.open ? (tile.grow === 1 ? 'Jump in!' : '') : 'Is this broken?';
  tile.use = () => { if (tile.open) { game.enterArea('glitch'); return; } tile.open = true; game.glitchFound = true; game.save(); sfx('bzzt'); sfx('portal'); game.fx.bump(0.3, m); game.fx.explosion(m.x, m.z, 1.6, C); game.hud.banner('The floor is broken!', 'Something down there says "BEEP".', 4); };
  return game.addThing(tile);
}
// The way into the Spanish world: a flag on the wall of floor 3. It waves, although there is no wind, and it says hello.
export function addFlag(game, m) {
  const put = o => { game.scene.add(o); game.extras.push(o); return o; }, bar = (w, h, d, color, x, y, z) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshLambertMaterial({ color })); q.position.set(m.x + x, y, m.z + z); return put(q); }; bar(0.09, 2.5, 0.09, 0xffc93c, -0.72, 1.25, -0.36); bar(0.17, 0.17, 0.17, 0xffe27a, -0.72, 2.55, -0.36);
  const strips = Array.from({ length: 12 }, (_, i) => [[0xc8102e, 0.24, 1.98], [0xffc72c, 0.48, 1.62], [0xc8102e, 0.24, 1.26]].map(([c, h, y]) => { const q = bar(0.125, h, 0.05, c, -0.62 + i * 0.12, y, -0.36); q.userData.y = y; return q; })), flag = { x: m.x, z: m.z, room: m.room, open: false, secret: true, flag: true, range: 1.5, t: 0 };
  flag.tick = dt => {
    flag.t += dt; const near = Math.min(...game.players.map(p => Math.hypot(p.x - m.x, p.z - m.z))), wild = flag.open ? 2.2 : near < 4 ? 1.4 : 1; strips.forEach((L, i) => L.forEach(q => { q.position.z = m.z - 0.34 + Math.sin(flag.t * 3.2 * wild - i * 0.55) * 0.012 * i; q.position.y = q.userData.y + Math.sin(flag.t * 3.2 * wild - i * 0.55) * 0.006 * i; }));
    if (!flag.open && m.room.cleared && near < 4 && !flag.hi) { flag.hi = true; sfx('drum1'); game.after(0.3, () => sfx('drum2')); game.fx.text(m.x, 2.9, m.z, '¡Hola!', 'xp'); } if (flag.open && Math.random() < dt * 9) game.fx.burst(m.x, 1.4, m.z + 0.1, { n: 1, colors: [0xc8102e, 0xffc72c, 0xffffff], speed: 1.6, up: 3, grav: 1, life: 1.2 });
  };
  flag.label = () => (!m.room.cleared ? '' : flag.open ? 'Go behind the flag!' : 'A flag? Say "¡Hola!"');
  flag.use = () => {
    if (!game.won) { sfx('no'); game.hud.toastAll('"¡Hasta luego!" says the flag. That means: see you later! (Save Christmas first.)', 5); return; } if (flag.open) { game.enterArea('spain'); return; }
    flag.open = true; flag.range = 1.8; game.spainFound = true; game.save(); sfx('solve'); sfx('drum1'); game.fx.bump(0.2, m); game.fx.explosion(m.x, m.z, 1.6, [0xc8102e, 0xffc72c, 0xffffff]); game.hud.banner('¡Hola, elfos!', 'There is a door behind the flag, and you can hear guitars...', 4);
  };
  return game.addThing(flag);
}
function makeSwirl() {
  const g = new T.Group(), flat = (geo, color, z, opacity) => { const q = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, side: T.DoubleSide })); q.position.z = z; return q; };
  g.add(flat(new T.CircleGeometry(0.86, 32), 0x120c2c, 0, 1)); for (let k = 0; k < 3; k++) { const layer = new T.Group(); for (let i = 0; i < 3; i++) { const arc = flat(new T.RingGeometry(0.24 + k * 0.19, 0.33 + k * 0.19, 24, 1, i * 2.09, 1.4), [0x5a3fa8, 0xb48cff, 0x5cffd8][k], 0.02 + k * 0.01, 0.75); layer.add(arc); } g.add(layer); } g.scale.y = 1.25; return g;
}

// One warm light for each elf.
export function addLanterns(game) { return game.players.map(p => { const l = new T.PointLight(new T.Color(0xffc987).lerp(new T.Color(HEROES[p.i].color), 0.12), 15, 9, 1.5); l.position.set(p.x, 1.9, p.z + 0.5); game.scene.add(l); game.extras.push(l); return l; }); }

// Every few seconds something is about to come up (or down) next to each elf who is in a fight.
export class Hazards {
  constructor(game) { this.game = game; if (game.floor.mine) { this.kind = game.floor.danger === 'none' ? '' : game.floor.danger; this.every = this.wait = 4.5; return; } if (game.floor.glitch) { this.kind = game.floor.danger || ''; this.every = this.wait = 4.2 / game.mode.boss; return; } this.kind = game.floor.dark ? 'tendril' : game.mode.storm ? 'icicle' : ''; this.every = game.floor.dark ? TENDRILS.every / game.mode.boss : game.mode.storm; this.wait = this.every; }
  update(dt) {
    const { game } = this; if (!this.kind) return; const list = game.players.filter(p => !p.down && p.room.awake && !p.room.cleared && !p.room.boss); if (!list.length) return;
    if ((this.wait -= dt) > 0) return; this.wait = this.every * (0.8 + Math.random() * 0.5); for (const p of list) this.strike(p);
  }
  strike(p) {
    const { game, kind } = this, cfg = kind === 'tendril' ? TENDRILS : kind === 'blocks' ? BLOCKS : STORM, a = Math.random() * 6.283, s = { x: p.x + Math.sin(a) * 0.5, z: p.z + Math.cos(a) * 0.5, r: cfg.r }; if (game.world.blocked(s.x, s.z, 0.3)) return;
    game.fx.warn(s, cfg.warn, kind === 'tendril' ? 0x9a4dff : 0xff2b2b); game.dangers.push({ s, end: game.clock + cfg.warn }); if (kind === 'blocks') { part('glitch').fallBlock(game, s, cfg.warn, () => { game.strike(s, Math.round(cfg.damage * game.mode.damage), s); return true; }); return; } if (kind === 'icicle') { const o = thing('icicle'); game.fx.play(o, cfg.warn, k => o.position.set(s.x, 9 - 8.4 * k * k, s.z)); }
    game.after(cfg.warn, () => { if (game.state !== 'playing') return; game.strike(s, Math.round(cfg.damage * game.mode.damage), s); if (kind === 'tendril') { popUp(game, s, 1.1); sfx('root'); } else { sfx('ice'); game.fx.burst(s.x, 0.3, s.z, { n: 22, colors: [0xffffff, 0x9fe0ff], speed: 5 }); } });
  }
}
// A tendril shoots out of the ground, waves, and goes back down.
export function popUp(game, s, size = 1) { const o = thing('tendril'); o.position.set(s.x, 0, s.z); o.rotation.y = Math.random() * 6.283; game.fx.burst(s.x, 0.1, s.z, { n: 14, colors: [0x3b2a4a, 0x5a3f6b, 0x5cffd8], speed: 3, up: 4 }); game.fx.play(o, 0.9, k => { const up = Math.min(1, k * 7) * Math.min(1, (1 - k) * 4); o.scale.set(size, Math.max(0.01, size * up), size); o.rotation.z = Math.sin(k * 14) * 0.16; }); }
