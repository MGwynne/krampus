// ---------------------------------------------------------------------------
// models.js: builds every character from simple shapes (no model files).
// Each builder returns { root, p } where p holds the parts that animate:
//   body, head, armL, armR, legL, legR, and extras such as wings or a crown.
// All characters are built facing +z (towards the camera).
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { RoundedBoxGeometry } from '../lib/RoundedBoxGeometry.js';

// Shapes and colours are shared, so making more characters stays cheap.
const cache = new Map();
export const detail = { k: 1, men: null };                         // more than 1: rounder shapes, for High res in Pip & Pom
const many = n => (n < 8 ? n : Math.round(n * detail.k));
const memo = (key, make) => { let v = cache.get(key); if (!v) cache.set(key, v = make()); return v; };

const SHAPES = {
  raw: (w, h, d) => new T.BoxGeometry(w, h, d),
  box: (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 2, r ?? Math.min(w, h, d) * 0.22),
  sph: (r, n = 16) => new T.SphereGeometry(r, many(n), Math.ceil(many(n) * 0.7)),
  dome: (r, a = Math.PI / 2) => new T.SphereGeometry(r, many(18), many(10), 0, Math.PI * 2, 0, a),
  cyl: (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, many(n)),
  cone: (r, h, n = 14) => new T.ConeGeometry(r, h, many(n)),
  cap: (r, l) => new T.CapsuleGeometry(r, l, 4, many(10)),
  tor: (r, t, a = Math.PI * 2) => new T.TorusGeometry(r, t, many(8), many(20), a),
  gem: (r, d = 0) => new T.IcosahedronGeometry(r, d),
};

