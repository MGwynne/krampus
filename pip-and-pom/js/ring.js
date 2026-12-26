// ---------------------------------------------------------------------------
// ring.js: a boxing ring with ropes. In Santa's castle, and in Robot Wars.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add } from '../../game/js/models.js';
import { melt } from './build.js';

export const ROPES = { x: 5.6, z: 3.7 }, RED = 0xb81f3a, BLUE = 0x2f6bff, GOLD = 0xffc93c;
export function drawRing(g, R) {
  const o = new T.Group(); add(o, 'raw', [ROPES.x * 2 + 1, 0.03, ROPES.z * 2 + 1], 0x3d7fd0, [0, 0.015, 0]); add(o, 'raw', [ROPES.x * 2 + 0.2, 0.03, ROPES.z * 2 + 0.2], 0xf3f0e6, [0, 0.025, 0]); add(o, 'cyl', [1.5, 1.5, 0.03, 36], RED, [0, 0.03, 0]); add(o, 'cyl', [1.3, 1.3, 0.03, 36], 0xf3f0e6, [0, 0.035, 0]);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { add(o, 'cyl', [0.13, 0.13, 1.3, 12], GOLD, [x * (ROPES.x + 0.35), 0.65, z * (ROPES.z + 0.35)]); add(o, 'sph', [0.2, 12], x === z ? RED : BLUE, [x * (ROPES.x + 0.35), 1.38, z * (ROPES.z + 0.35)]); }
  [0.4, 0.75, 1.1].forEach((y, i) => { const c = [0xffffff, RED, BLUE][i]; for (const z of [-1, 1]) { if (z > 0 && i) continue; add(o, 'raw', [ROPES.x * 2 + 0.7, 0.06, 0.06], c, [0, y, z * (ROPES.z + 0.35)]); } for (const x of [-1, 1]) add(o, 'raw', [0.06, 0.06, ROPES.z * 2 + 0.7], c, [x * (ROPES.x + 0.35), y, 0]); }); melt(o); o.position.set(R.x, 0, R.z); g.scene.add(o); g.extras.push(o); return o;
}
