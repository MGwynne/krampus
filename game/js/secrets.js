// ---------------------------------------------------------------------------
// secrets.js: things to find on Extreme (config.js: secrets).
//   Reindeer: one hides behind the scenery on every floor. Listen for bells when a room is clear.
//   Secret room: one wall in the whole stronghold is cracked. Nobody says which one.
// What you have found is saved in stats: reindeer = [floors], secret = { floor, room, x, found }.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { FLOORS } from './floors.js';
import { trophy } from './progress.js';
import { BUILD, add, pivot, outline, reindeer, sleigh } from './models.js';
import { pick, view } from './actor.js';
import { face } from './eyes.js';
import { sfx } from './audio.js';

export const REINDEER = ['Dasher', 'Dancer', 'Comet', 'Blitzen', 'Rudolph'];
const W17 = '#################';
export const secretRoom = back => ({ secret: true, doors: { s: { to: back } }, map: [W17, '#OoO.O.....O.OoO#', '#o.............o#', '#...............#', '#o.............o#', '#.......C.......#', '#o.............o#', '#...............#', '#...............#', '#Oo.o.......o.oO#', W17] });

// Every plain bit of back wall you could stand in front of. (Not floor 3: Krampus sits there. Not floor 5: too dark to see.)
export function crackPlaces() {
  const out = [];
  for (const floor of [0, 1, 3]) for (const [room, def] of Object.entries(FLOORS[floor].rooms)) if (!def.boss) for (let c = 2; c < 15; c++) {
    const x = c - 8;
    if ([1, 2, 3].every(r => def.map[r][c] === '.') && x % 3 && (!def.doors.n || Math.abs(x) > 3)) out.push({ floor, room, x });
  }
  return out;
}
export const hideSecret = () => ({ ...pick(crackPlaces()), found: false });

export class Secrets {
  constructor(game, room, id) {
    this.game = game; this.room = room; this.time = 0; this.told = false;
    const { stats, floorIndex, floorState, floor } = game;
    if (stats.secret?.floor === floorIndex && stats.secret.room === id) this.addCrack(stats.secret);
    if (stats.reindeer.includes(floorIndex)) return;
    const rooms = Object.keys(floor.rooms).filter(r => r !== floor.start && r !== 'boss');
    const deer = floorState.reindeer ??= { room: pick(rooms) };
    if (deer.room === id) { deer.spot ??= pick(room.hidingSpots(2.2)); this.addReindeer(deer.spot); }
  }

  addReindeer({ x, z }) {
    const { game, room } = this, { stats, floorIndex } = game, name = REINDEER[floorIndex];
    const { root } = reindeer(); root.scale.setScalar(0.62); root.position.set(x + 0.12, 0, z - 0.42); room.group.add(root);       // only the antlers poke out
    this.nose = game.fx.flat(new T.CircleGeometry(0.13, 16), 0xff2b2b, 0, 0.4); this.nose.renderOrder = 3; this.nose.material.depthTest = false; this.nose.position.set(x + 0.3, 0.4, z - 0.2); room.group.add(this.nose);
    game.things.push({ x, z, range: 1.5, get label() { return room.cleared && !stats.reindeer.includes(floorIndex) ? 'Rescue' : ''; }, use: () => {
      stats.reindeer.push(floorIndex); room.group.remove(this.nose); this.nose.geometry.dispose(); this.nose.material.dispose(); this.nose = null; sfx('solve'); game.player.heal(20);
      const n = stats.reindeer.length; game.hud.toast(`You found ${name}! ${n === 5 ? 'All five reindeer are free!' : `${n} of 5 reindeer rescued.`}`, 4); game.save();
      room.group.remove(root); game.fx.play(root, 2.6, k => { const fly = Math.max(0, k - 0.3) / 0.7; root.position.set(x + fly * fly * 12, Math.abs(Math.sin(k * 16)) * 0.35 * (1 - fly) + fly * 3, z + Math.min(1, k * 4) * 0.5); root.rotation.y = 0.9; if (Math.random() < 0.5) game.fx.burst(root.position.x, root.position.y + 0.3, root.position.z, { n: 2, colors: [0xffe27a, 0xffffff], speed: 1, up: 1 }); });
    } });
  }