// Cartoon shading: only three brightness steps, like a drawing.
const steps = () => memo('steps', () => {
  const t = new T.DataTexture(new Uint8Array([150, 205, 255]), 3, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t;
});
// A dark outline: the same shape, slightly fatter, drawn inside out.
export const ink = () => memo('ink', () => {
  const m = new T.MeshBasicMaterial({ color: 0x1b1024, side: T.BackSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.022;'); };
  return m;
});
export function outline(root) {
  const list = []; root.traverse(m => { if (m.isMesh && !m.material.transparent && !m.userData.outline && !m.children.some(c => c.userData.outline)) list.push(m); });
  for (const m of list) { const o = new T.Mesh(m.geometry, ink()); o.userData.outline = true; m.add(o); }
  return root;
}

export function mat(color, glow = 0, opacity = 1) {
  return memo(`m${color}|${glow}|${opacity}`, () => {
    const m = new T.MeshToonMaterial({ color, gradientMap: steps() });
    if (glow) { m.emissive = new T.Color(color); m.emissiveIntensity = glow; }
    if (opacity < 1) { m.transparent = true; m.opacity = opacity; }
    return m;
  });
}

// add(parent, 'box', [w,h,d], colour, [x,y,z], { rot, scale, glow, opacity })
export function add(parent, shape, args, color, pos = [0, 0, 0], o = {}) {
  const geo = memo(shape + args.join() + (detail.k > 1 ? '|' + detail.k : ''), () => SHAPES[shape](...args));
  const m = new T.Mesh(geo, mat(color, o.glow, o.opacity));
  m.position.set(...pos);
  if (o.rot) m.rotation.set(...o.rot);
  if (o.scale) m.scale.set(...o.scale);
  m.castShadow = !o.glow && !o.opacity;
  m.receiveShadow = !o.glow;
  if (o.glow === 1.01) m.userData.bulb = true;      // tiny fairy lights get no outline
  parent.add(m);
  return m;
}
export function pivot(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g;
}

// Where does something shine, how big is it, and in which colour? [x, y, z, size, colour]. For the soft light around it (pip-and-pom/js/fine.js).
const middle = new T.Vector3();
export function spotOf(mesh, m) { const g = mesh.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); middle.copy(g.boundingSphere.center).applyMatrix4(m); return [middle.x, middle.y, middle.z, g.boundingSphere.radius * m.getMaxScaleOnAxis(), mesh.material.color.getHex()]; }

// Joins all shapes of the same colour into one, so a whole room draws quickly.
export function bake(group) {
  group.updateMatrixWorld(true);
  const inv = group.matrixWorld.clone().invert();
  const byMat = new Map();
  group.traverse(m => {
    if (!m.isMesh || m.userData.outline) return;
    const key = m.material.uuid + m.castShadow, bulb = m.userData.bulb;
    if (!byMat.has(key)) byMat.set(key, { material: m.material, cast: m.castShadow, bulb, list: [] });
    byMat.get(key).list.push(m);
  });
  const out = new T.Group();
  for (const { material, cast, bulb, list } of byMat.values()) {
    const parts = list.map(m => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      return g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    });
    const geo = new T.BufferGeometry();
    for (const name of ['position', 'normal']) {
      const total = parts.reduce((n, g) => n + g.attributes[name].array.length, 0);
      const arr = new Float32Array(total);
      let at = 0;
      for (const g of parts) { arr.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
      geo.setAttribute(name, new T.BufferAttribute(arr, 3));
    }
    parts.forEach(g => g.dispose());
    if (material.emissiveIntensity >= 0.7 && material.emissive?.getHex()) geo.userData.spots = list.map(m => spotOf(m, new T.Matrix4().multiplyMatrices(inv, m.matrixWorld)));
    if (material.map) {                          // wrap the picture round the blocks, 2 tiles per copy
      const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) {
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
        uv[i * 2] = (ax > ay && ax > az ? p.getZ(i) : p.getX(i)) / 2;
        uv[i * 2 + 1] = (ay >= ax && ay >= az ? p.getZ(i) : p.getY(i)) / 2;
      }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    }
    const mesh = new T.Mesh(geo, material);
    mesh.castShadow = cast; mesh.receiveShadow = true;
    out.add(mesh);
    if (!bulb && !material.transparent && !material.map) { const o = new T.Mesh(geo, ink()); o.userData.outline = true; mesh.add(o); }
  }
  out.userData.dispose = () => out.children.forEach(m => m.geometry.dispose());
  return out;
}

const start = () => { const root = new T.Group(); return { root, p: { body: pivot(root) } }; };

function eyes(parent, y, z, gap, r, white = 0xffffff, pupil = 0x1a1016, glow = 0) {
  for (const s of [-1, 1]) {
    add(parent, 'sph', [r, 12], white, [s * gap, y, z], { glow });
    add(parent, 'sph', [r * 0.55, 10], pupil, [s * gap * 0.94, y, z + r * 0.62], { glow: glow && 0.01 });
  }
}
function brows(parent, y, z, gap, len, color, tilt = 0.45) {
  for (const s of [-1, 1]) add(parent, 'box', [len, len * 0.28, len * 0.3], color, [s * gap, y, z], { rot: [0, 0, -s * tilt] });
}

// A striped candy cane lying along +z, with its handle at the origin.
export function candyCane(len = 0.8, r = 0.055, c1 = 0xe8203a, c2 = 0xffffff) {
  const g = new T.Group(), n = Math.round(len / (r * 1.7));
  for (let i = 0; i < n; i++) add(g, 'cyl', [r, r, len / n + 0.004, 10], i % 2 ? c1 : c2, [0, 0, (i + 0.5) * len / n], { rot: [Math.PI / 2, 0, 0] });
  const R = r * 2.6, k = 6;
  for (let i = 0; i < k; i++) {
    const a = (i + 0.5) / k * Math.PI;
    add(g, 'cyl', [r, r, R * Math.PI / k + r * 0.55, 10], (i + n) % 2 ? c1 : c2, [0, R - Math.cos(a) * R, len + Math.sin(a) * R], { rot: [Math.PI / 2 - a, 0, 0] });
  }
  return g;
}

// ------------------------------------------------------------------ hero ---
export function elf(golden = false) {
  const { root, p } = start();
  const GREEN = 0x1fa34a, DARK = 0x0d6b33, LEATHER = 0x7a4a24, SKIN = 0xffd2ad, GOLD = 0xffc93c, RED = 0xe2273b, HAT = golden ? GOLD : GREEN;
  for (const s of [-1, 1]) {
    const leg = pivot(p.body, s * 0.12, 0.34, 0);
    add(leg, 'cyl', [0.075, 0.075, 0.12], 0xffffff, [0, -0.06, 0]);
    add(leg, 'cyl', [0.077, 0.077, 0.08], RED, [0, -0.14, 0]);
    add(leg, 'box', [0.17, 0.13, 0.26], LEATHER, [0, -0.26, 0.03]);
    add(leg, 'sph', [0.055, 10], LEATHER, [0, -0.22, 0.18]);
    add(leg, 'sph', [0.04, 8], GOLD, [0, -0.17, 0.22]);
    p[s < 0 ? 'legL' : 'legR'] = leg;
  }
  add(p.body, 'cyl', [0.19, 0.3, 0.4], GREEN, [0, 0.52, 0]);
  add(p.body, 'cyl', [0.31, 0.31, 0.05], 0xffffff, [0, 0.34, 0]);
  add(p.body, 'cyl', [0.255, 0.265, 0.075], LEATHER, [0, 0.5, 0]);
  add(p.body, 'box', [0.11, 0.1, 0.04], GOLD, [0, 0.5, 0.265]);
  add(p.body, 'box', [0.09, 0.42, 0.05], LEATHER, [0.02, 0.6, 0.2], { rot: [-0.25, 0, 0.75] });
  p.cape = pivot(p.body, 0, 0.72, -0.12);
  add(p.cape, 'box', [0.46, 0.5, 0.05], RED, [0, -0.23, -0.2], { rot: [0.3, 0, 0] });
  add(p.body, 'tor', [0.17, 0.065], RED, [0, 0.73, 0.01], { rot: [Math.PI / 2, 0, 0] });

  p.head = pivot(p.body, 0, 0.98, 0.02);
  add(p.head, 'sph', [0.29, 20], SKIN, [0, 0, 0], { scale: [1, 0.94, 0.96] });
  for (const s of [-1, 1]) add(p.head, 'cone', [0.075, 0.32, 10], SKIN, [s * 0.38, 0.02, 0], { rot: [0, 0, -s * 1.35], scale: [1, 1, 0.55] });
  eyes(p.head, 0.02, 0.245, 0.105, 0.062);
  brows(p.head, 0.12, 0.26, 0.11, 0.1, 0x6b3a1e, -0.25);
  add(p.head, 'sph', [0.045, 10], 0xffb08a, [0, -0.045, 0.285]);
  add(p.head, 'box', [0.1, 0.022, 0.02], 0x9c3b2f, [0.02, -0.125, 0.255], { rot: [0, 0, 0.18] });
  for (const s of [-1, 1]) add(p.head, 'sph', [0.045, 8], 0xff9c8c, [s * 0.18, -0.07, 0.2]);
  // hood: brim, crown and a droopy tail with a bell
  add(p.head, 'dome', [0.335, 1.75], HAT, [0, 0.03, -0.03], { rot: [-0.42, 0, 0], glow: golden ? 0.25 : 0 });
  add(p.head, 'tor', [0.3, 0.045], RED, [0, 0.1, 0.02], { rot: [Math.PI / 2 - 0.42, 0, 0] });
  add(p.head, 'cone', [0.2, 0.38], HAT, [0, 0.38, -0.14], { rot: [-0.6, 0, 0], glow: golden ? 0.25 : 0 });
  p.tail = pivot(p.head, 0, 0.52, -0.25);
  add(p.tail, 'cone', [0.085, 0.28], golden ? 0xe09a1c : DARK, [0, -0.02, -0.1], { rot: [-2.1, 0, 0] });
  add(p.tail, 'sph', [0.07, 12], GOLD, [0, -0.11, -0.23], { glow: 0.35 });

  for (const s of [-1, 1]) {
    const arm = pivot(p.body, s * 0.23, 0.68, 0);
    add(arm, 'cap', [0.065, 0.16], GREEN, [s * 0.02, -0.12, 0]);
    add(arm, 'cyl', [0.08, 0.08, 0.05], 0xffffff, [s * 0.02, -0.23, 0]);
    add(arm, 'sph', [0.075, 10], LEATHER, [s * 0.02, -0.29, 0]);
    p[s < 0 ? 'armR' : 'armL'] = arm;   // facing +z, his right hand is at -x
  }
  p.sword = pivot(p.armR, -0.02, -0.29, 0);
  p.sword.add(candyCane(0.72, 0.055));
  p.sword.rotation.x = -0.9;
  return { root, p };
}

// --------------------------------------------------------------- enemies ---
function gingerbread(scale = 1, king = false) {
  const { root, p } = start();
  const DOUGH = 0xc67a35, ICING = 0xfff6e8, RED = 0xe2273b, GREEN = 0x2fae55;
  for (const s of [-1, 1]) {
    const leg = pivot(p.body, s * 0.14, 0.3, 0);
    add(leg, 'cap', [0.11, 0.14], DOUGH, [0, -0.12, 0]);
    add(leg, 'tor', [0.1, 0.02], ICING, [0, -0.16, 0], { rot: [Math.PI / 2, 0, 0] });
    p[s < 0 ? 'legL' : 'legR'] = leg;
    const arm = pivot(p.body, s * 0.26, 0.62, 0);
    add(arm, 'cap', [0.09, 0.2], DOUGH, [s * 0.05, -0.12, 0], { rot: [0, 0, s * 0.35] });
    add(arm, 'tor', [0.085, 0.02], ICING, [s * 0.07, -0.19, 0], { rot: [Math.PI / 2, s * 0.35, 0] });
    p[s < 0 ? 'armR' : 'armL'] = arm;
  }
  add(p.body, 'box', [0.5, 0.48, 0.26, 0.12], DOUGH, [0, 0.52, 0]);
  add(p.body, 'sph', [0.05, 10], RED, [0, 0.62, 0.13]);
  add(p.body, 'sph', [0.05, 10], GREEN, [0, 0.47, 0.13]);
  p.head = pivot(p.body, 0, 0.98, 0);
  add(p.head, 'sph', [0.3, 20], DOUGH, [0, 0, 0], { scale: [1.05, 0.95, 0.7] });
  add(p.head, 'tor', [0.285, 0.022], ICING, [0, 0, 0.05], { scale: [1.03, 0.94, 1] });
  eyes(p.head, 0.05, 0.19, 0.11, 0.055, ICING);
  brows(p.head, 0.14, 0.2, 0.11, 0.12, ICING, king ? -0.4 : -0.45);
  add(p.head, 'tor', [0.1, 0.018, Math.PI], ICING, [0, -0.13, 0.2]);
  if (!king) {
    p.weapon = pivot(p.armR, -0.08, -0.26, 0);
    p.weapon.add(candyCane(0.42, 0.045, 0x2fae55));
    p.weapon.rotation.x = -0.6;
  } else {
    p.crown = pivot(p.head, 0, 0.26, 0);
    add(p.crown, 'cyl', [0.24, 0.21, 0.13], 0xffc93c, [0, 0, 0], { glow: 0.12 });
    add(p.crown, 'cyl', [0.2, 0.2, 0.03], 0x8a1026, [0, 0.07, 0]);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      add(p.crown, 'cone', [0.065, 0.17, 8], 0xffc93c, [Math.sin(a) * 0.2, 0.13, Math.cos(a) * 0.2], { glow: 0.12 });
      add(p.crown, 'sph', [0.04, 8], i % 2 ? RED : GREEN, [Math.sin(a) * 0.23, 0.01, Math.cos(a) * 0.23], { glow: 0.4 });
    }
    for (const s of [-1, 1]) {      // icing armour and big icing fists
      add(p.body, 'dome', [0.19], ICING, [s * 0.29, 0.66, 0]);
      add(p.body, 'sph', [0.04, 8], RED, [s * 0.29, 0.84, 0]);
      add(s < 0 ? p.armR : p.armL, 'sph', [0.17, 14], ICING, [s * 0.09, -0.32, 0]);
    }
    add(p.body, 'box', [0.52, 0.12, 0.29, 0.05], ICING, [0, 0.36, 0]);
    for (let i = -2; i <= 2; i++) add(p.body, 'sph', [0.06, 10], ICING, [i * 0.11, 0.29, 0.1]);
    p.cape = pivot(p.body, 0, 0.75, -0.14);
    add(p.cape, 'box', [0.72, 0.72, 0.06], 0xa3152b, [0, -0.32, -0.08], { rot: [0.2, 0, 0] });
    add(p.cape, 'box', [0.76, 0.1, 0.09], ICING, [0, -0.66, -0.15]);
  }
  p.body.scale.setScalar(scale);
  return { root, p };
}

