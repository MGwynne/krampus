// ---------------------------------------------------------------------------
// hazards.js: the room itself fights back. Only on Extreme.
//
// Two kinds, and config.js says which floor gets what:
//   patches  always there. Ice is slippery, sticky things slow you down.
//   events   every few seconds while there is something to fight. Like every other
//            attack, they draw a warning first, and the warning is exactly what hurts.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { HAZARDS } from './config.js';
import { add, pivot, outline } from './models.js';
import { train } from './themes.js';
import { ahead, inside, pick, view } from './actor.js';
import { sfx } from './audio.js';

const LOOKS = {                      // how each patch is painted: middle, edge, shine
  ice:   { fill: '#a9e4ff', edge: '#ffffff', slip: true },
  glue:  { fill: '#ffe9a8', edge: '#d9a63c', drops: ['#ffffff', '#fff6d6'] },
  icing: { fill: '#ffc4dc', edge: '#ffffff', drops: ['#e2273b', '#2fae55', '#ffc93c', '#3d7be0'] },
  goo:   { fill: '#6fae3a', edge: '#2f5f1c', drops: ['#a6dd62', '#c8f08a'] },
};
const random = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };      // the same room always gets the same patches

export class Hazards {
  constructor(game, room, theme, seed) {
    this.game = game; this.room = room; this.cfg = HAZARDS[theme]; this.patches = []; this.hot = []; this.textures = [];
    this.wait = 3; this.wind = null;
    const rnd = random(seed * 977 + 13);
    for (const kind of this.cfg.patches) for (let i = 0; i < 60; i++) {
      const p = { x: (rnd() - 0.5) * (room.W - 5), z: (rnd() - 0.5) * (room.H - 5), r: 1.2 + rnd() * 0.6, turn: rnd() * 6, kind };
      if (this.fits(p)) { this.addPatch(p); break; }
    }
  }
  // Not on scenery, not in a doorway, not where you start, and not on top of another patch.
  fits(p) {
    const { room } = this, far = (q, d) => Math.hypot(q.x - p.x, q.z - p.z) > d + p.r, start = room.mark('@');
    return !room.blocked(p.x, p.z, 0.9) && (!start || far(start, 0.8)) && Object.values(room.doors).every(d => far(d, 1.8)) && this.patches.every(q => far(q, q.r + 0.3));
  }
  // The wobbly edge. Used to draw the patch and to ask "am I on it?", so what you see is what you get.
  edge(p, a) { return p.r * (1 + 0.13 * Math.sin(3 * a + p.turn) + 0.07 * Math.sin(5 * a + 2 * p.turn)); }
  ground(x, z) { return this.patches.find(p => Math.hypot(x - p.x, z - p.z) < this.edge(p, Math.atan2(z - p.z, x - p.x)))?.kind; }
  slippery(x, z) { return !!LOOKS[this.ground(x, z)]?.slip; }
  // 1 is normal speed.
  grip(x, z) { const k = this.ground(x, z); return k && !LOOKS[k].slip ? HAZARDS.stickySpeed : 1; }

