// ---------------------------------------------------------------------------
// eyes.js: seeing the game through the elf's own eyes. Both games use this.
//
// The rules do not know which view is on. Only three things are different:
//   steer()     left and right turn you, up and down walk forwards and backwards
//   Eyes        a camera inside the elf's head, holding the elf's sword
//   tallRoom()  high walls, a ceiling and doorways. The view from above has low walls, so that
//               you can see over them. Both are there, and only one is ever shown.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { add, pivot, bake } from './models.js';

const EYE = 1.22, TURN = 2.7, BACK = 0.7, DOOR = 2.05;      // how high your eyes are, how fast you turn, how fast you walk backwards, how high a doorway is
const GREEN = 0x2a8f4f;

// Which way does this player want to go? Turns the player too.
export function steer(p, held, dt, turn = 1) {
  const on = a => held.includes(a) ? 1 : 0, want = (on('left') - on('right')) * TURN * turn, go = (on('up') - on('down')) * turn;
  p.turning = (p.turning || 0) + (want - (p.turning || 0)) * Math.min(1, dt * (want ? 9 : 22)); p.angle += p.turning * dt; p.backwards = go < 0;
  if (!go) return null; const k = go < 0 ? -BACK : 1; return [Math.sin(p.angle) * k, Math.cos(p.angle) * k];
}