function sprite() {
  const { root, p } = start();
  const CRUST = 0xd9984a, EDGE = 0xf0bd6e, FILL = 0x5a1f2b;
  p.body.position.y = 0.55;
  add(p.body, 'cyl', [0.33, 0.24, 0.26, 18], CRUST, [0, 0, 0]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(p.body, 'sph', [0.072, 8], EDGE, [Math.sin(a) * 0.32, 0.13, Math.cos(a) * 0.32]); }
  add(p.body, 'dome', [0.29], FILL, [0, 0.12, 0], { scale: [1, 0.45, 1] });
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(p.body, 'cone', [0.09, 0.24, 4], EDGE, [Math.sin(a) * 0.12, 0.27, Math.cos(a) * 0.12], { rot: [Math.cos(a) * 1.4, 0, -Math.sin(a) * 1.4], scale: [1, 1, 0.6] }); }
  p.head = pivot(p.body, 0, 0, 0.02);
  eyes(p.head, 0.02, 0.28, 0.11, 0.07);
  brows(p.head, 0.12, 0.33, 0.11, 0.11, 0x6b3a1e, -0.35);
  add(p.head, 'box', [0.12, 0.035, 0.03], FILL, [0, -0.08, 0.27]);
  for (const s of [-1, 1]) {
    const w = pivot(p.body, s * 0.24, 0.08, -0.1);
    add(w, 'sph', [0.2, 12], 0xbfeaff, [s * 0.24, 0.12, 0], { scale: [1.25, 0.12, 0.7], rot: [0, 0, s * 0.35], opacity: 0.75 });
    add(w, 'sph', [0.14, 12], 0xe6f8ff, [s * 0.18, 0.02, 0.12], { scale: [1.2, 0.12, 0.7], opacity: 0.75 });
    p[s < 0 ? 'wingL' : 'wingR'] = w;
    add(p.body, 'sph', [0.06, 10], EDGE, [s * 0.32, -0.08, 0.14]);
    add(p.body, 'sph', [0.055, 8], 0x2fae55, [s * 0.09, -0.2, 0.05], { scale: [1, 1, 1.6] });
  }
  add(p.body, 'sph', [0.05, 8], 0xe2273b, [0, 0.36, 0], { glow: 0.4 });
  return { root, p };
}