  addPatch(p) {
    const look = LOOKS[p.kind], c = document.createElement('canvas'), S = c.width = c.height = 256, size = p.r * 2.6, k = S / size, g = c.getContext('2d'), rnd = random(Math.round(p.turn * 1000) + 7);
    const path = grow => { g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, r = this.edge(p, a) * k * grow; g.lineTo(S / 2 + Math.cos(a) * r, S / 2 + Math.sin(a) * r); } };
    path(1); g.globalAlpha = 0.92; g.fillStyle = look.fill; g.fill(); g.save(); g.clip(); path(1); g.lineWidth = 16; g.strokeStyle = look.edge; g.stroke();
    if (look.slip) { g.lineCap = 'round'; g.strokeStyle = '#ffffff'; for (const [x, y, l, w] of [[0.3, 0.52, 0.2, 9], [0.4, 0.55, 0.11, 6], [0.56, 0.68, 0.16, 8], [0.55, 0.38, 0.09, 5]]) { g.lineWidth = w; g.beginPath(); g.moveTo(x * S, y * S); g.lineTo((x + l) * S, (y - l) * S); g.stroke(); } }
    else for (let i = 0; i < 26; i++) { g.save(); g.translate(rnd() * S, rnd() * S); g.rotate(rnd() * 6); g.fillStyle = look.drops[i % look.drops.length]; g.beginPath(); g.roundRect(-9, -3.5, 18, 7, 3.5); g.fill(); g.restore(); }
    g.restore();
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
    const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.015, p.z);
    this.room.group.add(m); this.textures.push(map, m.geometry, m.material); this.patches.push(p);
  }
  // Krampus's last form freezes more of the floor.
  freeze(n) {
    for (let i = 0; i < 80 && n > 0; i++) { const p = { x: (Math.random() - 0.5) * (this.room.W - 6), z: (Math.random() - 0.5) * (this.room.H - 5), r: 1.5, turn: Math.random() * 6, kind: 'ice' }; if (this.fits(p)) { this.addPatch(p); this.game.fx.ring(p.x, p.z, 2, 0xbfeaff, 0.5); n--; } }
  }
  dispose() { this.textures.forEach(t => t.dispose()); }

  // --------------------------------------------------------------- events ---
  get calm() { const b = this.game.boss; return this.room.cleared || (b && b.state !== 'fight'); }
  update(dt) {
    this.hot = this.hot.filter(h => (h.time -= dt) > 0);
    if (this.calm) { this.wind = null; return; }
    if (this.wind) this.blow(dt);
    for (const h of this.hot) if (h.burns) this.hurt(h.shape, h.burns);
    if ((this.wait -= dt) > 0) return;
    this.wait = this.cfg.every * (0.85 + Math.random() * 0.3) * (this.game.boss ? 1.6 : 1);        // bosses are busy enough
    EVENTS[pick(this.cfg.events)](this, this.game);
  }
  hurt(shape, damage) { const p = this.game.player; return !this.calm && inside(shape, p.x, p.z, 0.1) && p.hurt(damage, p.x - p.front.x, p.z - p.front.z); }
  // Warn, then do something.
  soon(shape, seconds, then) { const time = seconds * this.game.diff.warning; this.game.fx.warn(shape, time); this.game.after(time, () => { if (!this.calm) then(shape); }); return time; }
  across() { return { x: -this.room.W / 2 + 1, length: this.room.W - 2, angle: Math.PI / 2 }; }
  blow(dt) {
    const w = this.wind, { game } = this; w.time -= dt;
    if (w.time < w.blows) this.room.move(game.player, w.x * HAZARDS.wind * dt, w.z * HAZARDS.wind * dt);
    if (w.time <= 0) this.wind = null;
  }
}