  addCrack(secret) {
    const { game, room } = this, z = -room.H / 2 + 1, x = secret.x; let hits = 0;
    const face0 = pivot(room.group, x, 0, z + 0.03 + (view.first ? 0.03 : 0)), cracks = [0, 1, 2].map(i => {
      const g = pivot(face0, 0, 0.75, 0), lines = [[[0, 0.42], [0.1, 0.15], [-0.08, -0.08], [0.06, -0.42]], [[0.1, 0.15], [0.32, 0.28], [0.4, 0.1]], [[-0.08, -0.08], [-0.34, 0.02], [-0.4, -0.25]]][i];
      for (let k = 1; k < lines.length; k++) { const [ax, ay] = lines[k - 1], [bx, by] = lines[k], len = Math.hypot(bx - ax, by - ay); add(g, 'box', [0.045, Math.round(len * 100) / 100 + 0.03, 0.02, 0.005], 0x1b1024, [(ax + bx) / 2, (ay + by) / 2, 0], { rot: [0, 0, Math.atan2(ax - bx, by - ay)] }); }
      g.visible = i < 2; return g;
    });
    this.wall = face0;
    const open = () => { cracks.forEach(c => { c.visible = false; }); const g = pivot(face0); add(g, 'box', [0.95, 1.2, 0.05, 0.02], 0x120a10, [0, 0.6, 0]); add(g, 'sph', [0.13, 10], 0xffe27a, [0, 0.55, 0.05], { glow: 1.2 }); for (const [a, b, s] of [[-0.6, 0.1, 0.3], [0.62, 0.08, 0.26], [-0.35, 0.05, 0.18]]) add(g, 'box', [s, s * 0.8, s, 0.04], 0x8b8398, [a, b, 0.2], { rot: [0, a, 0] }); outline(g); };
    if (secret.found) open();
    const smash = n => {
      if (secret.found) return; hits += n; sfx('block'); game.fx.burst(x, 0.7, z + 0.2, { n: 14, colors: [0x8b8398, 0xc9c2d6], speed: 3 }); cracks.forEach((c, i) => { c.visible = i <= hits + 1; });
      if (hits >= 3) { secret.found = true; open(); sfx('boom'); game.fx.bump(0.3); game.fx.explosion(x, z + 0.3, 1.2, [0xc9c2d6, 0x8b8398, 0xffffff]); game.hud.toast('The wall crumbles... the secret room!', 4); game.save(); }
    };
    game.things.push({ x, z: z + 0.2, range: 1.5, get label() { return secret.found && room.cleared ? 'Go in' : ''; }, use: () => game.goThrough({ to: 'secret', dir: 'n' }), onSword: () => smash(1), onBlast: () => smash(3) });
  }

  update(dt) {
    this.time += dt; if (this.wall) this.wall.position.z = -this.room.H / 2 + (view.first ? 1.06 : 1.03);      // the high walls are a tiny bit nearer
    if (!this.nose) return; face(this.nose, this.game.player, view.first);
    this.nose.material.opacity = this.time % 4 < 0.6 ? Math.sin(this.time % 4 / 0.6 * Math.PI) * 0.9 : 0;
    if (this.room.cleared && !this.told) { this.told = true; this.game.after(1.6, () => { if (this.nose) { sfx('ice'); this.game.hud.toast('Shh... can you hear sleigh bells?', 4); } }); }
  }
}
export const progressText = s => `🦌 Reindeer ${s.reindeer.length} of 5 · Secret room: ${s.secret?.found ? 'found!' : 'not found yet'}`;

// The special ending: all five reindeer pull the elf home across the sky.
export function flyHome(game) {
  const g = new T.Group(), team = REINDEER.map((_, i) => { const m = reindeer(i === 4); m.root.position.x = 1.6 + i * 1.25; m.root.rotation.y = Math.PI / 2 - 0.5; g.add(m.root); return m; }), s = sleigh(), elf = BUILD[trophy() ? 'goldElf' : 'elf'](); elf.root.position.set(0.15, 0.4, 0.1); elf.root.rotation.set(-0.3, 0.6, 0); s.add(elf.root); g.add(s); game.scene.remove(game.player.root);
  const lap = () => game.fx.play(g, 8, k => { g.position.set(-15 + k * 26, 1.4 + Math.sin(k * 9) * 0.5, 0.5); team.forEach((m, i) => { const w = Math.sin(k * 90 + i); m.p.legs.forEach((l, j) => { l.rotation.x = (j % 2 ? w : -w) * 0.7; }); }); if (Math.random() < 0.6) game.fx.burst(g.position.x - 1, g.position.y, 0.5, { n: 2, colors: [0xffe27a, 0xffffff, 0xff6b81], speed: 1, up: 1, grav: 2, life: 1.2 }); }, () => game.after(0.1, () => { if (game.state === 'victory') lap(); }));
  lap();
}