function nutcracker(general = false) {
  const { root, p } = start();
  const RED = general ? 0x24439c : 0xd1202f, WOOD = 0xf2c795, BLACK = 0x23202b, GOLD = 0xffc93c, WHITE = 0xffffff;
  for (const s of [-1, 1]) {
    const leg = pivot(p.body, s * 0.13, 0.42, 0);
    add(leg, 'cyl', [0.09, 0.09, 0.24], WHITE, [0, -0.1, 0]);
    add(leg, 'cyl', [0.1, 0.11, 0.2], BLACK, [0, -0.28, 0]);
    add(leg, 'box', [0.19, 0.1, 0.27], BLACK, [0, -0.36, 0.04]);
    p[s < 0 ? 'legL' : 'legR'] = leg;
    const arm = pivot(p.body, s * 0.29, 0.86, 0);
    add(arm, 'cyl', [0.075, 0.075, 0.34], RED, [s * 0.02, -0.16, 0]);
    add(arm, 'cyl', [0.085, 0.085, 0.05], GOLD, [s * 0.02, -0.29, 0]);
    add(arm, 'sph', [0.08, 10], WOOD, [s * 0.02, -0.37, 0]);
    add(p.body, 'dome', [0.13], GOLD, [s * 0.29, 0.86, 0], { scale: [1, 0.6, 1] });
    p[s < 0 ? 'armR' : 'armL'] = arm;
  }
  add(p.body, 'cyl', [0.24, 0.22, 0.5], RED, [0, 0.66, 0]);
  add(p.body, 'cyl', [0.235, 0.235, 0.07], BLACK, [0, 0.48, 0]);
  for (let i = 0; i < 3; i++) add(p.body, 'box', [0.26, 0.03, 0.03], GOLD, [0, 0.6 + i * 0.1, 0.225]);
  p.head = pivot(p.body, 0, 1.1, 0);
  add(p.head, 'cyl', [0.2, 0.2, 0.32, 18], WOOD);
  eyes(p.head, 0.06, 0.18, 0.085, 0.05);
  brows(p.head, 0.13, 0.2, 0.085, 0.1, BLACK, -0.3);
  add(p.head, 'cone', [0.035, 0.1, 8], 0xe89a6a, [0, 0.01, 0.23], { rot: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) add(p.head, 'cone', [0.035, 0.14, 8], BLACK, [s * 0.07, -0.045, 0.2], { rot: [0, 0, s * 1.75] });
  add(p.head, 'box', [0.17, 0.07, 0.03], WHITE, [0, -0.095, 0.19]);
  add(p.head, 'box', [0.16, 0.16, 0.06], WHITE, [0, -0.2, 0.15]);
  add(p.head, 'cyl', [0.21, 0.21, 0.14], WHITE, [0, -0.02, -0.03], { scale: [1.02, 1, 0.98] });
  p.hat = pivot(p.head, 0, 0.16, 0);
  add(p.hat, 'cyl', [0.23, 0.21, 0.36, 18], BLACK, [0, 0.17, 0]);
  add(p.hat, 'cyl', [0.24, 0.24, 0.05], GOLD, [0, 0.03, 0]);
  add(p.hat, 'sph', [0.07, 10], GOLD, [0, 0.2, 0.21], { scale: [1, 1, 0.5] });
  add(p.hat, 'cone', [0.055, 0.24, 8], general ? 0xe2273b : WHITE, [0, 0.45, 0.12]);
  p.weapon = pivot(p.armR, -0.02, -0.37, 0);
  if (general) {
    add(p.weapon, 'box', [0.12, 0.05, 0.95, 0.02], 0xb9793e, [0, 0, 0.6]);
    add(p.weapon, 'cone', [0.085, 0.2, 4], 0xb9793e, [0, 0, 1.16], { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 0.45] });
    add(p.weapon, 'box', [0.34, 0.08, 0.08], GOLD, [0, 0, 0.12]);
    p.crown = pivot(p.hat, 0, 0.36, 0);
    add(p.crown, 'cyl', [0.26, 0.22, 0.1], GOLD, [0, 0, 0], { glow: 0.15 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; add(p.crown, 'cone', [0.06, 0.15, 6], GOLD, [Math.sin(a) * 0.22, 0.1, Math.cos(a) * 0.22], { glow: 0.15 }); }
    add(p.body, 'box', [0.12, 0.62, 0.04], GOLD, [0, 0.67, 0.225], { rot: [0, 0, 0.7] });
    p.cape = pivot(p.body, 0, 0.88, -0.2);
    add(p.cape, 'box', [0.6, 0.76, 0.05], 0xa3152b, [0, -0.36, -0.06], { rot: [0.16, 0, 0] });
  } else {
    add(p.weapon, 'box', [0.05, 0.03, 0.55, 0.012], 0xdfe6ee, [0, 0, 0.34]);
    add(p.weapon, 'box', [0.18, 0.05, 0.05], GOLD, [0, 0, 0.07]);
  }
  p.weapon.rotation.x = -0.7;
  return { root, p };
}

function pudding(big = false) {
  const { root, p } = start();
  const CRUST = 0xd08a35, RIM = 0xe9ac52, DARK = 0x9a5a1e, GRAVY = 0x5d2f14;
  add(p.body, 'cyl', [0.44, 0.31, 0.36, 20], CRUST, [0, 0.19, 0]);
  p.lid = pivot(p.body, 0, 0.36, -0.3);          // the lid is really the top jaw
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * Math.PI * 2, r = 0.115 + 0.03 * Math.sin(i * 2.7);
    add(p.lid, 'sph', [Math.round(r * 100) / 100, 10], i % 3 ? RIM : CRUST, [Math.sin(a) * 0.39, 0.06 + 0.04 * Math.sin(i * 1.9), 0.3 + Math.cos(a) * 0.39]);
  }
  add(p.lid, 'cyl', [0.34, 0.34, 0.06, 18], DARK, [0, 0.03, 0.3]);
  add(p.lid, 'cyl', [0.29, 0.29, 0.05, 18], GRAVY, [0, 0.05, 0.3]);
  p.face = pivot(p.body);                        // hidden until it wakes up
  add(p.face, 'cyl', [0.4, 0.4, 0.05, 18], 0x3a0d14, [0, 0.38, 0]);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.32;
    add(p.face, 'cone', [0.05, 0.13, 6], 0xfff6e8, [Math.sin(a) * 0.38, 0.44, Math.cos(a) * 0.38]);
    add(p.lid, 'cone', [0.045, 0.11, 6], 0xfff6e8, [Math.sin(a) * 0.36, -0.04, 0.3 + Math.cos(a) * 0.36], { rot: [Math.PI, 0, 0] }).name = 'tooth';
  }
  p.tongue = add(p.face, 'sph', [0.15, 12], 0xe8536b, [0, 0.41, 0.3], { scale: [1, 0.35, 1.7] });
  p.eyesOpen = pivot(p.lid, 0, 0.2, 0.42);
  for (const s of [-1, 1]) {
    add(p.eyesOpen, 'sph', [0.12, 12], 0xffe95c, [s * 0.16, 0, 0], { glow: 0.35 });
    add(p.eyesOpen, 'sph', [0.06, 10], 0x1a1016, [s * 0.15, 0.03, 0.09]);
  }
  p.peek = pivot(p.body, 0, 0.31, 0.4);          // the hint: tiny blinking eyes
  for (const s of [-1, 1]) add(p.peek, 'sph', [0.062, 8], 0xffe95c, [s * 0.12, 0, 0.02], { glow: 0.9, scale: [1, 0.6, 0.6] });
  if (big) for (const s of [-1, 1]) add(p.lid, 'cone', [0.09, 0.3, 8], 0x2fae55, [s * 0.1, 0.16, 0.12], { rot: [0.3, 0, s * -0.8], scale: [1, 1, 0.35] });
  return { root, p };
}

