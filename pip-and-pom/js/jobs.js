// ---------------------------------------------------------------------------
// jobs.js: what the Spanish world, the Christmas dinner and the dungeon all use: eyes and feet, pictures that look at you, bits of
// boss moves and goodbyes, and Job: a puzzle with things in the room that you walk up to and use. At the end you open the gold door.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add, legs, thing } from './models.js';
import { moons } from './bosses.js';
import { Puzzle } from './puzzles.js';
import { sfx } from './audio.js';

const WHITE = 0xffffff, INK = 0x2a1a2e, SIDES = [-1, 1];
export const eyes = (g, x, y, z, r = 0.07, cross = 0.4) => { for (const s of SIDES) { add(g, 'sph', [r], WHITE, [s * x, y, z]); add(g, 'sph', [r * 0.55], INK, [s * x * 0.9, y, z + r * 0.75]); if (cross) add(g, 'raw', [r * 2.2, r * 0.5, r * 0.6], INK, [s * x, y + r * 1.35, z + r * 0.5], { rot: [0, 0, s * cross] }); } };
export const feet = (p, color, gap = 0.14, y = 0.22) => legs(p, { trouser: color, boot: INK, gap, y });
export const one = fn => () => { const g = new T.Group(); fn(g); return g; };
// A word or a picture that always looks at you.
const PIC = new Map(); export function picture(text, size = 0.9, words = false) {
  const key = text + words; let t = PIC.get(key); if (!t) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = words ? 512 : 128; c.height = 128; x.textAlign = 'center'; x.textBaseline = 'middle'; if (words) { x.font = '700 58px Body, sans-serif'; const w = Math.min(500, x.measureText(text).width + 60); x.fillStyle = '#fff'; x.strokeStyle = '#2a1a2e'; x.lineWidth = 8; x.beginPath(); x.roundRect(256 - w / 2, 14, w, 100, 40); x.fill(); x.stroke(); x.fillStyle = '#2a1a2e'; x.fillText(text, 256, 68, 460); } else { x.font = '100px sans-serif'; x.fillText(text, 64, 72); } t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; PIC.set(key, t); }
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(words ? size * 4 : size, size, 1); return s;
}
export const pick = a => a[Math.floor(Math.random() * a.length)], shuffle = a => a.map(q => [Math.random(), q]).sort((x, y) => x[0] - y[0]).map(q => q[1]);
export const lob = (what, n, r, o) => b => b.lobs(what, n, r, o), ring = (n, model) => moons(n, 1, { model, dizzy: false });
// For the goodbyes of bosses: something that happens once, sparks, things that fly away, and getting smaller.
export const once = (b, key, fn) => { b.did ??= {}; if (!b.did[key]) { b.did[key] = 1; fn(); } }, spray = (b, y, n, colors) => b.game.fx.burst(b.x, y, b.z, { n, colors, speed: 4, up: 4 });
export const fly = (b, what, vx, size = 1.6) => { const o = thing(what); o.scale.setScalar(size); b.game.fx.play(o, 1.6, k => { o.position.set(b.x + vx * k, Math.max(0.2, 2 + 5 * k - 8 * k * k), b.z + k); o.rotation.z = k * 9; }); };
export const shrink = (root, k, from) => { if (k > from) root.scale.setScalar(Math.max(0.01, 1 - (k - from) / (1 - from))); };

// A job: collect or do something, and then open the gold door by hand. Nothing in it can hurt you, and there is no hurry.
export class Job extends Puzzle {
  setup() { this.job(); }
  finish(text) { if (this.hasKey) return; this.hasKey = true; sfx('solve'); this.game.hud.toastAll(text || this.cfg.done, 4); }
  update(dt) { this.tick?.(dt, this.world.time); }
  next(p) { const d = this.door; return this.hasKey ? { x: d.x + Math.sign(d.a.x - d.x) * 1.4, z: d.z + Math.sign(d.a.z - d.z) * 1.4, room: d.a, use: true } : this.todo(p); }
  // something that can be used once the room is safe, maybe with a picture above it
  spot(m, model, label, use, { icon = '', high = 1.5, r = 0.5, size = 1, range = 1.7, early = false } = {}) {
    const s = { ...m, obj: this.put(typeof model === 'string' ? thing(model) : model, m.x, m.z), use: true }; s.obj.scale.setScalar(size); if (icon) s.pic = this.put(picture(icon, 0.8), m.x, m.z, high); this.world.bumpers.push({ x: m.x, z: m.z, r });
    this.game.addThing({ x: m.x, z: m.z, range, label: p => (!early && (this.hasKey || !m.room.cleared) ? '' : typeof label === 'function' ? label(p, s) : label), use: p => use(p, s) }); return s;
  }
  spots(chars, fn) { return [...chars].map((c, i) => fn(this.world.mark(c), i)); }
  // a picture that floats over the head of whoever carries something
  carry() { return this.game.players.map(() => { const o = this.put(picture('❓', 0.7), 0, 0); o.visible = false; return o; }); }
  show(o, p, icon) { o.visible = !!icon && !p.down && !this.hasKey; if (o.visible) { o.material = picture(icon, 0.7).material; o.position.set(p.x, 2.1, p.z); } }
}
