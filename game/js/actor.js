// actor.js: small helpers shared by the elf, monsters and bosses.
import * as T from '../lib/three.module.js';
import { PLAYER } from './config.js';

const WHITE = new T.MeshBasicMaterial({ color: 0xffffff });

// Characters lean back a little, so the 2D view shows their faces and not just their hats.
// Seen through the elf's eyes (view.first) everybody stands up straight.
export const view = { first: false }, lean = () => view.first ? 0 : -0.5;

export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const angleTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
export const pick = list => list[Math.floor(Math.random() * list.length)];

// Where will the elf be soon, if it keeps walking? Clever creatures aim there.
export const ahead = (player, seconds) => { const d = player.moving ? PLAYER.speed * seconds * (player.backwards ? -1 : 1) : 0; return { x: player.x + Math.sin(player.angle) * d, z: player.z + Math.cos(player.angle) * d }; };

// How a character is drawn for each direction: sideways is only a three-quarter turn, so you
// can still see the face. (The rules always use the real angle.)
export const drawnAngle = a => view.first ? a : Math.atan2(Math.sin(a), Math.cos(a) + 0.8);

// Turn smoothly the short way round.
export function turnTo(from, to, amount) {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  return from + d * Math.min(1, amount);
}

// Turns a model white for a moment.
export class Flash {
  constructor(root) { this.list = []; this.t = 0; root.traverse(m => { if (m.isMesh && !m.userData.outline) this.list.push([m, m.material]); }); }
  start(time = 0.09) { this.t = time; for (const [m] of this.list) m.material = WHITE; }
  stop() { this.t = 0; for (const [m, mat] of this.list) m.material = mat; }
  update(dt) { if (this.t > 0) { this.t -= dt; if (this.t <= 0) this.stop(); } }
}

// Is the point inside an attack shape? These are the same shapes fx.warn() draws,
// so what you see on the floor is exactly what hurts.
export function inside(s, x, z, pad = 0.2) {
  const dx = x - s.x, dz = z - s.z;
  if (s.length) {
    const along = dx * Math.sin(s.angle) + dz * Math.cos(s.angle), across = dx * Math.cos(s.angle) - dz * Math.sin(s.angle);
    return along > -pad && along < s.length + pad && Math.abs(across) < s.width / 2 + pad;
  }
  const d = Math.hypot(dx, dz);
  if (d > s.r + pad) return false;
  if (!s.half || d < 0.5) return true;
  return Math.abs(turnTo(0, Math.atan2(dx, dz) - s.angle, 1)) < s.half + pad / d;
}