function turkey(boss = false) {
  const { root, p } = start();
  const ROAST = boss ? 0x9c3f16 : 0xbd6224, DARK = boss ? 0x6e2409 : 0x8f4214, BONE = 0xfff0dc, GOLD = 0xe89a3c;
  for (const s of [-1, 1]) {
    const leg = pivot(p.body, s * 0.2, 0.34, 0.02);
    add(leg, 'cyl', [0.12, 0.06, 0.22], ROAST, [0, -0.06, 0]);
    add(leg, 'cyl', [0.04, 0.04, 0.18], BONE, [0, -0.2, 0]);
    for (const k of [-1, 0, 1]) add(leg, 'cap', [0.03, 0.1], GOLD, [k * 0.06, -0.31, 0.06], { rot: [Math.PI / 2, 0, -k * 0.5] });
    p[s < 0 ? 'legL' : 'legR'] = leg;
    const w = pivot(p.body, s * 0.36, 0.68, -0.02);
    add(w, 'sph', [0.2, 14], DARK, [s * 0.1, -0.04, 0], { scale: boss ? [1.5, 0.45, 1.5] : [0.7, 0.9, 1.4] });
    if (boss) for (let i = 0; i < 4; i++) add(w, 'cap', [0.055, 0.34], i % 2 ? 0xd9542b : 0xf0a03c, [s * (0.34 + i * 0.02), -0.04, -0.24 + i * 0.16], { rot: [0, s * (0.35 - i * 0.22), Math.PI / 2], scale: [1, 1, 0.5] });
    p[s < 0 ? 'wingL' : 'wingR'] = w;
  }
  add(p.body, 'sph', [0.44, 20], ROAST, [0, 0.6, -0.04], { scale: [1, 0.86, 1.1] });
  add(p.body, 'sph', [0.3, 16], GOLD, [0, 0.72, 0.1], { scale: [1, 0.72, 1] });
  for (let i = -2; i <= 2; i++) add(p.body, 'cap', [0.055, boss ? 0.42 : 0.24], [0xe2273b, 0xf0a03c, 0x2fae55, 0xf0a03c, 0xe2273b][i + 2], [i * 0.14, 0.92 - Math.abs(i) * 0.05, -0.44], { rot: [-0.45, 0, -i * 0.35], scale: [1.3, 1, 0.5] });
  p.head = pivot(p.body, 0, 0.94, 0.34);
  add(p.head, 'cyl', [0.09, 0.14, 0.3], ROAST, [0, -0.1, -0.04], { rot: [0.35, 0, 0] });
  add(p.head, 'sph', [0.19, 16], ROAST, [0, 0.1, 0.03]);
  eyes(p.head, 0.15, 0.17, 0.085, 0.065, boss ? 0xff3b1f : 0xffffff, 0x1a1016, boss ? 1.2 : 0);
  brows(p.head, 0.24, 0.19, 0.09, 0.12, DARK, -0.5);
  add(p.head, 'cone', [0.07, 0.2, 8], 0xffc93c, [0, 0.06, 0.27], { rot: [Math.PI / 2, 0, 0] });
  add(p.head, 'sph', [0.055, 10], 0xe2273b, [0.02, -0.06, 0.2], { scale: [0.8, 1.8, 0.8] });
  p.hat = pivot(p.head, 0, 0.27, 0);
  for (const s of [-1, 1]) { add(p.hat, 'cyl', [0.05, 0.05, 0.12], 0xffffff, [s * 0.06, 0.02, 0]); add(p.hat, 'sph', [0.055, 10], 0xffffff, [s * 0.06, 0.09, 0]); }
  return { root, p };
}

function gremlin(tiny = false) {
  const { root, p } = start();
  const LEAF = 0x5fae35, LIGHT = 0x9bd35a, DARK = 0x3b7d28;
  for (const s of [-1, 1]) {
    const leg = pivot(p.body, s * 0.12, 0.24, 0);
    add(leg, 'cap', [0.055, 0.12], DARK, [0, -0.1, 0]);
    add(leg, 'box', [0.13, 0.07, 0.22], DARK, [0, -0.2, 0.04]);
    p[s < 0 ? 'legL' : 'legR'] = leg;
    const arm = pivot(p.body, s * 0.28, 0.46, 0);
    add(arm, 'cap', [0.05, 0.2], DARK, [s * 0.03, -0.12, 0]);
    for (const k of [-1, 0, 1]) add(arm, 'cone', [0.025, 0.11, 6], 0xfff6e8, [s * 0.03 + k * 0.04, -0.3, 0.02], { rot: [Math.PI, 0, k * -0.3] });
    p[s < 0 ? 'armR' : 'armL'] = arm;
    add(p.body, 'cone', [0.1, 0.34, 8], LIGHT, [s * 0.36, 0.66, -0.02], { rot: [0, 0, -s * 1.1], scale: [1, 1, 0.4] });
  }
  add(p.body, 'sph', [0.33, 18], LEAF, [0, 0.52, 0]);
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 7; i++) {      // overlapping leaves
    const a = (i + ring * 0.5) / 7 * Math.PI * 2, t = 0.55 + ring * 0.42, r = 0.3;
    if (ring > 0 && Math.cos(a) > 0.55) continue;                          // leave room for the face
    add(p.body, 'sph', [0.17, 10], [LIGHT, LEAF, DARK][ring], [Math.sin(a) * Math.sin(t) * r, 0.53 + Math.cos(t) * r, Math.cos(a) * Math.sin(t) * r], { scale: [1, 1, 0.55], rot: [0, a, 0] });
  }
  add(p.body, 'cone', [0.09, 0.2, 8], LIGHT, [0, 0.92, 0], { rot: [0.3, 0, 0.2] });
  p.head = pivot(p.body, 0, 0.52, 0);
  eyes(p.head, 0.07, 0.29, 0.12, 0.085, 0xffe95c, 0x1a1016, 0.3);
  add(p.head, 'box', [0.24, 0.06, 0.04], 0x2a1220, [0, -0.09, 0.3]);
  for (const k of [-1.5, -0.5, 0.5, 1.5]) add(p.head, 'cone', [0.026, 0.06, 5], 0xffffff, [k * 0.055, -0.075, 0.325], { rot: [Math.PI, 0, 0] });
  if (tiny) p.body.scale.setScalar(0.55);
  return { root, p };
}

