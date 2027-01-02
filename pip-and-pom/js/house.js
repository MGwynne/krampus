// ---------------------------------------------------------------------------
// house.js: a cosy house, with every costume you have found on show. Try them on, stroke your pet, look at your prizes.
// What you put on here, you keep on in the story.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add, pivot } from '../../game/js/models.js';
import { Extra, plainRoom, written, progress, GAMES } from './extras.js';
import { COSTUMES, HEROES, MODES, OUTFITS } from './config.js';
import { heroModel, thing } from './models.js';
import { melt } from './build.js';
import { percent } from './safe.js';
import { gallery } from './drawn.js';
import { adventTree, newest } from './advent.js';
import { sfx, music } from './audio.js';

const SONGS = ['title', 'dungeon', 'boss', 'victory', 'dark', 'glitch', 'ghost', 'spain', 'dinner', 'dungeons', 'numbers', 'casino'], PRIZE = { duel: 'snowball', brothers: 'pillow', eve: 'nightcap', sleigh: 'bell', tower: 'arch', mask: 'mask', baddie: 'giant', sack: 'present', castle: 'bigball', hack: 'computer', casino: 'chipstack', rocket: 'rocket', war: 'battlecup' };
export class House extends Extra {
  wardrobe = true;
  start() {
    const { game: g } = this, rows = Math.ceil((COSTUMES.length + 1) / 10), deep = 10 + rows * 3, map = plainRoom(21, deep, { layout: 'open', amount: 0 }, 4); for (const row of map) for (let c = 0; c < row.length; c++) if (row[c] !== '.') row[c] = '.'; map[0][0] = map[0][20] = map[deep - 1][0] = map[deep - 1][20] = 'O'; map[deep - 8][10] = '@'; for (const [x, z] of [[6, deep - 8], [14, deep - 8], [10, deep - 4]]) map[z][x] = ',';
    this.floor({ name: 'Your house', theme: 'workshop', size: [21, deep], rooms: { boss: { at: [0, 0], map: written(map) } } }, this.mine(), { song: 'title' }); this.settle(); const R = this.room = g.world.rooms.boss; this.costumes(R); this.trophies(R, R.z1 - 8); gallery(this, [-2, 2, -4, 4, -6, 6].map(x => [R.x + x, R.z1 - 4.6])); this.jukebox(R.x - 3, R.z1 - 0.6); this.bed(R.x + 3.4, R.z1 - 1.2); this.mat(R.x, R.z1); this.tree(R.x + 6.4, R.z1 - 1);
    g.hud.banner('Your house', 'Welcome home!'); if (!progress.done.house) { progress.done.house = true; this.best(1); } g.after(2.6, () => g.hud.toastAll('Walk up to a costume to try it on. It stays on in the story!', 5));
  }
  // Each of these puts one part of the house in its place. Santa's castle (santahome.js) has them too, in more rooms.
  costumes(R, across = 10, L = ['plain', ...COSTUMES], top = 1) {
    L.forEach((id, i) => this.costume(id, R.x0 + (across < 10 ? 0.6 : 1) + (i % across) * 2, R.z0 + top + Math.floor(i / across) * 3, i));
  }
  costume(id, x, z, i = 0) {
    const { game: g } = this, own = id => g.stats.some(s => s.outfits.includes(id)), o = OUTFITS[id], has = own(id), m = has ? heroModel(0, HEROES[0].color, id).root : thing('box' + (i % 3 + 1)); this.stand(x, z, m, has ? 0.8 : 0.7, has ? 0xe2273b : 0x8f8a9a); g.addThing({ x, z: z + 0.6, range: 1.15, label: p => (!has ? (o.bonus ? '🌟 For whoever finishes on Extreme too!' : '??? Not found yet') : !p.s.outfits.includes(id) ? `${o.name}: not yours yet` : p.outfit === id ? `${o.icon} You are wearing this` : `Try on ${o.name}`), use: p => { if (!p.s.outfits.includes(id)) { sfx('no'); return; } if (p.outfit !== id) { p.wear(id); g.patchSave((s, k) => { if (k === p.i && s.outfits.includes(id)) s.outfit = id; }); g.hud.toast(p.i, `${o.icon} ${o.name}: ${o.text}`, 4); } } });
  }
  prizes() {
    const { game: g } = this; return [[g.won, 'bigstar', 'You saved Christmas!'], [g.darkWon, 'hat', 'You beat Krampus!'], [g.glitchWon, 'snowball', 'You beat GAME OVER!'], ...Object.keys(MODES).map(m => [g.beaten.includes(m), 'star', `Finished on ${MODES[m].name}`]), ...Object.keys(PRIZE).filter(id => GAMES[id]).map(id => [progress.done[id] || progress.best[id], PRIZE[id], `${GAMES[id].name}${id === 'tower' ? `: floor ${progress.best.tower}` : id === 'sleigh' ? `: ${progress.best.sleigh} points` : id === 'castle' ? `: level ${progress.best.castle}` : id === 'war' ? `: battle ${progress.best.war}` : ''}`])];
  }
  trophies(R, top) {
    const L = this.prizes(), half = Math.ceil(L.length / 2);
    L.forEach((q, i) => { const left = i < half, k = left ? i : i - half; this.trophy(q, left ? R.x0 + 0.6 + k % 2 * 1.8 : R.x1 - 0.6 - k % 2 * 1.8, top + Math.floor(k / 2) * 1.8); });
  }
  trophy([has, what, name], x, z) {
    const { game: g } = this, o = has ? thing(what) : new T.Group(); this.stand(x, z, o, what === 'arch' ? 0.3 : what === 'giant' ? 0.6 : what === 'hat' ? 0.8 : 1, has ? 0xffc93c : 0x8f8a9a, has ? 0.25 : 0); g.addThing({ x, z: z + 0.4, range: 0.95, label: () => (has ? `🏆 ${name}` : '🏆 Something is missing here'), use: p => { if (has) { p.cheer = 1; sfx('level'); g.fx.burst(x, 1.4, z, { n: 24, colors: [0xffc93c, 0xffffff], up: 5 }); } else sfx('no'); } });
  }
  jukebox(x, z) {
    const { game: g } = this; this.song = 0;
    const box = new T.Group(); add(box, 'box', [1.1, 0.8, 0.7, 0.08], 0x8a5a34, [0, 0.4, 0]); add(box, 'cyl', [0.3, 0.3, 0.06, 20], 0x2a2530, [0, 0.84, 0]); add(box, 'cone', [0.35, 0.6, 14], 0xffc93c, [0.25, 1.25, -0.1], { rot: [1.9, 0, 0.4] }); this.put(box, x, z); g.addThing({ x, z, range: 1.5, label: () => '🎵 Change the music', use: () => { this.song = (this.song + 1) % SONGS.length; g.music = SONGS[this.song]; music(g.music); sfx('menu'); } });
  }
  bed(x, z) {
    const { game: g } = this;
    const bed = new T.Group(); add(bed, 'box', [1.5, 0.45, 2.2, 0.1], 0x8a5a34, [0, 0.25, 0]); add(bed, 'box', [1.4, 0.25, 1.5, 0.1], 0x3d9be8, [0, 0.55, 0.3]); add(bed, 'box', [1, 0.2, 0.5, 0.09], 0xffffff, [0, 0.58, -0.75]); add(bed, 'box', [1.5, 1.1, 0.15, 0.06], 0x8a5a34, [0, 0.6, -1.1]); this.put(bed, x, z, 0.9); g.addThing({ x, z, range: 1.9, label: () => '🛏️ Have a little nap', use: p => { g.fx.text(p.x, 2, p.z, 'Zzz...', 'ice'); sfx('bells'); p.heal(999); g.fx.play(null, 1.4, k => { p.high = Math.sin(k * 3.14) * 0.4; }, () => { p.high = 0; p.cheer = 1; }); } });
  }
  // The tree from the Advent calendar, if you have opened any doors.
  tree(x, z) {
    const { game: g } = this, L = newest(); if (!L.length) return; this.put(adventTree(L), x, z, 0.8); g.addThing({ x, z, range: 1.9, label: () => `🎄 Your Advent tree: ${L.length} of 24`, use: p => { p.cheer = 1; sfx('bells'); g.fx.burst(x, 2, z, { n: 24, colors: [0xffc93c, 0xffffff, 0xe2273b], up: 4 }); } });
  }
  mat(x, z) {
    const { game: g } = this;
    const mat = new T.Mesh(new T.PlaneGeometry(2.4, 1.1), new T.MeshBasicMaterial({ color: 0x4be07a, transparent: true, opacity: 0.8, depthWrite: false })); mat.rotation.x = -Math.PI / 2; mat.position.set(x, 0.03, z); g.scene.add(mat); g.extras.push(mat); g.addThing({ x, z, range: 1.1, label: () => '🚪 Go out', use: () => g.openGames() });
  }
  put(o, x, z, r = 0.6) { const { game: g } = this; melt(o); o.position.set(x, 0, z); g.scene.add(o); g.extras.push(o); g.world.bumpers.push({ x, z, r }); }
  stand(x, z, model, size, color, up = 0) { const s = new T.Group(); add(s, 'cyl', [0.5, 0.58, 0.28, 20], color, [0, 0.14, 0]); add(s, 'cyl', [0.52, 0.52, 0.05, 20], 0xffe27a, [0, 0.29, 0]); this.put(s, x, z, 0.42); model.scale.multiplyScalar(size); model.position.set(0, 0.31 + up, 0); model.rotation.x = -0.22; pivot(s, 0, 0, 0).add(model); }
  goal() { return `🏠 ${percent(this.game.counted)}% of everything found`; }
}
