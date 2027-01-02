// ---------------------------------------------------------------------------
// build.js: makes things cheap to draw. Two views means everything is drawn twice,
// so all the little shapes that move together are melted into one coloured shape.
// The shape tools (add, pivot...) are the ones the Krampus game uses.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { FX } from '../../game/js/fx.js';
import { detail, spotOf } from '../../game/js/models.js';
import { Coat } from './coat.js';

export const SOLID = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });
export const GLOW = new T.MeshBasicMaterial({ vertexColors: true }); GLOW.userData.shared = true;
// The same, but it waves about: the higher up, the more it moves. Used for the vines of the Tanglewood.
export const swayTime = { value: 0 }, SWAY = SOLID.clone(); SWAY.onBeforeCompile = s => { s.uniforms.sway = swayTime; s.vertexShader = 'uniform float sway;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat bend = max(0.0, position.y - 0.5); bend *= bend * 0.13; transformed.x += sin(sway * 1.3 + position.x * 1.7 + position.z) * bend; transformed.z += cos(sway * 1.1 + position.z * 1.9) * bend;'); };
const CLEAR = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, transparent: true, opacity: 0.5, depthWrite: false });
const WHITE = new T.MeshBasicMaterial({ color: 0xffffff }), ICE = new T.MeshStandardMaterial({ color: 0x8fdcff, roughness: 0.15, emissive: 0x2a6f9c, emissiveIntensity: 0.5 });
WHITE.userData.shared = true;
// Ghosts: see ghost.js. The "elf" one is for the Ghost Suit, and for an elf who has been knocked down in ghost mode.
// They are made of smoke: it curls slowly through them, their edges glow, and towards the floor they come apart into wisps.
const smokeTime = { get value() { return performance.now() / 1000 % 3600; } };
const veil = (opacity, glow) => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, color: 0xbcd2ff, emissive: 0x3f6fd0, emissiveIntensity: glow, transparent: true, opacity });
  m.onBeforeCompile = s => {
    s.uniforms.smoke = smokeTime;
    s.vertexShader = 'uniform float smoke;\nvarying vec3 vAt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vAt = (modelMatrix * vec4(position, 1.0)).xyz; float loose = 0.02 + 0.09 * smoothstep(1.1, 0.0, vAt.y);
      transformed.x += sin(smoke * 2.1 + vAt.y * 6.0 + vAt.z * 2.0) * loose; transformed.z += cos(smoke * 1.7 + vAt.y * 5.0 + vAt.x * 2.0) * loose;`);
    s.fragmentShader = 'uniform float smoke;\nvarying vec3 vAt;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      vec3 q = vAt * vec3(4.2, 3.0, 4.2) - vec3(0.0, smoke * 1.1, 0.0); q += 0.9 * sin(q.yzx * 1.3 + smoke * 0.5);
      float curl = 0.5 + 0.5 * sin(q.x + sin(q.y * 1.7) + sin(q.z)) * cos(q.y * 0.8 + q.z), rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 1.8);
      float low = smoothstep(0.05, 0.85, vAt.y); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.78, 0.9, 1.0), clamp(rim * 0.75 + (curl - 0.55) * 0.35, 0.0, 0.85));
      gl_FragColor.a = clamp(gl_FragColor.a * mix(0.45 + 0.75 * curl, 1.0, 0.35 * low) * mix(curl * 0.9, 1.0, low) + rim * 0.45 * mix(0.4, 1.0, low), 0.0, 1.0);`);
  }; return m;
};
export const VEIL = { faded: veil(0.2, 0.5), solid: veil(0.82, 0.42), elf: veil(0.62, 0.35) };