// ------------------------------------------------------------- the camera ---
export class Eyes {
  constructor(scene) { this.camera = new T.PerspectiveCamera(70, 1, 0.08, 90); this.camera.rotation.order = 'YXZ'; this.hand = new T.Group(); this.hand.visible = false; scene.add(this.hand); this.low = 0; this.of = null; this.back = { x: 0, z: 0 }; }
  // Something big comes very close, or lands on you? Then the camera steps back from it, or you would look at its inside.
  // Only the camera does that: you stay where you are. big: [{ x, z, r, y, root }], r = how far away the camera stays.
  // move(body, dx, dz) stops at walls. Gives back who is still in the way (you are in a corner): do not draw those.
  keepOut(p, big, move, dt) {
    const at = { x: p.x, z: p.z, radius: 0.2 }, f = [Math.sin(p.angle), Math.cos(p.angle)]; for (const q of big) { q.least = q.r; if (q.solid) q.r = this.reach(q, p, f, dt); }
    // Somebody who runs at you: step aside for where they will be in a moment.
    const soon = big.filter(q => q.solid && dt > 0).flatMap(q => { const m = this.sizes.get(q.root), vx = (q.x - (m.x ?? q.x)) / dt, vz = (q.z - (m.z ?? q.z)) / dt, v = Math.hypot(vx, vz); m.x = q.x; m.z = q.z; return v > 3 && v < 25 ? [{ x: q.x + vx * 0.13, z: q.z + vz * 0.13, r: q.r }] : []; });
    for (let n = 0; n < 4; n++) for (const q of [...soon, ...big]) {
      const d = Math.hypot(at.x - q.x, at.z - q.z), over = q.r - d; if (over <= 0.001) continue; const k = 0.4 * over / q.r, dx = at.x - q.x - f[0] * k, dz = at.z - q.z - f[1] * k, len = Math.hypot(dx, dz) || 1, steps = Math.ceil(over / 0.2);
      for (let i = 0; i < steps; i++) move(at, dx / len * over / steps, dz / len * over / steps);
    }
    // Pushed aside all at once, because somebody landed on you? The camera glides there. A longer way is a door or a new floor.
    const b = this.back, was = this.was, far = was ? Math.hypot(p.x - was.x, p.z - was.z) : 0; if (far > 0.35 && far < 2.4) { b.x += was.x - p.x; b.z += was.z - p.z; } this.was = { x: p.x, z: p.z };
    const x = at.x - p.x, z = at.z - p.z, k = Math.min(1, dt * (Math.hypot(x, z) > Math.hypot(b.x, b.z) ? 16 : 6)); const go = Math.hypot(x - b.x, z - b.z) * k, slow = go > 24 * dt ? 24 * dt / go : 1; b.x += (x - b.x) * k * slow; b.z += (z - b.z) * k * slow;
    return big.filter(q => !(q.y > 1.8) && Math.hypot(p.x + b.x - q.x, p.z + b.z - q.z) < q.least * 0.7).map(q => q.root);
  }
  // The elf's own sword, whatever it looks like, in a mitten.
  hold(p, sleeve, cuff) {
    if (this.of === p.sword) return; this.of = p.sword; this.hand.clear(); this.arm = pivot(this.hand); const s = this.sword = p.sword.clone(true); s.position.set(0, 0, 0); s.rotation.set(0, 0, 0); s.scale.multiplyScalar(0.8); this.arm.add(s);
    add(this.arm, 'sph', [0.1, 14], sleeve, [0, -0.01, -0.02]); add(this.arm, 'tor', [0.085, 0.035], cuff, [0, -0.03, -0.12], { rot: [0.2, 0, 0] }); add(this.arm, 'cyl', [0.08, 0.11, 0.5, 14], sleeve, [0, -0.09, -0.38], { rot: [1.35, 0, 0] });
    this.arm.traverse(m => { m.castShadow = m.receiveShadow = false; m.frustumCulled = false; });
  }
  // How far does it stick out towards you, the way it stands now? A reindeer that charges has its nose a long way in front.
  // It is measured now and then with three straight lines, and shrinks slowly, so the camera does not shake.
  reach(q, p, f, dt) {
    const m = (this.sizes ??= new WeakMap()).get(q.root) || { r: q.r, n: 0 }; this.sizes.set(q.root, m); m.r = Math.max(q.r, m.r - dt * 0.9); if (m.n++ % 4) return m.r;
    const x = p.x + this.back.x - q.x, z = p.z + this.back.z - q.z, d = Math.hypot(x, z), near = d < 0.3, a = Math.atan2(near ? -f[0] : x, near ? -f[1] : z), s = Math.sin(a), c = Math.cos(a), R = this.ray ??= new T.Raycaster(), seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; R.camera = this.camera;
    for (const [y, w] of [[EYE, 0], [EYE + 0.22, 0.16], [EYE - 0.22, -0.16]]) { R.set(new T.Vector3(q.x + s * 4 + c * w, y, q.z + c * 4 - s * w), new T.Vector3(-s, 0, -c)); R.far = 4; const h = R.intersectObject(q.root, true).find(o => o.object.isMesh && seen(o.object)); if (h) m.r = Math.max(m.r, Math.min(q.r + 1.3, 4 - h.distance + 0.32)); } return m.r;
  }
  // swing goes from 0 to 1 during a swing, and stays at 1. down means knocked over.
  look(p, { aspect, swing = 1, flip = false, down = false, shake = 0, dt = 0, tilt = 0, big = null }) {
    const c = this.camera, s = Math.sin(p.walk), bob = p.moving && !down ? 1 : 0, jog = () => (Math.random() - 0.5) * shake * 0.12, tan = Math.tan(0.74) / aspect, fov = Math.max(48, Math.min(78, Math.atan(tan) * 360 / Math.PI));
    if (c.aspect !== aspect || c.fov !== fov) { c.aspect = aspect; c.fov = fov; c.updateProjectionMatrix(); }
    // Look up at something big when it is in front of you and close.
    let up = 0; if (big) { big.high ??= new T.Box3().setFromObject(big.root).max.y; const d = Math.max(1.2, Math.hypot(big.x - p.x, big.z - p.z)), ahead = Math.cos(Math.atan2(big.x - p.x, big.z - p.z) - p.angle); if (ahead > 0.3) up = Math.max(0, Math.min(0.42, Math.atan((big.high * 0.62 - EYE) / d))) * Math.min(1, (ahead - 0.3) * 3); }
    this.up = (this.up || 0) + (up - (this.up || 0)) * Math.min(1, dt * 4); this.low += ((down ? 1 : 0) - this.low) * Math.min(1, dt * 5); c.position.set(p.x + this.back.x, EYE - this.low * 0.8 + Math.abs(s) * 0.035 * bob, p.z + this.back.z); c.rotation.set(-0.09 + this.up + jog() + this.low * 0.25, p.angle + Math.PI + jog(), this.low * 0.35 + tilt);
    c.updateMatrixWorld(); const h = this.hand, wide = Math.min(1, aspect), k = swing < 1 ? Math.sin(swing * Math.PI) : 0, side = flip ? -1 : 1, across = swing < 1 ? side * (1 - 2 * swing) : 0; h.position.copy(c.position); h.quaternion.copy(c.quaternion); h.scale.setScalar(0.36);
    if (this.arm) { this.arm.position.set(0.8 * wide * (1 - k) + across * 0.55 * wide, -0.7 + s * 0.02 * bob + k * 0.14 - this.low * 0.6, -1.12 - k * 0.25); this.arm.rotation.set(-0.95 + k * 0.75, Math.PI - 0.35 * (1 - k) + across * 1.1, 0, 'YXZ'); }
    return c;
  }
  show(on) { this.hand.visible = on; }
}
// Where something you carry goes, so that you can see it: in front of you, to the left.
export const carried = p => [p.x + Math.sin(p.angle) * 0.85 + Math.cos(p.angle) * 0.38, 0.92, p.z + Math.cos(p.angle) * 0.85 - Math.sin(p.angle) * 0.38];
// Something flat on the floor or in the air (glowing eyes, a glint) turns to face you, or lies down again for the view from above.
export function face(m, p, first) { m.rotation.order = 'YXZ'; if (first) m.rotation.set(0, Math.atan2(p.x - m.position.x, p.z - m.position.z), 0); else m.rotation.set(-Math.PI / 2, 0, 0); }