function krampus() {
  const { root, p } = start();
  const FUR = 0x3d2b38, FUR2 = 0x573d4f, SKIN = 0x9c4a45, HORN = 0xe9d9b8, IRON = 0xa9b2c2, RED = 0xc81e2e;
  for (const s of [-1, 1]) {
    const leg = pivot(p.body, s * 0.19, 0.52, 0);
    add(leg, 'cyl', [0.17, 0.12, 0.3], FUR, [0, -0.1, 0]);
    add(leg, 'cyl', [0.09, 0.12, 0.2], FUR2, [0, -0.3, -0.02]);
    add(leg, 'box', [0.2, 0.14, 0.26], 0x17131a, [0, -0.44, 0.04]);
    p[s < 0 ? 'legL' : 'legR'] = leg;
    const arm = pivot(p.body, s * 0.45, 1.16, 0);
    add(arm, 'sph', [0.2, 14], FUR2, [0, 0, 0]);
    add(arm, 'cap', [0.12, 0.3], FUR, [s * 0.05, -0.24, 0]);
    add(arm, 'cyl', [0.135, 0.135, 0.09], IRON, [s * 0.06, -0.42, 0]);
    add(arm, 'sph', [0.13, 12], SKIN, [s * 0.06, -0.54, 0]);
    for (const k of [-1, 0, 1]) add(arm, 'cone', [0.035, 0.16, 6], HORN, [s * 0.06 + k * 0.07, -0.68, 0.03], { rot: [Math.PI, 0, 0] });
    p[s < 0 ? 'armR' : 'armL'] = arm;
  }
  add(p.body, 'sph', [0.42, 20], FUR, [0, 0.95, 0], { scale: [1.08, 1.05, 0.82] });
  add(p.body, 'sph', [0.33, 18], FUR2, [0, 0.98, 0.12], { scale: [1, 0.95, 0.75] });
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; add(p.body, 'cone', [0.12, 0.28, 6], i % 2 ? FUR : FUR2, [Math.sin(a) * 0.4, 1.24, Math.cos(a) * 0.3], { rot: [Math.PI - Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5] }); }
  add(p.body, 'cyl', [0.41, 0.4, 0.12], 0x5a2a18, [0, 0.66, 0], { scale: [1, 1, 0.85] });
  add(p.body, 'box', [0.2, 0.17, 0.06], 0xffc93c, [0, 0.66, 0.36]);
  p.basket = pivot(p.body, 0, 1.05, -0.42);         // the basket for naughty children (and stolen gifts)
  add(p.basket, 'cyl', [0.28, 0.21, 0.5], 0x8a5a2c, [0, 0, 0]);
  add(p.basket, 'tor', [0.28, 0.04], 0xb9793e, [0, 0.25, 0], { rot: [Math.PI / 2, 0, 0] });
  add(p.basket, 'box', [0.22, 0.22, 0.22], RED, [-0.08, 0.3, 0], { rot: [0.3, 0.4, 0] });
  add(p.basket, 'box', [0.18, 0.18, 0.18], 0x2fae55, [0.12, 0.3, 0.06], { rot: [0.1, 0.9, 0.3] });

  p.head = pivot(p.body, 0, 1.52, 0.1);
  add(p.head, 'sph', [0.29, 18], SKIN, [0, 0, 0], { scale: [1, 1.05, 0.95] });
  add(p.head, 'dome', [0.33, 1.5], FUR, [0, 0.03, -0.05], { rot: [-0.5, 0, 0] });
  add(p.head, 'box', [0.24, 0.17, 0.2, 0.07], SKIN, [0, -0.1, 0.25]);
  add(p.head, 'sph', [0.055, 10], 0x3a1518, [0, -0.04, 0.36]);
  eyes(p.head, 0.07, 0.25, 0.115, 0.07, 0xffd21f, 0x6b0010, 1.3);
  brows(p.head, 0.17, 0.28, 0.12, 0.18, FUR, -0.5);
  add(p.head, 'box', [0.22, 0.05, 0.03], 0x2a0a10, [0, -0.15, 0.345]);
  for (const s of [-1, 1]) {
    add(p.head, 'cone', [0.03, 0.1, 6], 0xffffff, [s * 0.08, -0.13, 0.36]);
    add(p.head, 'cone', [0.07, 0.28, 8], SKIN, [s * 0.36, 0.03, -0.02], { rot: [0, 0, -s * 1.4], scale: [1, 1, 0.5] });
    for (let i = 0; i < 20; i++) {                  // curling horns
      const a = i * 0.13, r = 0.105 - i * 0.0046;
      add(p.head, 'sph', [Math.round(r * 1000) / 1000, 10], i % 5 === 4 ? 0xb39c6e : HORN, [s * (0.17 + Math.sin(a) * 0.24), 0.22 + i * 0.03, -0.04 - (1 - Math.cos(a)) * 0.24]);
    }
  }
  p.tongue = add(p.head, 'cap', [0.045, 0.28], 0xe8304a, [0, -0.3, 0.38], { rot: [-0.35, 0, 0], scale: [1.3, 1, 0.5] });
  add(p.head, 'cone', [0.13, 0.34, 8], FUR, [0, -0.3, 0.16], { rot: [Math.PI, 0, 0] });

  p.chains = pivot(p.body);                         // these fall off when he is defeated
  for (let i = 0; i < 11; i++) add(p.chains, 'tor', [0.075, 0.022], IRON, [-0.36 + i * 0.072, 1.28 - i * 0.055, 0.36 + Math.sin(i / 10 * Math.PI) * 0.09], { rot: [i % 2 ? 1.2 : 0, i % 2 ? 0.6 : 0, -0.7] });
  p.whip = pivot(p.armR, -0.06, -0.56, 0);
  for (let i = 0; i < 8; i++) add(p.whip, 'tor', [0.075, 0.024], IRON, [0, 0, 0.1 + i * 0.115], { rot: [Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0], scale: [1, 1.2, 1] });
  add(p.whip, 'gem', [0.13], IRON, [0, 0, 1.06]);
  p.whip.rotation.x = 1.1;
  return { root, p };
}

