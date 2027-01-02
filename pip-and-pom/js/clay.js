// ---------------------------------------------------------------------------
// clay.js: shapes that melt into each other, like clay. Only for High res (see finemen.js and fine.js).
//
// A Clay is a list of soft lumps: balls, limbs (fat at one end and thin at the other) and boxes. For any place in
// the air we can work out how far it is from the clay, and where two lumps meet, that distance is rounded off. To get
// a skin that can be drawn, we look at a grid of little cubes, and put one point in every cube the skin runs through.
// Nothing is downloaded: it is all worked out here, once for each character.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { mat, detail } from '../../game/js/models.js';

const { hypot, min, max, abs, sin, cos, floor, PI } = Math, FAR = 9;
// Bumps that look random, but are always the same.
const hash = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 61); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967295; };
export function bumps(x, y, z) { const a = floor(x), b = floor(y), c = floor(z), s = t => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b), w = s(z - c), m = (p, q, t) => p + (q - p) * t; return m(m(m(hash(a, b, c), hash(a + 1, b, c), u), m(hash(a, b + 1, c), hash(a + 1, b + 1, c), u), v), m(m(hash(a, b, c + 1), hash(a + 1, b, c + 1), u), m(hash(a, b + 1, c + 1), hash(a + 1, b + 1, c + 1), u), v), w) * 2 - 1; }
// Every new mesh has its own colours on it. soft: 1 is cloth, fur or skin, and 0 is hard and shiny: leather, horn, an eye.
function put(g, pos, index, col, soft, nor) {
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new T.Float32BufferAttribute(col, 3)); o.setIndex(index); if (nor) o.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); else o.computeVertexNormals(); o.userData.soft = soft; const m = new T.Mesh(o, mat(0xffffff)); g.add(m); return m;
}