// ---------------------------------------------------------------- high walls ---
const SIDES = { n: [0, -1, 0], s: [0, 1, Math.PI], w: [-1, 0, Math.PI / 2], e: [1, 0, -Math.PI / 2] };       // each wall, and which way it faces
const darker = (c, k) => new T.Color(c).multiplyScalar(k).getHex();

function panel(g, x0, x1, y0, y1, material, z = 0) {                 // a piece of wall. The picture is 2 x 2 tiles.
  const geo = new T.PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, z), uv = geo.attributes.uv, at = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, at.getX(i) / 2, at.getY(i) / 2);
  const m = new T.Mesh(geo, material); g.add(m); return m;
}
function garland(g, from, to, y, lights) {                            // green, with fairy lights, in big swags
  const n = Math.max(1, Math.round((to - from) / 2.4)), step = (to - from) / n, drop = q => y - Math.sin(q * Math.PI) * 0.28;
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const a = [from + (i + k / 6) * step, drop(k / 6)], b = [from + (i + (k + 1) / 6) * step, drop((k + 1) / 6)], len = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 50) / 50; add(g, 'cyl', [0.055, 0.055, len + 0.02, 6], k % 2 ? GREEN : 0x237a43, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.07], { rot: [0, 0, Math.atan2(a[0] - b[0], b[1] - a[1])] }); add(g, 'sph', [0.055, 8], lights[(i * 6 + k) % lights.length], [a[0], a[1] - 0.07, 0.12], { glow: 1 }); }
}
export function wreath(g) { add(g, 'tor', [0.34, 0.11], GREEN, [0, 0, 0.08]); for (let i = 0; i < 6; i++) add(g, 'sph', [0.05, 8], i % 2 ? 0xffc93c : 0xe2273b, [Math.sin(i * 1.047) * 0.34, Math.cos(i * 1.047) * 0.34, 0.18]); for (const s of [-1, 1]) add(g, 'sph', [0.12, 10], 0xe2273b, [s * 0.13, -0.34, 0.17], { scale: [1.2, 0.8, 0.5] }); }