// Saint Nicholas, the elf's second form in the boss rush. He has the same moving parts as the elf, so the elf's code can drive him.
function santa() {
  const { root, p } = start(), ROBE = 0xd4182c, WHITE = 0xffffff, GOLD = 0xffd23c, SKIN = 0xffd2ad;
  for (const s of [-1, 1]) { const leg = pivot(p.body, s * 0.13, 0.3, 0); add(leg, 'box', [0.19, 0.16, 0.3], 0x2a1c22, [0, -0.22, 0.04]); p[s < 0 ? 'legL' : 'legR'] = leg; }
  add(p.body, 'cyl', [0.24, 0.42, 0.66], ROBE, [0, 0.52, 0]); add(p.body, 'cyl', [0.43, 0.43, 0.09], WHITE, [0, 0.2, 0]); add(p.body, 'box', [0.13, 0.6, 0.05], GOLD, [0, 0.5, 0.33], { rot: [-0.25, 0, 0], glow: 0.4 }); add(p.body, 'cyl', [0.36, 0.37, 0.08], GOLD, [0, 0.48, 0], { glow: 0.3 });
  p.cape = pivot(p.body, 0, 0.82, -0.14); add(p.cape, 'box', [0.72, 0.7, 0.05], WHITE, [0, -0.33, -0.24], { rot: [0.3, 0, 0], glow: 0.25 });
  p.head = pivot(p.body, 0, 1.08, 0.02); add(p.head, 'sph', [0.27, 20], SKIN);
  eyes(p.head, 0.04, 0.23, 0.1, 0.055, 0xffffff, 0x2b6fd0, 0.6); add(p.head, 'sph', [0.055, 10], 0xff9c8c, [0, -0.03, 0.28]);
  for (const s of [-1, 1]) { add(p.head, 'cap', [0.04, 0.12], WHITE, [s * 0.09, -0.09, 0.27], { rot: [0, 0, s * 1.2] }); add(p.head, 'box', [0.12, 0.04, 0.03], WHITE, [s * 0.1, 0.13, 0.25]); }
  add(p.head, 'sph', [0.24, 16], WHITE, [0, -0.2, 0.12], { scale: [1.05, 1, 0.7] }); add(p.head, 'cone', [0.2, 0.42, 14], WHITE, [0, -0.44, 0.17], { rot: [Math.PI, 0, 0] });
  add(p.head, 'tor', [0.27, 0.06], WHITE, [0, 0.13, 0], { rot: [Math.PI / 2 - 0.2, 0, 0] }); add(p.head, 'cone', [0.26, 0.42, 16], ROBE, [0, 0.34, -0.05], { rot: [-0.25, 0, 0] });
  p.tail = pivot(p.head, 0, 0.52, -0.12); add(p.tail, 'sph', [0.09, 12], WHITE, [0, 0.02, -0.02], { glow: 0.4 });
  p.halo = pivot(p.head, 0, 0.3, -0.3); add(p.halo, 'tor', [0.52, 0.035], 0xfff1a8, [0, 0, 0], { glow: 1.2 });       // a halo, with rays of light
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; add(p.halo, 'cone', [0.045, i % 2 ? 0.28 : 0.46, 6], 0xffe27a, [Math.sin(a) * (i % 2 ? 0.72 : 0.82), Math.cos(a) * (i % 2 ? 0.72 : 0.82), 0], { rot: [0, 0, -a], glow: 1.2 }); }
  for (const s of [-1, 1]) { const arm = pivot(p.body, s * 0.3, 0.78, 0); add(arm, 'cap', [0.09, 0.18], ROBE, [s * 0.03, -0.13, 0]); add(arm, 'cyl', [0.11, 0.11, 0.07], WHITE, [s * 0.03, -0.27, 0]); add(arm, 'sph', [0.085, 10], WHITE, [s * 0.03, -0.34, 0]); p[s < 0 ? 'armR' : 'armL'] = arm; }
  p.sword = pivot(p.armR, -0.03, -0.34, 0); p.sword.add(candyCane(1.0, 0.07, 0xffc93c, 0xffffff)); p.sword.rotation.x = -0.9;
  return { root, p };
}
export function reindeer(red = true) {
  const { root, p } = start(), FUR = 0xa8693a, PALE = 0xe6c39a, HORN = 0x6b4526; p.legs = [];
  for (const [x, z] of [[-0.16, 0.24], [0.16, 0.24], [-0.16, -0.26], [0.16, -0.26]]) { const l = pivot(p.body, x, 0.45, z); add(l, 'cyl', [0.06, 0.05, 0.42, 8], FUR, [0, -0.2, 0]); add(l, 'cyl', [0.065, 0.065, 0.08, 8], 0x2a1c22, [0, -0.41, 0]); p.legs.push(l); }
  add(p.body, 'sph', [0.3, 16], FUR, [0, 0.62, -0.02], { scale: [0.85, 0.85, 1.45] }); add(p.body, 'sph', [0.1, 10], 0xffffff, [0, 0.76, -0.42]); add(p.body, 'tor', [0.17, 0.05], 0xe2273b, [0, 0.82, 0.3], { rot: [1.1, 0, 0] }); add(p.body, 'sph', [0.055, 10], 0xffc93c, [0, 0.7, 0.45], { glow: 0.4 });
  p.head = pivot(p.body, 0, 1.06, 0.4); add(p.body, 'cyl', [0.12, 0.16, 0.36], FUR, [0, 0.88, 0.32], { rot: [0.4, 0, 0] }); add(p.head, 'sph', [0.2, 16], FUR); add(p.head, 'sph', [0.13, 14], PALE, [0, -0.07, 0.17]); add(p.head, 'sph', [0.07, 12], red ? 0xff2b2b : 0x3a2018, [0, -0.03, 0.29], { glow: red ? 1 : 0 }); eyes(p.head, 0.05, 0.16, 0.09, 0.05);
  for (const s of [-1, 1]) { add(p.head, 'cone', [0.06, 0.2, 8], FUR, [s * 0.22, 0.08, -0.03], { rot: [0, 0, -s * 1.2] }); add(p.head, 'cyl', [0.03, 0.035, 0.44, 8], HORN, [s * 0.2, 0.34, -0.04], { rot: [0, 0, -s * 0.5] }); add(p.head, 'cyl', [0.025, 0.03, 0.22, 8], HORN, [s * 0.32, 0.34, -0.02], { rot: [0, 0, -s * 1.3] }); add(p.head, 'cyl', [0.022, 0.028, 0.2, 8], HORN, [s * 0.2, 0.5, -0.02], { rot: [0, 0, s * 0.4] }); }
  outline(root); return { root, p };
}
export function sleigh() {
  const g = new T.Group(); add(g, 'box', [1.5, 0.5, 0.9, 0.1], 0xc21f33, [0, 0.45, 0]); add(g, 'box', [0.2, 0.8, 0.92, 0.08], 0xc21f33, [-0.7, 0.75, 0]); add(g, 'box', [1.55, 0.08, 0.95, 0.03], 0xffc93c, [0, 0.7, 0], { glow: 0.2 });
  for (const s of [-1, 1]) add(g, 'box', [1.9, 0.07, 0.08, 0.03], 0xffc93c, [0.1, 0.1, s * 0.38], { glow: 0.2 }); add(g, 'box', [5.4, 0.03, 0.03, 0.01], 0x6b4526, [3.3, 0.75, 0]); add(g, 'sph', [0.4, 14], 0x8a5a2c, [-0.4, 0.95, -0.1]); return outline(g);
}

