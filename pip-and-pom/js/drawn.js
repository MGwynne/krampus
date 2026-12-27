// ---------------------------------------------------------------------------
// drawn.js: your own drawings, in the game! Take a photo of a drawing, and it is cut out like a paper doll.
//   cutOut(photo, { cut, zoom, whole })   finds the paper, and keeps only what is drawn on it
//   sheet(id)                             the paper doll. It always turns to look at you, because paper has no side
//   easel(id)                             the drawing in a golden frame, for the house and the castle
// A drawing is a small picture (about 15 kB) and a mask: which bits are paper doll, and which bits were cut away.
// Everything happens on this device, and nothing is ever sent anywhere. It is in "Save to a file".
// ---------------------------------------------------------------------------
import { get, json, put } from './store.js';
import * as T from '../../game/lib/three.module.js';
import { add } from '../../game/js/models.js';
import { melt } from './build.js';
import { drawnBy } from './makers.js';

export const KEY = 'pip-and-pom-drawings', MOST = 12, HUNG = 6;
const PIC = 224, CELLS = 56, B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', GOOD = d => /^d[a-z0-9]+$/.test(d?.id) && /^data:image\/jpeg;base64,[\w+/=]+$/.test(d.pic) && d.pic.length < 90000 && d.w > 0 && d.w <= CELLS && d.h > 0 && d.h <= CELLS && typeof d.mask === 'string' && d.mask.length === Math.ceil(d.w * d.h / 6);
export const cleanDrawings = L => (Array.isArray(L) ? L.filter(GOOD).map(d => ({ id: d.id, name: String(d.name || 'My drawing').slice(0, 18), pic: d.pic, w: Math.round(d.w), h: Math.round(d.h), mask: d.mask, hung: !!d.hung })) : []);
let list = null; const born = new Map(), binned = new Set();
export const drawings = () => { if (!list) { list = cleanDrawings(json(get(KEY))); } return list; };
export const drawing = id => drawings().find(d => d.id === id);
export const keepDrawings = () => put(KEY, JSON.stringify(drawings()));
export const hungUp = () => drawings().filter(d => d.hung).slice(0, HUNG);
export function addDrawing(d) { const L = drawings(); for (const q of cleanDrawings(json(get(KEY)))) if (!L.some(o => o.id === q.id) && !binned.has(q.id)) L.push(q); const n = { ...d, id: d.id || 'd' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36), hung: L.filter(q => q.hung).length < HUNG }; L.push(n); if (!keepDrawings()) { L.pop(); return null; } return n; }
export function dropDrawing(id) { binned.add(id); list = drawings().filter(d => d.id !== id); keepDrawings(); const b = born.get(id); if (b) { b.geo.dispose(); b.map.dispose(); b.mat.dispose(); born.delete(id); } }
// Drawings that came along in a file from somebody else. The ones we have already stay as they are.
export function meetDrawings(L) { for (const d of cleanDrawings(L)) if (!drawing(d.id) && drawings().length < MOST * 2) addDrawing(d); }