// W and H are the inside of the room, with the middle at 0, 0. doors: 'nesw' letters. deep: how thick the walls are at a doorway.
// roof is a colour, or nothing for a room under the open sky. dark is only for places nobody built.
export function tallRoom({ W, H, doors, wall, trim, high, roof, lights, art, deep = 1, ends = false, dark = null, inset: IN = 0.035 }) {
  const g = new T.Group(), little = new T.Group(), own = []; g.visible = false;
  for (const [side, [sx, sz, turn]] of Object.entries(SIDES)) {
    const long = sx ? H : W, q = pivot(g, sx * (W / 2 - IN), 0, sz * (H / 2 - IN)), t = pivot(little, q.position.x, 0, q.position.z), L = long / 2, door = doors.includes(side); q.rotation.y = t.rotation.y = turn;
    const parts = door ? [[-L, -1.5, 0, high], [1.5, L, 0, high], [-1.5, 1.5, DOOR, high]] : [[-L, L, 0, high]]; for (const [a, b, y0, y1] of parts) own.push(panel(q, a, b, y0, y1, wall));
    if (door) {                                                       // through the wall
      for (const s of [-1, 1]) { const j = pivot(q, s * 1.5, 0, IN); j.rotation.y = -s * Math.PI / 2; own.push(panel(j, s > 0 ? -deep - IN : 0, s > 0 ? 0 : deep + IN, 0, DOOR, wall)); } const top = pivot(q, 0, DOOR, IN); top.rotation.x = Math.PI / 2; own.push(panel(top, -1.5, 1.5, -deep - IN, 0, wall));
      if (ends) { const e = new T.Mesh(new T.PlaneGeometry(3, DOOR), new T.MeshBasicMaterial({ color: 0x0b0812, fog: false })); e.position.set(0, DOOR / 2, -deep); q.add(e); own.push(e); }
      if (!dark) { add(t, 'box', [3.5, 0.2, 0.16, 0.05], trim, [0, DOOR + 0.1, 0.05]); for (const s of [-1, 1]) add(t, 'box', [0.2, DOOR, 0.14, 0.05], trim, [s * 1.62, DOOR / 2, 0.04]); }
    }
    if (dark) { dark(t, side, L, door, high); continue; }
    const pieces = door ? [[-L, -1.72], [1.72, L]] : [[-L, L]]; for (const [a, b] of pieces) { add(t, 'raw', [b - a, 0.22, 0.07], darker(trim, 0.8), [(a + b) / 2, 0.11, 0.03]); } add(t, 'raw', [long, 0.2, roof ? 0.16 : 0.5], trim, [0, high - (roof ? 0.1 : 0), roof ? 0.05 : -0.18]);
    garland(t, -L + 0.1, L - 0.1, high - 0.32, lights); for (let x = -L + 1.6, i = 0; x <= L - 1.4; x += 3, i++) if (!door || Math.abs(x) > 2.5) art(pivot(t, x, 1.45, 0.02), i);
  }
  g.add(bake(little)); g.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
  if (roof) { const c = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial({ color: roof, emissive: roof, emissiveIntensity: 0.25 })); c.rotation.x = Math.PI / 2; c.position.y = high; g.add(c); own.push(c); const beams = new T.Group(); for (let z = -H / 2 + 1.5; z < H / 2; z += 3) add(beams, 'raw', [W, 0.22, 0.26], darker(roof, 0.72), [0, high - 0.11, z]); const b = bake(beams); b.traverse(m => { m.castShadow = m.receiveShadow = false; }); g.add(b); }
  g.userData.dispose = () => own.forEach(m => { m.geometry.dispose(); if (m.material !== wall) m.material.dispose(); }); return g;
}
// The top half of a gate, so that nobody can look over it. It sinks into the ground with the gate.
export function gateTop(c1, c2, bar) {
  const g = new T.Group(); for (let i = -3; i <= 3; i++) for (let k = 0; k < 5; k++) add(g, 'cyl', [0.08, 0.08, 0.22, 10], (k + i + 9) % 2 ? c1 : c2, [i * 0.42, 1.0 + k * 0.22, 0]); add(g, 'box', [3, 0.12, 0.17, 0.05], bar, [0, 1.92, 0]); const b = bake(g), out = new T.Group(); out.add(b); out.visible = false; return out;
}
// A big sky: light where it meets the ground and darker above, with stars at night.
export function sky(color, night) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), k = x.createLinearGradient(0, 0, 0, 160), css = (v, m) => '#' + new T.Color(v).multiplyScalar(m).getHexString();
  k.addColorStop(0, css(color, 0.5)); k.addColorStop(1, css(color, 1)); x.fillStyle = k; x.fillRect(0, 0, 512, 256); if (night) for (let i = 0; i < 150; i++) { x.fillStyle = `rgba(255,255,240,${0.25 + (i % 7) / 10})`; x.beginPath(); x.arc((i * 197.3) % 512, (i * 61.7) % 118, 0.5 + (i % 3) * 0.3, 0, 7); x.fill(); }
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.SphereGeometry(80, 24, 16), new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, depthWrite: false })); m.renderOrder = -1; m.visible = false; m.frustumCulled = false; m.userData.dispose = () => { m.geometry.dispose(); map.dispose(); m.material.dispose(); }; return m;
}