let soft = false, hard = null;                                                           // a person or an animal? High res (fine.js) gives them clothes of felt
function join(list, material) {
  const shared = detail.k > 1, parts = list.map(([mesh, m]) => ({ g: (mesh.geometry.index && !shared ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()).applyMatrix4(m), c: mesh.material.color, own: mesh.geometry.attributes.color, soft: mesh.geometry.userData.soft }));
  const total = parts.reduce((n, q) => n + q.g.attributes.position.count, 0), pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3), felt = soft && new Uint8Array(total).fill(255);
  const index = []; let at = 0;
  for (const { g, c, own, soft: s } of parts) {
    pos.set(g.attributes.position.array, at * 3); nor.set(g.attributes.normal.array, at * 3);
    for (let i = 0, n = g.attributes.position.count; i < n; i++) col.set([c.r, c.g, c.b], (at + i) * 3); if (own) col.set(g.attributes.color.array, at * 3); if (felt && s !== undefined) felt.fill(s * 255, at, at + g.attributes.position.count);      // the clay of High res (clay.js) brings its own colours
    if (shared) { const n = g.attributes.position.count; if (g.index) for (let i = 0; i < g.index.count; i++) index.push(at + g.index.getX(i)); else for (let i = 0; i < n; i++) index.push(at + i); }      // in High res the triangles share their corners, which saves memory
    at += g.attributes.position.count; g.dispose();
  }
  const geo = new T.BufferGeometry(); if (shared) geo.setIndex(index);
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
  if (soft) geo.setAttribute('soft', new T.BufferAttribute(felt, 1, true)); if (material === GLOW) geo.userData.spots = list.map(([mesh, m]) => spotOf(mesh, m));
  const mesh = new T.Mesh(geo, material); mesh.castShadow = material === SOLID; mesh.receiveShadow = material === SOLID;
  return mesh;
}
// Melt everything under root. Parts listed in "keep" stay separate, so they can still move.
export function melt(root, keep = []) {
  const kept = new Set([root]);
  for (let k of keep) for (; k && k !== root; k = k.parent) kept.add(k);
  const piles = new Map([...kept].map(k => [k, new Map()]));
  const visit = (node, owner, m) => {
    if (node.userData.outline) return;
    if (node.isMesh) { const f = node.material, mat = f.transparent ? CLEAR : f.emissiveIntensity >= 0.7 && f.emissive?.getHex() ? GLOW : SOLID, pile = piles.get(owner); if (!pile.has(mat)) pile.set(mat, []); pile.get(mat).push([node, m]); }
    for (const c of node.children) { if (kept.has(c)) visit(c, c, new T.Matrix4()); else { c.updateMatrix(); visit(c, owner, m.clone().multiply(c.matrix)); } }
  };
  visit(root, root, new T.Matrix4());
  for (const k of kept) for (const c of [...k.children]) if (!kept.has(c)) k.remove(c);
  for (const [k, pile] of piles) for (const [mat, list] of pile) { const was = soft; if (k === hard) soft = false; k.add(join(list, mat)); soft = was; }
  return root;
}
// Build a character once, then hand out copies that share its shapes.
const models = new Map();
export function copyOf(key, make) {
  if (detail.k > 1) key += `|${detail.k}`;
  // Workshop designs change all the time, so only the newest are kept. (One still in use simply gets sent to the screen again.)
  if (key.startsWith('my-') && models.has(key)) { const m = models.get(key); models.delete(key); models.set(key, m); } else if (key.startsWith('my-')) { const old = [...models.keys()].filter(k => k.startsWith('my-')); if (old.length >= 60) { models.get(old[0]).root.traverse(o => o.geometry?.dispose()); models.delete(old[0]); } }
  if (!models.has(key)) { const { root, p } = make(); soft = !/^(thing-|chest|drum|candle|robotElf|sockBot|loader|popup|cursor|invader|snake|foreman|washer|santa2|kingPixel|gameOver)/.test(key); hard = p.sword; try { melt(root, Object.values(p).flat()); } finally { soft = false; hard = null; } models.set(key, { root, p }); }
  const { root, p } = models.get(key), from = [], to = [], copy = root.clone(true);
  root.traverse(o => from.push(o)); copy.traverse(o => to.push(o));
  const same = v => Array.isArray(v) ? v.map(same) : to[from.indexOf(v)];
  return { root: copy, p: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, same(v)])) };
}
// Turns a character white for a blink, or icy blue while frozen.
export class Paint {
  constructor(root) { this.root = root; this.list = []; this.t = 0; this.ice = false; root.traverse(m => { if (m.isMesh) this.list.push([m, m.material]); }); }
  flash() { this.t = 0.09; this.show(); }
  freeze(on) { this.ice = on; this.show(); }
  veil(name) { this.sheet = VEIL[name]; this.show(); }                      // eyes that glow go on glowing
  show() { const c = this.coat?.on ? this.coat : null; for (const [m, own] of this.list) m.material = this.t > 0 ? WHITE : this.ice ? ICE : this.sheet && own.vertexColors && own !== GLOW ? this.sheet : c ? c.of(own) : own; }
  // Gravy on the head, or green in the face: see coat.js.
  pour(n) { (this.coat ??= new Coat(this.root)).pour(n); this.show(); }
  sicken(on) { if (!on && !this.coat) return; (this.coat ??= new Coat(this.root)).sick = on ? 1 : 0; this.show(); }
  update(dt) { const c = this.coat; if (c) { c.update(dt); if (!c.on) { this.coat = null; this.show(); c.dispose(); } } if (this.t > 0 && (this.t -= dt) <= 0) this.show(); }
}

// Sparks, warnings and explosions come from the Krampus game. Two things differ with two views:
// floating words appear in both, and only the players nearby feel the ground shake.
export class Effects extends FX {
  constructor(scene, layers, players) { super(scene, layers[0]); this.layers = layers; this.players = players; this.shakes = [0, 0]; }
  text(x, y, z, msg, cls = '') {
    const els = this.layers.map(l => { const e = document.createElement('div'); e.className = 'float ' + cls; e.textContent = msg; l.appendChild(e); return e; });
    this.texts.push({ els, el: { remove: () => els.forEach(e => e.remove()) }, x: x + Math.random() * 0.3 - 0.15, y, z, t: 0 });
  }
  placeText(i, toScreen) {
    for (const t of this.texts) {
      const s = toScreen(t.x, t.y + t.t * 0.9, t.z), st = t.els[i].style;
      st.display = s.seen ? '' : 'none'; if (!s.seen) continue;
      st.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) scale(${1 + 2 * Math.max(0, 0.2 - t.t)})`; st.opacity = Math.min(1, (0.9 - t.t) * 3);
    }
  }
  bump(amount, at) { this.players().forEach((p, i) => { if (!at || Math.hypot(p.x - at.x, p.z - at.z) < 11) this.shakes[i] = Math.max(this.shakes[i], amount); }); }
  update(dt) { super.update(dt); this.shakes = this.shakes.map(s => Math.max(0, s - dt * 0.9)); }
  drop(obj) {
    if (!obj) return;
    this.scene.remove(obj);
    obj.traverse(m => { if (m.isMesh && m.material.isMeshBasicMaterial && !m.material.userData.shared) { m.geometry.dispose(); m.material.dispose(); } });
  }
}