// ------------------------------------------------------------- cutting out ---
// 1. The paper is what is light nearby (a photo always has shadows, so "white" is not the same everywhere).
// 2. Ink is what is different from the paper around it.
// 3. Pour water in from the edges. Everything the water cannot reach is inside the drawing, so white tummies stay white.
// 4. Throw away what touches the edge (the table, a thumb), and little specks.
export function cutOut(photo, { cut = 5, zoom = 0, whole = false } = {}) {
  const pw = photo.naturalWidth || photo.width, ph = photo.naturalHeight || photo.height, part = 1 - zoom * 0.07, sw = pw * part, sh = ph * part, k = PIC / Math.max(sw, sh), W = Math.max(8, Math.round(sw * k)), H = Math.max(8, Math.round(sh * k)), c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(photo, (pw - sw) / 2, (ph - sh) / 2, sw, sh, 0, 0, W, H); const img = x.getImageData(0, 0, W, H), D = img.data, N = W * H;
  const B = 20, bw = Math.ceil(W / B), bh = Math.ceil(H / B), paper = Array.from({ length: bw * bh }, (_, i) => { const L = []; for (let v = (Math.floor(i / bw) - 1) * B; v < (Math.floor(i / bw) + 2) * B; v += 2) for (let u = (i % bw - 1) * B; u < (i % bw + 2) * B; u += 2) if (u >= 0 && v >= 0 && u < W && v < H) { const o = (v * W + u) * 4; L.push([D[o] + D[o + 1] + D[o + 2], D[o], D[o + 1], D[o + 2]]); } L.sort((a, b) => a[0] - b[0]); return L[Math.floor(L.length * 0.85)]; });
  const lit = [...paper].map(q => q[0]).sort((a, b) => a - b), usual = lit[Math.floor(lit.length * 0.75)]; for (let i = 0; i < paper.length; i++) if (paper[i][0] < usual * 0.62) paper[i] = null; const ok = paper.filter(Boolean), mean = [0, 1, 2, 3].map(j => ok.reduce((s, q) => s + q[j], 0) / ok.length);
  const near = (u, v, j) => { const a = Math.max(0, Math.min(bw - 1, u / B - 0.5)), b = Math.max(0, Math.min(bh - 1, v / B - 0.5)), i = Math.floor(a), q = Math.floor(b), f = a - i, g = b - q, at = (m, n) => (paper[Math.min(bh - 1, n) * bw + Math.min(bw - 1, m)] || mean)[j]; return (at(i, q) * (1 - f) + at(i + 1, q) * f) * (1 - g) + (at(i, q + 1) * (1 - f) + at(i + 1, q + 1) * f) * g; };
  const ink = new Uint8Array(N), least = 12 + cut * 6; for (let i = 0; i < N; i++) { const u = i % W, v = Math.floor(i / W), o = i * 4, P = [near(u, v, 1), near(u, v, 2), near(u, v, 3)], R = D[o] / P[0], G = D[o + 1] / P[1], Z = D[o + 2] / P[2]; D[o] = Math.min(255, R * 250); D[o + 1] = Math.min(255, G * 250); D[o + 2] = Math.min(255, Z * 250); ink[i] = !whole && 255 * (Math.max(0, 1 - (R + G + Z) / 3) + 1.1 * (Math.max(R, G, Z) - Math.min(R, G, Z))) > least ? 1 : 0; }
  const grow = (m, r) => { let a = m; for (let q = 0; q < r; q++) { const b = a.slice(); for (let i = 0; i < N; i++) if (!a[i]) { const u = i % W; if ((u > 0 && a[i - 1]) || (u < W - 1 && a[i + 1]) || (i >= W && a[i - W]) || (i < N - W && a[i + W])) b[i] = 1; } a = b; } return a; }, not = m => m.map(q => (q ? 0 : 1));
  // All the pieces: which cells belong together, how big they are, and do they touch the edge?
  const pieces = m => { const of = new Int32Array(N).fill(-1), L = [], todo = []; for (let s = 0; s < N; s++) { if (!m[s] || of[s] >= 0) continue; const p = { n: 0, edge: 0 }; L.push(p); of[s] = L.length - 1; todo.push(s); while (todo.length) { const i = todo.pop(), u = i % W; p.n++; if (u === 0 || u === W - 1 || i < W || i >= N - W) p.edge++; for (const j of [u > 0 ? i - 1 : -1, u < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && m[j] && of[j] < 0) { of[j] = L.length - 1; todo.push(j); } } } return { of, L }; };
  let keep = new Uint8Array(N); if (whole) keep.fill(1); else {
    // The table, or a thumb: ink that touches the edge is outside too. But if that leaves nothing at all, the drawing itself goes up to the edge.
    const shut = grow(ink, 2), S = pieces(shut), find = strict => { const open = not(shut); if (strict) for (let i = 0; i < N; i++) if (S.of[i] >= 0 && S.L[S.of[i]].edge) open[i] = 1; const out = pieces(open), wet = new Uint8Array(N); for (let i = 0; i < N; i++) if (out.of[i] >= 0 && out.L[out.of[i]].edge) wet[i] = 1; const P = pieces(not(grow(wet, 2))); return { P, big: Math.max(0, ...P.L.map(p => p.n)) }; };
    let { P, big } = find(true); if (big < N * 0.004) ({ P, big } = find(false)); if (big < N * 0.004) return null;
    for (let i = 0; i < N; i++) if (P.of[i] >= 0) { const p = P.L[P.of[i]]; if (p.n > big * 0.04) keep[i] = 1; } keep = grow(keep, 4);
  }
  let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let i = 0; i < N; i++) { const u = i % W, v = Math.floor(i / W); if (keep[i]) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); } else { D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = 255; } }
  x.putImageData(img, 0, 0); const cw = x1 - x0 + 1, ch = y1 - y0 + 1, s = CELLS / Math.max(cw, ch), w = Math.max(1, Math.round(cw * s)), h = Math.max(1, Math.round(ch * s)), bits = Array.from({ length: w * h }, (_, i) => { const u = Math.floor(x0 + (i % w + 0.5) / w * cw), v = Math.floor(y0 + (Math.floor(i / w) + 0.5) / h * ch); return keep[v * W + u]; }); let mask = ''; for (let i = 0; i < bits.length; i += 6) { let n = 0; for (let j = 0; j < 6; j++) n = n * 2 + (bits[i + j] ? 1 : 0); mask += B64[n]; }
  const small = Object.assign(document.createElement('canvas'), { width: cw, height: ch }); small.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch); return { pic: small.toDataURL('image/jpeg', 0.82), w, h, mask };
}