// ------------------------------------------------------------- the little map ---
// Round, with you in the middle, looking up. solid(x, z) says what is on a tile: 0 nothing, 1 a thing, 2 a wall.
export function drawMap(canvas, p, { solid, spots, shapes = [], off = [0, 0] }) {
  const S = canvas.width, x = canvas.getContext('2d'), R = 7.5, k = S / 2 / R; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S); x.save(); x.beginPath(); x.arc(S / 2, S / 2, S / 2 - 2, 0, 7); x.clip(); x.fillStyle = 'rgba(24,18,46,.78)'; x.fillRect(0, 0, S, S);
  x.translate(S / 2, S / 2); x.scale(k, k); x.rotate(p.angle + Math.PI); x.translate(-p.x, -p.z);
  for (let c = Math.floor(p.x - R); c <= p.x + R + 1; c++) for (let r = Math.floor(p.z - R); r <= p.z + R + 1; r++) { const a = c + off[0], b = r + off[1], s = solid(a, b); if (s) { x.fillStyle = s === 2 ? '#8f84b8' : '#54497e'; x.fillRect(a - 0.52, b - 0.52, 1.04, 1.04); } }
  x.fillStyle = 'rgba(255,60,60,.55)'; for (const s of shapes) { x.save(); x.translate(s.x, s.z); x.rotate(-(s.angle || 0)); x.beginPath(); if (s.length) x.rect(-s.width / 2, 0, s.width, s.length); else if (s.half) { x.moveTo(0, 0); x.arc(0, 0, s.r, Math.PI / 2 - s.half, Math.PI / 2 + s.half); } else x.arc(0, 0, s.r, 0, 7); x.fill(); x.restore(); }
  for (const s of spots) { const d = Math.hypot(s.x - p.x, s.z - p.z), far = s.always && d > R - 0.8 ? (R - 0.8) / d : 1; x.fillStyle = s.color; x.strokeStyle = '#1b1230'; x.lineWidth = 0.14; x.beginPath(); x.arc(p.x + (s.x - p.x) * far, p.z + (s.z - p.z) * far, s.r || 0.42, 0, 7); x.fill(); x.stroke(); }
  x.restore(); x.fillStyle = '#fff'; x.strokeStyle = '#1b1230'; x.lineWidth = 2; x.beginPath(); x.moveTo(S / 2, S / 2 - 11); x.lineTo(S / 2 + 8, S / 2 + 8); x.lineTo(S / 2, S / 2 + 4); x.lineTo(S / 2 - 8, S / 2 + 8); x.closePath(); x.fill(); x.stroke();
}

// A snowflake close to your eyes should be small and round, not a big square.
let round;
export function softFlakes(material) {
  if (!round) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 32; const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); round = new T.CanvasTexture(c); }
  const m = material.clone(); m.map = round; m.size *= 0.55; return m;
}