export const BUILD = {
  santa: () => sized(santa(), 1.55), elf: () => elf(), goldElf: () => elf(true), grunt: () => gingerbread(0.92), sprite, nutcracker: () => nutcracker(false), pudding: () => pudding(false),
  turkey: () => turkey(false), gremlin: () => gremlin(false), sproutling: () => gremlin(true),
  king: () => sized(gingerbread(1, true), 2.1), general: () => sized(nutcracker(true), 1.7),
  mimic: () => sized(pudding(true), 2.5), terror: () => sized(turkey(true), 2.1), krampus: () => sized(krampus(), 1.45),
};
for (const k of Object.keys(BUILD)) { const make = BUILD[k]; BUILD[k] = () => { const m = make(); if (!m.size) m.root.children[0].scale.multiplyScalar(1.2); outline(m.root); return m; }; }
function sized(m, s) { m.root.children[0].scale.multiplyScalar(s); m.size = s; return m; }

// ---------------------------------------------------------- small objects ---
export function chest(gold = false) {
  const root = new T.Group(), p = {};
  const WOOD = gold ? 0xb3202f : 0x9a5c2a, TRIM = 0xffc93c;
  add(root, 'box', [0.86, 0.42, 0.58, 0.05], WOOD, [0, 0.22, 0]);
  p.lid = pivot(root, 0, 0.42, -0.28);
  add(p.lid, 'cyl', [0.29, 0.29, 0.86, 18], WOOD, [0, 0, 0.28], { rot: [0, 0, Math.PI / 2], scale: [0.85, 1, 1] });
  for (const s of [-1, 1]) { add(root, 'box', [0.1, 0.45, 0.61, 0.03], TRIM, [s * 0.3, 0.22, 0]); add(p.lid, 'cyl', [0.3, 0.3, 0.1, 18], TRIM, [s * 0.3, 0, 0.28], { rot: [0, 0, Math.PI / 2], scale: [0.87, 1, 1.02] }); }
  add(root, 'box', [0.16, 0.18, 0.08], TRIM, [0, 0.4, 0.31], { glow: 0.2 });
  p.inside = add(root, 'box', [0.7, 0.05, 0.44], 0xfff1a8, [0, 0.42, 0], { glow: 1.2 });
  p.inside.visible = false; outline(root);
  return { root, p };
}
export function lantern() {
  const g = new T.Group();
  add(g, 'cyl', [0.09, 0.11, 0.05, 10], 0x4a3a2a, [0, -0.13, 0]); add(g, 'cyl', [0.08, 0.08, 0.2, 10], 0xffd76a, [0, 0, 0], { glow: 1 }); add(g, 'cone', [0.12, 0.1, 10], 0x4a3a2a, [0, 0.15, 0]); add(g, 'tor', [0.06, 0.015], 0x4a3a2a, [0, 0.22, 0]);
  return outline(g);
}
export function key() { return outline(plainKey()); }
function plainKey() {
  const g = new T.Group();
  add(g, 'tor', [0.17, 0.055], 0xffc93c, [0, 0.32, 0], { glow: 0.35 });
  add(g, 'cyl', [0.05, 0.05, 0.5], 0xffc93c, [0, -0.08, 0], { glow: 0.35 });
  for (const y of [-0.28, -0.15]) add(g, 'box', [0.2, 0.08, 0.07], 0xffc93c, [0.11, y, 0], { glow: 0.35 });
  return g;
}
export function gift(c = 0xe2273b, r = 0xffc93c, s = 0.6) {
  const g = new T.Group();
  add(g, 'box', [s, s * 0.8, s, 0.04], c, [0, s * 0.4, 0]);
  add(g, 'box', [s * 1.03, s * 0.82, s * 0.18, 0.02], r, [0, s * 0.4, 0]);
  add(g, 'box', [s * 0.18, s * 0.82, s * 1.03, 0.02], r, [0, s * 0.4, 0]);
  for (const k of [-1, 1]) add(g, 'tor', [s * 0.13, s * 0.045], r, [k * s * 0.13, s * 0.88, 0], { rot: [0.3, 0, k * 0.5] });
  return outline(g);
}
export function ingredient(kind) { return outline(food(kind)); }
function food(kind) {
  const g = new T.Group();
  if (kind === 'carrot') {
    add(g, 'cone', [0.13, 0.52, 12], 0xff8a1f, [0, 0, 0], { rot: [Math.PI, 0, 0] });
    for (const k of [-1, 0, 1]) add(g, 'cone', [0.05, 0.26, 6], 0x2fae55, [k * 0.06, 0.36, 0], { rot: [0, 0, -k * 0.4] });
  } else if (kind === 'milk') {
    add(g, 'cyl', [0.15, 0.17, 0.4], 0xf7fbff, [0, -0.05, 0]); add(g, 'cyl', [0.08, 0.13, 0.13], 0xf7fbff, [0, 0.2, 0]);
    add(g, 'cyl', [0.09, 0.09, 0.06], 0x3d7be0, [0, 0.29, 0]); add(g, 'cyl', [0.172, 0.176, 0.13], 0x3d7be0, [0, -0.05, 0]);
  } else { const c = candyCane(0.45, 0.06); c.rotation.x = -Math.PI / 2; c.position.y = -0.25; g.add(c); }
  return g;
}
export function heartShape(color = 0xff4460, s = 0.3) {
  const g = new T.Group();
  for (const k of [-1, 1]) add(g, 'sph', [0.5, 14], color, [k * 0.33, 0.25, 0], { glow: 0.35, scale: [1, 1, 0.7] });
  add(g, 'cone', [0.74, 1, 18], color, [0, -0.42, 0], { glow: 0.35, rot: [Math.PI, 0, 0], scale: [1, 1, 0.48] });
  g.scale.setScalar(s); outline(g);
  return g;
}
export function peppermint(r = 0.22) {
  const g = new T.Group();
  add(g, 'cyl', [r, r, r * 0.7, 20], 0xffffff, [0, 0, 0]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; add(g, 'box', [r * 0.3, r * 0.74, r * 0.85, 0.02], 0xe2273b, [Math.sin(a) * r * 0.55, 0, Math.cos(a) * r * 0.55], { rot: [0, a + 0.5, 0] }); }
  return outline(g);
}
export function mincePie() {
  const g = new T.Group();
  add(g, 'cyl', [0.17, 0.12, 0.13, 14], 0xd9984a); add(g, 'dome', [0.15], 0xf0bd6e, [0, 0.05, 0], { scale: [1, 0.5, 1] });
  add(g, 'sph', [0.04, 8], 0xe2273b, [0, 0.13, 0], { glow: 0.8 });
  return outline(g);
}
