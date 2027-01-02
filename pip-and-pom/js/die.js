// ---------------------------------------------------------------------------
// die.js: a real die with twenty sides and a number on every one. It tumbles through the air, bounces, and stops with the number
// it rolled towards you.   throwDie(game, player, { x, y, z }, n, done)
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { sfx } from './audio.js';

let SHAPE; const SIDES20 = [];                          // for every side: where it looks, and which way is up for its number
function build() {
  const geo = new T.IcosahedronGeometry(1, 0).toNonIndexed(), P = geo.attributes.position, uv = [], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 640; c.height = 512; x.fillStyle = '#c2142c'; x.fillRect(0, 0, 640, 512); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 7; x.strokeStyle = '#ffc93c';
  for (let f = 0; f < 20; f++) {
    const v = [0, 1, 2].map(i => new T.Vector3().fromBufferAttribute(P, f * 3 + i)), mid = v[0].clone().add(v[1]).add(v[2]).divideScalar(3), up = v[0].clone().sub(mid).normalize(); SIDES20.push({ out: mid.clone().normalize(), up });
    const X = f % 5 * 128 + 64, Y = Math.floor(f / 5) * 128 + 70, at = [[0, -58], [-50, 29], [50, 29]].map(([a, b]) => [X + a, Y + b]); at.forEach(([a, b]) => uv.push(a / 640, 1 - b / 512)); x.beginPath(); at.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.stroke(); x.fillStyle = f === 19 ? '#ffe27a' : '#fff'; x.font = '700 44px Body, sans-serif'; x.fillText(String(f + 1), X, Y + 4); if (f === 5 || f === 8) x.fillRect(X - 10, Y + 22, 20, 4);      // 6 and 9 have a line under them
  }
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4; SHAPE = [geo, new T.MeshStandardMaterial({ map, roughness: 0.35, emissive: 0x5a0a14, emissiveIntensity: 0.6 })];
}
export function d20() { if (!SHAPE) build(); const m = new T.Mesh(...SHAPE); m.castShadow = true; return m; }
const basis = (out, up) => { const z = out.clone().normalize(), y = up.clone().addScaledVector(z, -up.dot(z)).normalize(); return new T.Matrix4().makeBasis(new T.Vector3().crossVectors(y, z), y, z); };
// Turned so that side n looks along "to".
export function showing(n, to) { if (!SHAPE) build(); const s = SIDES20[n - 1]; return new T.Quaternion().setFromRotationMatrix(basis(to, new T.Vector3(0, 1, 0)).multiply(basis(s.out, s.up).transpose())); }
export function throwDie(game, p, at, n, done, { size = 0.5, time = 1.35, stay = 1.2 } = {}) {
  const d = d20(), inside = game.eyesOn?.[p.i], to = inside ? new T.Vector3(p.x - at.x, 0.25, p.z - at.z) : new T.Vector3(0, 0.82, 0.57), end = showing(n, to), spin = new T.Quaternion(), axis = new T.Vector3(1, 0.4, 0.7).normalize(); d.scale.setScalar(size); let knocks = 0;
  const all = time + stay, from = { x: p.x, y: 1.1, z: p.z }; sfx('drum2');
  game.fx.play(d, all, q => { const k = Math.min(1, q * all / time), e = 1 - (1 - k) ** 2, hop = Math.abs(Math.cos(Math.min(1, k * 1.05) * 7.85)) * (1 - k) * 1.5; d.position.set(from.x + (at.x - from.x) * e, at.y + hop, from.z + (at.z - from.z) * e); d.quaternion.copy(end); if (k < 1) d.quaternion.premultiply(spin.setFromAxisAngle(axis, (1 - e) * 22)); const b = Math.floor(k * 1.05 * 2.5 + 0.5); if (k < 1 && b > knocks) { knocks = b; sfx(b % 2 ? 'drum3' : 'drum2'); } const left = all * (1 - q); d.scale.setScalar(size * (k >= 1 ? 1.15 : 1) * Math.min(1, left / 0.25)); });
  game.after(time, () => done?.(n));
}