// ----------------------------------------------------------- the paper doll ---
const TALL = 1.35, WIDE = 1.5, THICK = 0.05, spot = new T.Vector3(), eye = new T.Vector3(), size = new T.Vector3(), turn = new T.Quaternion(), way = new T.Euler(0, 0, 0, 'YXZ'), hears = new Set();
export const whenDrawn = fn => { hears.add(fn); };                             // a picture takes a moment to open
function body(id) {
  if (born.has(id)) return born.get(id); const d = drawing(id); if (!d) return null; const { w, h, mask } = d, on = (u, v) => { if (u < 0 || v < 0 || u >= w || v >= h) return 0; const i = v * w + u; return B64.indexOf(mask[Math.floor(i / 6)]) >> (5 - i % 6) & 1; }, s = Math.min(TALL / h, WIDE / w), pos = [], nor = [], uv = [], X = u => (u - w / 2) * s, Y = v => (h - v) * s, Z = THICK / 2;
  const quad = (P, n, t) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...P[i]); nor.push(...n); uv.push(...t[i]); } };
  // One long piece for each row, and white edges all the way round: it is made of cardboard.
  for (let v = 0; v < h; v++) for (let u = 0; u < w; u++) {
    if (on(u, v) && !on(u - 1, v)) { let e = u; while (on(e, v)) e++; const [a, b, t, l] = [X(u), X(e), Y(v), Y(v + 1)], U = [u / w, e / w], V = [1 - v / h, 1 - (v + 1) / h]; quad([[a, l, Z], [b, l, Z], [b, t, Z], [a, t, Z]], [0, 0, 1], [[U[0], V[1]], [U[1], V[1]], [U[1], V[0]], [U[0], V[0]]]); quad([[b, l, -Z], [a, l, -Z], [a, t, -Z], [b, t, -Z]], [0, 0, -1], [[U[1], V[1]], [U[0], V[1]], [U[0], V[0]], [U[1], V[0]]]); }
    if (!on(u, v)) continue; const [a, b, t, l] = [X(u), X(u + 1), Y(v), Y(v + 1)], q = [(u + 0.5) / w, 1 - (v + 0.5) / h], Q = [q, q, q, q]; if (!on(u - 1, v)) quad([[a, l, -Z], [a, l, Z], [a, t, Z], [a, t, -Z]], [-1, 0, 0], Q); if (!on(u + 1, v)) quad([[b, l, Z], [b, l, -Z], [b, t, -Z], [b, t, Z]], [1, 0, 0], Q); if (!on(u, v - 1)) quad([[a, t, Z], [b, t, Z], [b, t, -Z], [a, t, -Z]], [0, 1, 0], Q); if (!on(u, v + 1)) quad([[a, l, -Z], [b, l, -Z], [b, l, Z], [a, l, Z]], [0, -1, 0], Q);
  }
  const geo = new T.BufferGeometry(), n = pos.length / 3; geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  const img = new Image(), map = new T.Texture(img); map.colorSpace = T.SRGBColorSpace; img.onload = () => { map.needsUpdate = true; hears.forEach(fn => fn(id)); }; img.src = d.pic; const mat = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.9, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.28 }), b = { geo, mat, map, w: w * s, h: h * s }; born.set(id, b); return b;
}
// Just before it is drawn, it turns round to whoever is looking. With two players, that is once for each of them.
function lookAtMe(camera) {
  const m = this.matrixWorld, up = this.parent, d = this.userData; spot.setFromMatrixPosition(m); eye.setFromMatrixPosition(camera.matrixWorld); size.setFromMatrixScale(m); const now = performance.now(), gone = Math.hypot(spot.x - (d.x ?? spot.x), spot.z - (d.z ?? spot.z)); if (gone > 0.002) d.walks = now + 160; d.x = spot.x; d.z = spot.z;
  way.set(-0.16 + Math.max(-0.7, Math.min(0.7, up?.rotation.x || 0)) * 0.8, Math.atan2(eye.x - spot.x, eye.z - spot.z), d.walks > now ? Math.sin(now / 85) * 0.11 : Math.sin(now / 500) * 0.025); m.compose(spot, turn.setFromEuler(way), size);
}
export function sheet(id) { const b = body(id); if (!b) return null; const m = new T.Mesh(b.geo, b.mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.onBeforeRender = function (r, s, c) { lookAtMe.call(this, c); }; m.onBeforeShadow = function (r, o, c) { lookAtMe.call(this, c); }; return m; }
drawnBy({ sheet, size: id => body(id) });                                      // from now on makers.js can make monsters out of them

// -------------------------------------------------------------- on the wall ---
export function easel(id) {
  const d = drawing(id), b = body(id); if (!b) return null; const g = new T.Group(), s = Math.min(1.15 / b.h, 1.35 / b.w), w = b.w * s + 0.2, h = b.h * s + 0.2; add(g, 'raw', [w, h, 0.05], 0xfffdf6, [0, 0.62 + h / 2, 0]); for (const k of [-1, 1]) { add(g, 'raw', [0.1, h + 0.2, 0.12], 0xffc93c, [k * (w / 2 + 0.05), 0.62 + h / 2, 0.02]); add(g, 'raw', [w + 0.2, 0.1, 0.12], 0xffc93c, [0, 0.62 + h / 2 + k * (h / 2 + 0.05), 0.02]); add(g, 'raw', [0.07, 1.5, 0.07], 0x8a5a34, [k * 0.4, 0.65, -0.12], { rot: [0.12, 0, k * 0.12] }); } melt(g);
  const m = new T.Mesh(b.geo, b.mat); m.scale.set(s, s, 0.3); m.position.set(0, 0.72, 0.05); g.add(m); g.userData.name = d.name; return g;
}
// The pictures you hung up, in a row, in the house or in the castle.
export function gallery(home, spots) {
  const { game: g } = home; hungUp().slice(0, spots.length).forEach((d, i) => { const [x, z] = spots[i], o = easel(d.id); if (!o) return; o.position.set(x, 0, z); o.rotation.x = -0.12; g.scene.add(o); g.extras.push(o); g.world.bumpers.push({ x, z, r: 0.5 }); g.addThing({ x, z: z + 0.5, range: 1.3, label: () => `🖼️ ${d.name}`, use: p => { p.cheer = 1; g.fx.burst(x, 1.4, z + 0.3, { n: 30, colors: [0xffc93c, 0xff5fa8, 0x4da6ff, 0x4be07a], speed: 3, up: 4 }); g.hud.toast(p.i, ['A real masterpiece! Drawn by YOU.', 'Everybody in the museum wants this one.', 'It looks at you wherever you go.', 'Santa said "Ooooh!"'][Math.floor(Math.random() * 4)], 3.5); } }); });
}