const EVENTS = {
  // One falls where you are, one where you are going, one anywhere.
  icicles(h, game) {
    const p = game.player, spots = [p, ahead(p, 0.8), { x: (Math.random() - 0.5) * (h.room.W - 4), z: (Math.random() - 0.5) * (h.room.H - 4) }];
    spots.forEach((q, i) => game.after(i * 0.25, () => {
      if (h.calm) return;
      const s = h.room.freeSpot(q.x, q.z, 0.3), ice = new T.Group(); add(ice, 'cone', [0.26, 1.3, 7], 0xbfeaff, [0, 0.65, 0], { rot: [Math.PI, 0, 0], glow: 0.25 }); outline(ice);
      const time = h.soon({ ...s, r: 1.05 }, 1.25, shape => { sfx('ice'); game.fx.ring(s.x, s.z, 1.1, 0xbfeaff); game.fx.burst(s.x, 0.4, s.z, { n: 16, colors: [0xffffff, 0xbfeaff, 0x8fd3ff], speed: 4 }); h.hurt(shape, 10); });
      game.fx.play(ice, time, k => { ice.position.set(s.x, k < 0.75 ? 5.2 + Math.sin(k * 70) * 0.05 : 5.2 * (1 - (k - 0.75) / 0.25), s.z); });
    }));
  },

  // Toot toot! The toy train runs straight across the room, along the clear row nearest to you.
  train(h, game) {
    const { room } = h, p = game.player, rows = room.solid.map((row, r) => [r, row]).filter(([r, row]) => r > 0 && r < room.H - 1 && !row.slice(1, -1).some(Boolean) && !room.bumpers.some(b => Math.abs(b.z - room.tileZ(r)) < 1)).map(([r]) => room.tileZ(r)).sort((a, b) => Math.abs(a - p.z) - Math.abs(b - p.z));
    if (!rows.length) return;
    const z = rows[0], way = Math.random() < 0.5 ? -1 : 1; sfx('intro');
    h.soon({ ...h.across(), z, width: 1.3 }, 1.4, shape => {
      const g = new T.Group(); train(pivot(g), [0xe2273b, 0x2fae55, 0x3d7be0]); outline(g); g.rotation.y = way > 0 ? Math.PI : 0;     // the engine points left
      const from = -way * (room.W / 2 + 2), to = -from; sfx('roar'); h.hot.push({ shape, time: 0.75 });
      game.fx.play(g, 0.75, k => { const x = from + (to - from) * k; g.position.set(x, 0, z); game.fx.bump(0.04); if (Math.abs(x - p.x) < 2.6 && Math.abs(z - p.z) < 0.75) h.hurt(shape, 14); });
    });
  },

  // Somebody poured brandy on the pudding. The puddle keeps burning for a while.
  flames(h, game) {
    const p = game.player;
    [ahead(p, 0.5), { x: p.x + (Math.random() - 0.5) * 6, z: p.z + (Math.random() - 0.5) * 6 }].forEach(q => {
      const s = h.room.freeSpot(q.x, q.z, 0.3);
      h.soon({ ...s, r: 1.15 }, 1.2, shape => {
        const g = new T.Group(); g.add(game.fx.flat(new T.CircleGeometry(shape.r, 32), 0xff7a1a, 0.75, 0.03)); const fires = [];
        for (let i = 0; i < 9; i++) { const a = i * 2.4, d = Math.sqrt(i / 9) * 0.95; fires.push(add(g, 'cone', [0.17, 0.62, 7], i % 2 ? 0x4da6ff : 0xffb03c, [Math.sin(a) * d, 0.3, Math.cos(a) * d], { glow: 1 })); }
        g.position.set(s.x, 0, s.z); sfx('boom'); h.hot.push({ shape, time: 3, burns: 7 });
        game.fx.play(g, 3, k => { fires.forEach((f, i) => { f.scale.setScalar((0.8 + 0.3 * Math.sin(k * 60 + i * 2)) * Math.min(1, (1 - k) * 6)); }); g.children[0].material.opacity = 0.75 * Math.min(1, (1 - k) * 6); });
      });
    });
  },

  // The blizzard does not hurt. It pushes you into things that do.
  blizzard(h, game) {
    const [x, z, arrow] = pick([[1, 0, '➡'], [-1, 0, '⬅'], [0, 1, '⬇'], [0, -1, '⬆']]), blows = 3, time = blows + game.diff.warning, { W, H } = h.room;
    h.wind = { x, z, time, blows }; const turn = view.first ? Math.round((game.player.angle - Math.atan2(x, z)) / (Math.PI / 2)) & 3 : 0; game.hud.toast(`Blizzard! ${view.first ? '⬆➡⬇⬅'[turn] : arrow} Walk against the wind!`, time); sfx('swing');
    const g = new T.Group(), flakes = Array.from({ length: 70 }, () => { const m = game.fx.flat(new T.PlaneGeometry(x ? 0.9 : 0.07, x ? 0.07 : 0.9), 0xffffff, 0.8, 1.6); m.userData.at = [(Math.random() - 0.5) * W, (Math.random() - 0.5) * H, 9 + Math.random() * 7]; g.add(m); return m; });
    game.fx.play(g, time, (k, dt = 0.016) => { g.visible = !!h.wind; const wrap = (v, n) => ((v + n / 2) % n + n) % n - n / 2, on = k * time > time - blows ? 1 : 0.25; for (const m of flakes) { const q = m.userData.at; q[0] = wrap(q[0] + x * q[2] * on * dt, W); q[1] = wrap(q[1] + z * q[2] * on * dt, H); m.position.set(q[0], view.first ? 0.4 + q[2] % 1 * 2.4 : 1.6, q[1]); m.rotation.x = view.first && x ? 0 : -Math.PI / 2; } });
  },

  // Naughty fairy lights: one string along your row and one along your column. Then... zap!
  lights(h, game) {
    const p = game.player, { W, H } = h.room, lines = [{ ...h.across(), z: p.z, width: 0.9 }, { x: p.x, z: -H / 2 + 1, angle: 0, length: H - 2, width: 0.9 }];
    for (const s of lines) {
      const g = new T.Group(), n = Math.round(s.length / 0.8), colors = [0xff4040, 0xffd23c, 0x4be07a, 0x4da6ff];
      const bulbs = Array.from({ length: n }, (_, i) => { const d = (i + 0.5) / n * s.length; return add(g, 'sph', [0.13, 8], colors[i % 4], [s.x + Math.sin(s.angle) * d, 0.35, s.z + Math.cos(s.angle) * d], { glow: 1 }); });
      const time = h.soon(s, 1.35, () => { sfx('magic'); game.fx.bump(0.1); bulbs.forEach(b => game.fx.burst(b.position.x, 0.4, b.position.z, { n: 2, colors, speed: 2.5, up: 3, life: 0.4 })); h.hurt(s, 11); });
      game.fx.play(g, time + 0.1, k => bulbs.forEach((b, i) => b.scale.setScalar(0.8 + 0.5 * Math.max(0, Math.sin(k * 40 + i * 1.6)))));
    }
  },
};