export class Clay {
  constructor(k = 0.05) { this.k = k; this.list = []; }
  lump(f, box, color, o = {}) { const c = new T.Color(color); this.list.push({ f, box, c: [c.r, c.g, c.b], k: o.k ?? this.k, cut: !!o.cut }); return this; }
  // r is one number, or three for an egg. rot turns it.
  ball(at, r, color, o = {}) {
    const [a, b, c] = Array.isArray(r) ? r : [r, r, r], [X, Y, Z] = at, R = max(a, b, c), m = o.rot && new T.Matrix4().makeRotationFromEuler(new T.Euler(...o.rot)).invert().elements;
    return this.lump((x, y, z) => { x -= X; y -= Y; z -= Z; if (m) { const p = m[0] * x + m[4] * y + m[8] * z, q = m[1] * x + m[5] * y + m[9] * z; z = m[2] * x + m[6] * y + m[10] * z; x = p; y = q; } if (a === b && b === c) return hypot(x, y, z) - a; const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 ? k0 * (k0 - 1) / k1 : -min(a, b, c); }, [X - R, Y - R, Z - R, X + R, Y + R, Z + R], color, o);
  }
  limb([ax, ay, az], [bx, by, bz], ra, rb, color, o = {}) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1e-9, R = max(ra, rb), flat = o.flat || 1;       // flat: squeezed from front to back
    return this.lump((x, y, z) => { const h = max(0, min(1, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L)); return (hypot(x - ax - dx * h, y - ay - dy * h, (z - az - dz * h) / flat) - ra - (rb - ra) * h) * (flat < 1 ? flat : 1); }, [min(ax, bx) - R, min(ay, by) - R, min(az, bz) - R, max(ax, bx) + R, max(ay, by) + R, max(az, bz) + R], color, o);
  }
  // A line of limbs along a smooth curve.
  path(pts, r0, r1, color, o = {}) { const P = curve(pts, o.n || pts.length * 2), n = P.length - 1, r = typeof r0 === 'function' ? r0 : t => r0 + (r1 - r0) * t; for (let i = 0; i < n; i++) this.limb(P[i], P[i + 1], r(i / n), r((i + 1) / n), color, o); return this; }
  box([X, Y, Z], [a, b, c], round, color, o = {}) { const R = hypot(a, b, c), m = o.rot && new T.Matrix4().makeRotationFromEuler(new T.Euler(...o.rot)).invert().elements; return this.lump((x, y, z) => { x -= X; y -= Y; z -= Z; if (m) { const p = m[0] * x + m[4] * y + m[8] * z, q = m[1] * x + m[5] * y + m[9] * z; z = m[2] * x + m[6] * y + m[10] * z; x = p; y = q; } const i = abs(x) - a + round, j = abs(y) - b + round, k = abs(z) - c + round; return hypot(max(i, 0), max(j, 0), max(k, 0)) + min(max(i, j, k), 0) - round; }, [X - R, Y - R, Z - R, X + R, Y + R, Z + R], color, o); }
  cut(at, r, o) { return this.ball(at, r, 0, { ...o, cut: true }); }
  // How far is it from here to the clay? Less than nothing: we are inside.
  far(x, y, z) { let d = FAR; for (const { f, k, cut } of this.near(x, y, z)) { const e = f(x, y, z); d = cut ? -melt(-d, e, k) : melt(d, e, k); } return d; }
  // Only the lumps close by matter. So the space is cut into boxes, and every box knows its lumps.
  near(x, y, z) { const q = this.boxes; if (!q) return this.list; const i = floor((x - q.x) / q.w), j = floor((y - q.y) / q.w), k = floor((z - q.z) / q.w); return q.in.get(i * 10000 + j * 100 + k) || this.list; }
  sort([x0, y0, z0], w, e) { const q = { x: x0, y: y0, z: z0, w, in: new Map() }; for (const s of this.list) { const b = s.box, r = e + s.k; for (let i = floor((b[0] - r - x0) / w); i <= floor((b[3] + r - x0) / w); i++) for (let j = floor((b[1] - r - y0) / w); j <= floor((b[4] + r - y0) / w); j++) for (let k = floor((b[2] - r - z0) / w); k <= floor((b[5] + r - z0) / w); k++) { const n = i * 10000 + j * 100 + k; if (!q.in.has(n)) q.in.set(n, []); q.in.get(n).push(s); } } this.boxes = q; }
  slope(x, y, z, e = 0.004) { const d = this.far(x, y, z), a = this.far(x + e, y, z) - d, b = this.far(x, y + e, z) - d, c = this.far(x, y, z + e) - d, l = hypot(a, b, c) || 1; return [a / l, b / l, c / l, d, l / e]; }
  paint(x, y, z, w, out) { let d = FAR, a = 0, b = 0, c = 0, s = 0; const L = this.near(x, y, z), D = L.map(q => (q.cut ? FAR : q.f(x, y, z))); for (const e of D) d = min(d, e); for (let i = 0; i < L.length; i++) { const t = 1 - (D[i] - d) / w; if (t <= 0) continue; const q = L[i].c, n = t * t; a += q[0] * n; b += q[1] * n; c += q[2] * n; s += n; } out.push(a / s, b / s, c / s); }
  // From outside, straight towards the clay: where do we touch it? out = how far to stay away from it.
  hit([x, y, z], [dx, dy, dz], out = 0) { let t = 0; const l = hypot(dx, dy, dz); for (let i = 0; i < 60 && t < 4; i++) { const d = this.far(x + dx / l * t, y + dy / l * t, z + dz / l * t) - out; if (d < 0.0008) break; t += d * 0.9; } return [x + dx / l * t, y + dy / l * t, z + dz / l * t]; }

  // The skin. cell = how big the little cubes are. fur: [how deep, how fine, how long the strands are].
  mesh(g, { cell = 0.03, soft = 1, fur, mix = 0.02, whole } = {}) {
    cell *= (detail.k > 1.4 ? 1.2 : 1.7) * (whole ? 1 : this.constructor.rough || 1);      // whole: faces are never made rougher, however many of them there are
    const B = [FAR, FAR, FAR, -FAR, -FAR, -FAR], { list } = this; for (const { box: b, cut } of list) if (!cut) for (let i = 0; i < 3; i++) { B[i] = min(B[i], b[i]); B[i + 3] = max(B[i + 3], b[i + 3]); } for (let i = 0; i < 3; i++) { B[i] -= cell * 2.5; B[i + 3] += cell * 2.5; }
    if (list.length > 12) this.sort(B, max(cell * 3, max(B[3] - B[0], B[4] - B[1], B[5] - B[2]) / 24), cell * 2);
    const nx = Math.ceil((B[3] - B[0]) / cell) + 1, ny = Math.ceil((B[4] - B[1]) / cell) + 1, nz = Math.ceil((B[5] - B[2]) / cell) + 1, D = new Float32Array(nx * ny * nz).fill(FAR);
    for (const { f, box: b, k, cut } of list) { const e = k + cell * 2, lo = [0, 1, 2].map(i => max(0, floor((b[i] - e - B[i]) / cell))), hi = [nx, ny, nz].map((n, i) => min(n - 1, Math.ceil((b[i + 3] + e - B[i]) / cell))); for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0], i = x + nx * (y + ny * z); x <= hi[0]; x++, i++) { const d = f(B[0] + x * cell, B[1] + y * cell, B[2] + z * cell); D[i] = cut ? -melt(-D[i], d, k) : melt(D[i], d, k); } }
    const at = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], col = [], index = [], C = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      const i = x + nx * (y + ny * z); let inside = 0; for (let c = 0; c < 8; c++) if (D[i + C[c]] < 0) inside++; if (!inside || inside === 8) continue;
      let sx = 0, sy = 0, sz = 0, n = 0; for (let c = 0; c < 8; c++) for (let b = 1; b < 8; b <<= 1) { if (c & b) continue; const p = D[i + C[c]], q = D[i + C[c | b]]; if (p < 0 === q < 0) continue; const t = p / (p - q); sx += (c & 1) + (b === 1 ? t : 0); sy += (c >> 1 & 1) + (b === 2 ? t : 0); sz += (c >> 2 & 1) + (b === 4 ? t : 0); n++; }
      let X = B[0] + (x + sx / n) * cell, Y = B[1] + (y + sy / n) * cell, Z = B[2] + (z + sz / n) * cell; const q = this.slope(X, Y, Z), s = max(-cell, min(cell, q[3] / max(0.5, q[4]))); X -= q[0] * s; Y -= q[1] * s; Z -= q[2] * s; this.paint(X, Y, Z, mix, col);      // a last small step puts the point exactly on the skin
      if (fur) { const [deep, fine, long] = fur, h = deep * (bumps(X * fine, Y * fine / long, Z * fine) * 0.7 + bumps(X * fine * 2.3, Y * fine * 2 / long, Z * fine * 2.3) * 0.4); X += q[0] * h; Y += q[1] * h; Z += q[2] * h; }
      at[i] = pos.length / 3; pos.push(X, Y, Z); const r = fur || this.slope(X, Y, Z); nor.push(r[0], r[1], r[2]);
    }
    const quad = (a, b, c, d, turn) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (turn) index.push(a, c, b, a, d, c); else index.push(a, b, c, a, c, d); };
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const i = x + nx * (y + ny * z), p = D[i] < 0; if (p !== D[i + 1] < 0) quad(at[i - nx - nx * ny], at[i - nx * ny], at[i], at[i - nx], !p); if (p !== D[i + nx] < 0) quad(at[i - 1 - nx * ny], at[i - 1], at[i], at[i - nx * ny], !p); if (p !== D[i + nx * ny] < 0) quad(at[i - 1 - nx], at[i - nx], at[i], at[i - 1], !p); }
    this.boxes = null; return put(g, pos, index, col, soft, fur ? null : nor);
  }
}
const melt = (a, b, k) => { const h = k - abs(a - b); return h > 0 ? min(a, b) - h * h / (4 * k) : min(a, b); };
export function curve(pts, n) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))); return Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n).toArray()); }

// A sheet with a front and a back: at(u, v) says where it is, for u (round) and v (down) from 0 to 1. round: the two sides join up.
export function sheet(g, at, color, { nu = 40, nv = 10, round = false, thick = 0.02, soft = 1, paint } = {}) {
  if (detail.k < 1.4) { nu = Math.ceil(nu * 0.7); nv = Math.ceil(nv * 0.8); } const W = round ? nu : nu + 1, P = [], index = [], col = [], c = new T.Color(color), q = new T.Color(); for (let j = 0; j <= nv; j++) for (let i = 0; i < W; i++) P.push(at(i / nu, j / nv));
  const o = new T.BufferGeometry(), flat = []; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * W + i, b = j * W + (i + 1) % W; flat.push(a, a + W, b, b, a + W, b + W); } o.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3)); o.setIndex(flat); o.computeVertexNormals(); const N = o.attributes.normal, n = P.length, pos = [];
  for (const k of [0, 1]) P.forEach((p, i) => { pos.push(p[0] - N.getX(i) * thick * k, p[1] - N.getY(i) * thick * k, p[2] - N.getZ(i) * thick * k); q.copy(c); if (paint) { const z = paint(i % W / nu, floor(i / W) / nv); if (z !== undefined) q.set(z); } col.push(q.r, q.g, q.b); }); index.push(...flat); for (let i = 0; i < flat.length; i += 3) index.push(flat[i] + n, flat[i + 2] + n, flat[i + 1] + n);
  const edge = (a, b) => index.push(a, a + n, b, b, a + n, b + n); for (let i = 0; i < nu; i++) { const k = (i + 1) % W; edge(k, i); edge(nv * W + i, nv * W + k); } if (!round) for (let j = 0; j < nv; j++) { edge(j * W, (j + 1) * W); edge((j + 1) * W + nu, j * W + nu); }
  o.dispose(); return put(g, pos, index, col, soft);
}
// Cloth that hangs around somebody: rows of [height, how wide], with folds that get deeper towards the bottom.
export function skirt(g, rows, color, { sx = 1, sz = 1, at = [0, 0, 0], folds = 9, deep = 0.03, from = 0, to = 2 * PI, ...o } = {}) {
  const P = curve(rows.map(([y, r]) => [r, y, 0]), 24), full = to - from > 6.2; return sheet(g, (u, v) => { const [r, y] = P[Math.round(v * 24)], a = from + (to - from) * u, R = r + deep * v * (sin(a * folds + 2 * sin(a * 2)) * 0.7 + sin(a * folds * 2 + 1) * 0.3); return [at[0] + sin(a) * R * sx, at[1] + y, at[2] + cos(a) * R * sz]; }, color, { nu: folds * 8, nv: 12, round: full, ...o });
}
// A strap that lies on the clay. The ring is flat, goes through "at", and looks towards "up".
export function band(g, clay, at, up, wide, color, { out = 0.012, thick = 0.02, soft = 0, n = 48, ...o } = {}) {
  const U = new T.Vector3(...up).normalize(), A = new T.Vector3(0, 0, 1); if (abs(U.z) > 0.9) A.set(0, 1, 0); A.addScaledVector(U, -A.dot(U)).normalize(); const B = new T.Vector3().crossVectors(U, A), ring = [];
  for (const k of [0.5, 0, -0.5]) ring.push(Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, d = A.clone().multiplyScalar(cos(a)).addScaledVector(B, sin(a)), c = new T.Vector3(...at).addScaledVector(U, k * wide), s = c.clone().addScaledVector(d, 1.3); return clay.hit(s.toArray(), d.negate().toArray(), out + thick); }));
  return sheet(g, (u, v) => ring[Math.round(v * 2)][Math.round(u * n) % n], color, { nu: n, nv: 2, round: true, thick, soft, ...o });
}
