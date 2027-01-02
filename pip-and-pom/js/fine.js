// ---------------------------------------------------------------------------
// fine.js: "High res". The same game with nicer surfaces and light. Nobody downloads this file until they press ✨.
//
// There are no pictures and no second set of models. Every shape is already drawn by a few shared materials, and this file
// teaches those materials new tricks, while the rest of the game knows nothing about it:
//   patterns()   five patterns made with maths: felt, snow, wood, stone and ice. Each pixel looks at its own colour to
//                decide what it is made of: white is snow or fur, brown is wood, yellow is gold, and so on.
//   Pools        a small map of one floor: where it is dark (corners), and where coloured light falls (near fairy lights).
//   halos        a soft glow around everything that shines.
// The flat view from above is never touched, except in the mini games that have no other view. See wanted().
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { ink, detail } from '../../game/js/models.js';
import { THEMES } from './themes.js';
import { MEN, PARTS } from './finemen.js';

const U = { fine: { value: 0 }, fineLite: { value: 0 }, fineTex: { value: null }, finePool: { value: null }, fineBox: { value: new T.Vector3(1, 1, 0) }, fineSky: { value: new T.Color() }, fineEarth: { value: new T.Color() }, fineMist: { value: new T.Vector4() }, fineTime: { value: 0 }, fineWood: { value: new T.Vector2() } };

// ------------------------------------------------------------- patterns ---
// Red and green say how the surface leans, blue how high it is, alpha has a loose grain of its own for glitter.
const S = 256;
function patterns() {
  let seed = 7; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647, N = 64, grid = Float32Array.from({ length: N * N }, dice), ease = k => k * k * (3 - 2 * k);
  const noise = (x, y, nx, ny) => { const a = Math.floor(x), b = Math.floor(y), u = ease(x - a), v = ease(y - b), q = (i, j) => grid[((j % ny + ny) % ny) % N * N + ((i % nx + nx) % nx) % N], t = q(a, b), w = q(a, b + 1); return t + (q(a + 1, b) - t) * u + (w + (q(a + 1, b + 1) - w) * u - t - (q(a + 1, b) - t) * u) * v; };       // goes round at the edges, so it can be repeated
  const cloud = (u, v, nx, ny, n) => { let s = 0, k = 0.5; for (let i = 0; i < n; i++) { s += noise(u * nx, v * ny, nx, ny) * k; nx *= 2; ny *= 2; k /= 2; } return s; };
  const dots = Array.from({ length: 22 }, () => [dice(), dice()]), cracks = (u, v) => { let a = 9, b = 9; for (const [x, y] of dots) { let dx = Math.abs(u - x), dy = Math.abs(v - y); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const d = Math.hypot(dx, dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; };
  const felt = new Float32Array(S * S); for (let i = 0; i < 5200; i++) { let x = dice() * S, y = dice() * S, a = dice() * 6.28; const k = 0.2 + dice() * 0.35; for (let j = 0; j < 11; j++) { a += (dice() - 0.5) * 0.5; x += Math.cos(a); y += Math.sin(a); const q = (Math.floor(y) & 255) * S + (Math.floor(x) & 255); felt[q] = Math.max(felt[q], k); } }      // felt is thousands of little hairs
  const HIGH = [(u, v, i) => felt[i] * 0.55 + cloud(u, v, 8, 8, 2) * 0.5, (u, v) => cloud(u, v, 5, 5, 5) * 1.3, (u, v) => { const w = cloud(u, v, 4, 1, 2); return 0.5 + 0.28 * Math.sin((u * 7 + w * 2.2) * 6.283) + (cloud(u, v, 32, 2, 2) - 0.4) * 0.6; }, (u, v) => cloud(u, v, 5, 5, 5) * 0.9 - Math.max(0, noise(u * 32, v * 32, 32, 32) - 0.8) * 1.2, (u, v) => 0.75 - Math.max(0, 0.022 - cracks(u + (cloud(u, v, 4, 4, 2) - 0.4) * 0.1, v)) * 22 + cloud(u, v, 3, 3, 3) * 0.3];
  const LEAN = [1.8, 2.4, 1.8, 2.2, 1.4], out = new Uint8Array(S * S * 4 * 5), h = new Float32Array(S * S), byte = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  HIGH.forEach((fn, l) => { for (let i = 0; i < S * S; i++) h[i] = fn((i & 255) / S, (i >> 8) / S, i); for (let i = 0; i < S * S; i++) { const x = i & 255, y = i >> 8, o = (l * S * S + i) * 4; out[o] = byte(0.5 + (h[y * S + (x + 1 & 255)] - h[y * S + (x + 255 & 255)]) * LEAN[l] * 0.5); out[o + 1] = byte(0.5 + (h[(y + 1 & 255) * S + x] - h[(y + 255 & 255) * S + x]) * LEAN[l] * 0.5); out[o + 2] = byte(h[i]); out[o + 3] = byte(dice()); } });
  const t = new T.DataArrayTexture(out, S, S, 5); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ------------------------------------------------- what the materials learn ---
const PARS = `
uniform float fine; uniform float fineLite; uniform float fineTime; uniform sampler2DArray fineTex; uniform sampler2D finePool; uniform vec3 fineBox; uniform vec3 fineSky; uniform vec3 fineEarth; uniform vec4 fineMist; uniform vec2 fineWood;
varying vec3 vFineAt; varying vec3 vFineN; varying vec3 vFineW; varying float vFineSoft;
#ifndef USE_NORMALMAP_OBJECTSPACE
uniform highp mat3 normalMatrix;
#endif
// The picture from three sides, mixed by which way the surface looks. A slow headset takes only the nearest side.
vec4 fineLook(float layer, vec3 p, vec3 b, out vec3 lean) {
  vec2 ux = p.zy, uy = p.xz, uz = p.xy;
  vec2 dxX = dFdx(ux), dyX = dFdy(ux), dxY = dFdx(uy), dyY = dFdy(uy), dxZ = dFdx(uz), dyZ = dFdy(uz); vec4 s = vec4(0.0); lean = vec3(0.0);
  if (b.x > 0.02) { vec4 t = textureGrad(fineTex, vec3(ux, layer), dxX, dyX); vec2 g = t.rg * 2.0 - 1.0; s += t * b.x; lean += vec3(0.0, g.y, g.x) * b.x; }
  if (b.y > 0.02) { vec4 t = textureGrad(fineTex, vec3(uy, layer), dxY, dyY); vec2 g = t.rg * 2.0 - 1.0; s += t * b.y; lean += vec3(g.x, 0.0, g.y) * b.y; }
  if (b.z > 0.02) { vec4 t = textureGrad(fineTex, vec3(uz, layer), dxZ, dyZ); vec2 g = t.rg * 2.0 - 1.0; s += t * b.z; lean += vec3(g.x, g.y, 0.0) * b.z; }
  return s;
}
// What shiny things see: the sky, the ground, and a few warm lamps.
vec3 fineRoom(vec3 r, float blur) {
  vec3 c = mix(fineEarth * 0.55, fineSky, smoothstep(-0.35 - blur, 0.45 + blur, r.y)); float a = atan(r.x, r.z), lamps = smoothstep(0.35 - blur * 0.5, 0.95, sin(a * 4.0 + 0.6)) * smoothstep(0.32, 0.0, abs(r.y - 0.28) - blur * 0.25);
  return c + vec3(1.5, 1.05, 0.6) * lamps * (1.0 - blur * 0.6) + vec3(1.3) * smoothstep(0.86 - blur * 0.3, 1.0, dot(r, normalize(vec3(-0.45, 0.75, 0.4))));
}
`;
// Just before the light is worked out: what is this made of, and how does it lean?
const SURFACE = `
#include <normal_fragment_maps>
float fGloss = 0.0, fMetal = 0.0, fFuzz = 0.0, fGlint = 0.0, fIce = 0.0, fOcc = 0.0, fUp = 0.0; vec3 fPool = vec3(0.0), fTint = vec3(1.0), fN = vec3(0.0);
if (fine > 0.5) {
  vec3 c = diffuseColor.rgb; float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), sat = (hi - lo) / max(hi, 0.001), rg = c.g / max(c.r, 0.001), rb = c.b / max(c.r, 0.001);
  fUp = normalize(vFineW).y; float soft = vFineSoft;
  float pale = smoothstep(0.42, 0.72, lo) * (1.0 - smoothstep(0.16, 0.42, sat)), snow = max(soft, smoothstep(0.1, 0.55, fUp)), white = pale * snow;      // white that looks up is snow, and white that looks sideways is shiny paint
  float gold = smoothstep(0.5, 0.8, c.r) * smoothstep(0.34, 0.46, rg) * (1.0 - smoothstep(0.7, 0.8, rg)) * (1.0 - smoothstep(0.1, 0.24, rb));
  float wood = (1.0 - soft) * step(c.b, c.g) * smoothstep(0.26, 0.34, rg) * (1.0 - smoothstep(0.62, 0.74, rg)) * (1.0 - smoothstep(0.5, 0.68, rb)) * (1.0 - smoothstep(0.55, 0.75, c.r)) * (1.0 - gold);
  #ifdef USE_MAP
    float boards = fUp > 0.5 ? fineWood.x * smoothstep(0.22, 0.32, rg) : fineWood.y; wood = max(wood, boards * (1.0 - white)); gold *= 1.0 - boards;
  #endif
  float ice = smoothstep(0.55, 0.75, c.b) * smoothstep(0.5, 0.6, c.g / max(c.b, 0.001)) * (1.0 - smoothstep(0.84, 0.92, c.g / max(c.b, 0.001))) * (1.0 - smoothstep(0.42, 0.6, c.r / max(c.b, 0.001)));
  float skin = soft * smoothstep(0.6, 0.9, c.r) * smoothstep(0.2, 0.32, rg) * smoothstep(0.1, 0.18, rb) * (1.0 - gold) * (1.0 - white);
  float cloth = soft * (1.0 - white) * (1.0 - gold) * (1.0 - ice) * (1.0 - skin), rest = (1.0 - soft) * (1.0 - white) * (1.0 - gold) * (1.0 - ice) * (1.0 - wood);
  float layer = 3.0, size = 0.5, deep = 0.3, k = rest;
  if (cloth > k) { layer = 0.0; size = 2.2; deep = 1.15; k = cloth; } if (white > k) { layer = 1.0; size = soft > 0.5 ? 1.0 : 0.42; deep = soft > 0.5 ? 1.1 : 0.9; k = white; } if (wood > k) { layer = 2.0; size = 0.8; deep = 0.8; k = wood; } if (ice > k) { layer = 4.0; size = 0.3; deep = 0.5; k = ice; } if (gold > k) { layer = 3.0; size = 0.9; deep = 0.12; k = gold; } if (skin > k) { deep = 0.0; k = skin; }
  vec3 b = pow(abs(normalize(vFineN)), vec3(6.0)); if (fineLite > 0.5) b = step(vec3(max(b.x, max(b.y, b.z)) - 0.0001), b); b /= b.x + b.y + b.z; vec3 at = vFineAt * size, lean;
  #ifdef USE_MAP
    if (layer > 1.5 && layer < 2.5 && fUp > 0.5) at = at.yxz;            // the boards of a floor lie down
  #endif
  vec4 q = fineLook(layer, at, b, lean); float far = smoothstep(16.0, 5.0, length(vViewPosition)); vec3 n0 = normalize(vFineN); lean -= n0 * dot(lean, n0); normal = normalize(normal - normalMatrix * lean * deep * far);
  #ifdef USE_MAP
    // The lines between the tiles are painted darker, so they become grooves.
    float h = dot(c, vec3(0.3, 0.6, 0.1)) * 0.05 * far; vec2 dh = clamp(vec2(dFdx(h), dFdy(h)), -0.02, 0.02); vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); normal = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2));
  #endif
  float shade = mix(1.0, 0.74 + 0.5 * q.b, k); if (layer > 2.5 && layer < 3.5) shade = 0.88 + 0.26 * q.b; if (layer > 3.5) shade = 0.82 + 0.3 * q.b; if (gold > 0.5 || skin > 0.5) shade = 1.0; fTint = vec3(shade); if (wood > 0.5) fTint *= mix(vec3(0.86, 0.8, 0.74), vec3(1.1), q.b);
  fMetal = gold; fIce = ice; fFuzz = max(cloth, white * (0.35 + 0.65 * soft)); fGlint = white * (1.0 - soft) * step(0.9, q.a) * far; fGloss = max(max(ice, gold), rest * (0.6 + pale * 0.3) * (0.7 + 0.3 * q.b)); if (wood > 0.5) fGloss = 0.22 * q.b; if (skin > 0.5) fGloss = 0.14; diffuseColor.rgb = max(vec3(0.0), diffuseColor.rgb * fTint);
  #ifdef USE_MAP
    if (fUp < 0.5) fGloss *= 0.4; else if (rest > 0.5) fGloss = max(fGloss, 0.62); else if (wood > 0.5) fGloss = 0.42 * (0.5 + 0.5 * q.b);
  #endif
  fN = inverseTransformDirection(normal, viewMatrix);
  if (fineBox.z > 0.5) { vec4 p = texture2D(finePool, (vFineW2.xz + normalize(vFineW).xz * 0.45 + 0.5) / fineBox.xy); float low = smoothstep(1.5, 0.0, vFineW2.y); fOcc = p.a * low * (fUp > -0.5 ? 1.0 : 1.3); fPool = p.rgb / max(vec3(0.02), 1.0 - p.rgb) * (abs(fUp) < 0.5 ? 0.35 + 0.65 * smoothstep(0.0, 2.0, vFineW2.y) : 0.9) * smoothstep(3.6, 2.4, vFineW2.y); }
}`;
// Just after: corners get darker, edges of felt catch the light, and shiny things shine.
const LIGHT = `
#include <aomap_fragment>
if (fine > 0.5) {
  vec3 eye = normalize(vViewPosition), seen = inverseTransformDirection(eye, viewMatrix); float edge = pow(1.0 - saturate(dot(normal, eye)), 3.0), under = 0.5 + 0.5 * fN.y;
  reflectedLight.indirectDiffuse *= mix(vec3(0.34, 0.32, 0.48), vec3(0.74, 0.74, 0.8), under) * (1.0 - 0.8 * fOcc); reflectedLight.directDiffuse *= (1.16 - 0.45 * fOcc) * vec3(1.07, 1.0, 0.9) * (1.0 - 0.14 * fFuzz * step(0.5, diffuseColor.b) - 0.14 * (1.0 - fFuzz) * smoothstep(0.5, 0.9, min(diffuseColor.r, diffuseColor.g)));
  reflectedLight.indirectDiffuse += (diffuseColor.rgb + 0.015) * min(fPool, vec3(1.1)) * 0.6; float lit = saturate(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(0.4)) * 1.4);
  totalEmissiveRadiance += (diffuseColor.rgb * 1.3 + 0.06) * fFuzz * edge * (0.25 + lit);
  vec3 bounce = reflect(-seen, fN), room = fineRoom(bounce, fMetal > 0.5 ? 0.25 : fIce > 0.5 ? 0.12 : 0.5); float mirror = fGloss * (0.07 + 0.93 * edge) * (1.0 - fOcc * 0.6);
  if (fMetal > 0.01) { reflectedLight.directDiffuse *= 1.0 - 0.6 * fMetal; reflectedLight.indirectDiffuse *= 1.0 - 0.6 * fMetal; totalEmissiveRadiance += room * diffuseColor.rgb * fMetal * 0.95; }
  totalEmissiveRadiance += room * mirror * (0.55 + 0.45 * fIce) + fIce * vec3(0.05, 0.16, 0.24) * (1.0 - edge);
  #if NUM_DIR_LIGHTS > 0
    vec3 sunny = directionalLights[0].direction, halfway = normalize(sunny + eye); float spark = pow(saturate(dot(normal, halfway)), mix(24.0, 130.0, fGloss)); totalEmissiveRadiance += directionalLights[0].color * spark * fGloss * 0.32 * (0.35 + lit);
    if (fGlint > 0.0) totalEmissiveRadiance += vec3(0.9, 0.95, 1.0) * fGlint * pow(0.5 + 0.5 * sin(dot(bounce, vec3(19.0, 27.0, 23.0)) + dot(vFineAt, vec3(31.0, 17.0, 43.0))), 9.0) * 1.3;
  #endif
}`;
// Last: a low mist, and a little more colour.
const GRADE = `
#include <opaque_fragment>
if (fine > 0.5) {
  float away = length(vViewPosition), low = smoothstep(2.2, 0.0, vFineW2.y) * smoothstep(3.5, 17.0, away) * fineMist.w; low *= 0.75 + 0.25 * sin(vFineW2.x * 0.7 + fineTime * 0.35 + sin(vFineW2.z * 0.5 - fineTime * 0.2)); gl_FragColor.rgb = mix(gl_FragColor.rgb, fineMist.rgb, clamp(low, 0.0, 0.6));
  float grey = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)); gl_FragColor.rgb = max(vec3(0.0), mix(vec3(grey), gl_FragColor.rgb, 1.12)); gl_FragColor.rgb *= 0.84 + 0.2 * smoothstep(0.0, 0.5, grey); gl_FragColor.rgb *= mix(vec3(0.93, 0.95, 1.07), vec3(1.03, 1.0, 0.96), smoothstep(0.05, 0.6, grey));
}`;
const LIT = ['MeshStandardMaterial', 'MeshLambertMaterial', 'MeshToonMaterial'], own = T.Material.prototype.onBeforeCompile;
function teach(s, type) {
  if (!LIT.includes(type)) return; for (const k in U) s.uniforms[k] = U[k]; const W2 = 'varying vec3 vFineW2;\n';
  s.vertexShader = 'attribute float soft; varying vec3 vFineAt; varying vec3 vFineN; varying vec3 vFineW; varying float vFineSoft; ' + W2 + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vFineAt = position; vFineN = normal; vFineSoft = soft; vec4 fineAt = vec4(transformed, 1.0); vec3 fineN = normal;
    #ifdef USE_INSTANCING
      fineAt = instanceMatrix * fineAt; fineN = mat3(instanceMatrix) * fineN;
    #endif
    vFineW2 = (modelMatrix * fineAt).xyz; vFineW = mat3(modelMatrix) * fineN;`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + W2 + PARS).replace('#include <normal_fragment_maps>', SURFACE).replace('#include <aomap_fragment>', LIGHT).replace('#include <opaque_fragment>', GRADE)
    // The cartoon steps of a sword become smooth light.
    .replace('#include <gradientmap_pars_fragment>', '#include <gradientmap_pars_fragment>\n#define getGradientIrradiance(n, l) mix(getGradientIrradiance(n, l), vec3(saturate(dot(n, l))), fine)');
}
// Every material there is, and every one that is made later. Some have a trick of their own already, and keep it.
const known = new WeakSet();
function learn() {
  T.Material.prototype.onBeforeCompile = function (s) { teach(s, this.type); };
  T.Material.prototype.onBeforeRender = function () {
    if (known.has(this)) return; known.add(this); if (!LIT.includes(this.type)) return;
    if (Object.hasOwn(this, 'onBeforeCompile')) { const was = this.onBeforeCompile; this.onBeforeCompile = function (s, r) { was.call(this, s, r); if (!this.transparent) teach(s, this.type); }; this.customProgramCacheKey = () => was.toString() + this.transparent; } this.needsUpdate = true;
  };
}

// ----------------------------------------------------- corners and coloured light ---
const Q = 4;                                                        // this many little squares on every tile
class Pools {
  constructor(world) {
    const W = this.w = world.cols * Q, H = this.h = world.rows * Q, n = W * H, dark = new Float32Array(n), light = new Float32Array(n * 3);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const s = world.grid[Math.floor(j / Q)][Math.floor(i / Q)]; dark[j * W + i] = s === 2 ? 1 : s ? 0.75 : 0; }
    for (const d of world.doors) for (const [x, z] of d.tiles) for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) dark[(z * Q + j) * W + x * Q + i] = 0.35;
    for (const r of [2, 3]) for (const [a, b, step, far] of [[W, H, 1, W], [H, W, W, 1]]) { const line = new Float32Array(a); for (let j = 0; j < b; j++) { let s = 0; for (let i = -r; i < a; i++) { if (i + r < a) s += dark[j * far + (i + r) * step]; if (i - r - 1 >= 0) s -= dark[j * far + (i - r - 1) * step]; if (i >= 0) line[i] = s / (Math.min(a - 1, i + r) - Math.max(0, i - r) + 1); } for (let i = 0; i < a; i++) dark[j * far + i * step] = line[i]; } }      // blurred twice
    // Everything that shines and stands still throws its colour around it.
    const c = new T.Color(); world.group.updateMatrixWorld(true); const at = new T.Vector3(); world.group.traverse(m => { const L = m.geometry?.userData.spots; if (!L) return; for (const [x, y, z, size, color] of L) { at.set(x, y, z).applyMatrix4(m.matrixWorld); if (at.y > 3.5 || Math.hypot(at.x - world.cols / 2, at.z - world.rows / 2) > 90) continue; c.set(color); const R = Math.min(3.6, 1.3 + size * 4) * Q, X = (at.x + 0.5) * Q, Z = (at.z + 0.5) * Q, k = Math.min(1.2, 0.2 + size * 1.6); for (let j = Math.max(0, Math.floor(Z - R)); j < Math.min(H, Z + R); j++) for (let i = Math.max(0, Math.floor(X - R)); i < Math.min(W, X + R); i++) { const d = Math.hypot(i - X, j - Z) / R; if (d >= 1) continue; const q = k * (1 - d * d) ** 2, o = (j * W + i) * 3; light[o] += c.r * q; light[o + 1] += c.g * q; light[o + 2] += c.b * q; } } });
    const out = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { const v = light[i * 3 + k]; out[i * 4 + k] = 255 * v / (1 + v); } out[i * 4 + 3] = Math.min(255, dark[i] * 255); }
    this.map = new T.DataTexture(out, W, H); this.map.minFilter = this.map.magFilter = T.LinearFilter; this.map.needsUpdate = true;
  }
  dispose() { this.map.dispose(); }
}

// --------------------------------------------------------------- halos ---
const SQUARE = new T.PlaneGeometry(1, 1), HALO = new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { fineTime: U.fineTime },
  vertexShader: 'attribute vec4 spot; attribute vec3 tint; varying vec2 vAt; varying vec3 vTint; void main() { vAt = position.xy * 2.0; vec4 p = modelViewMatrix * vec4(spot.xyz, 1.0); float big = length(modelMatrix[0].xyz), size = clamp(spot.w * 7.0, 0.3, 2.6) * big; p.xy += position.xy * size * length(viewMatrix[0].xyz); vTint = tint * smoothstep(0.35, 1.1, -p.z / length(viewMatrix[0].xyz)); p.z += min(0.12, -p.z * 0.2); gl_Position = projectionMatrix * p; }',
  fragmentShader: 'varying vec2 vAt; varying vec3 vTint; void main() { float d = length(vAt); if (d > 1.0) discard; float k = pow(1.0 - d, 2.4); gl_FragColor = vec4(vTint * k, k); }',
}); HALO.userData.shared = true;
function halo(mesh) {
  const L = mesh.geometry.userData.spots, g = new T.InstancedBufferGeometry(), c = new T.Color(), a = new Float32Array(L.length * 4), b = new Float32Array(L.length * 3); g.index = SQUARE.index.clone(); g.setAttribute('position', SQUARE.attributes.position.clone());      // its own square: throwing one halo away must not break the others
   g.instanceCount = L.length;
  L.forEach(([x, y, z, r, color], i) => { a.set([x, y, z, r], i * 4); c.set(color).convertLinearToSRGB(); b.set([c.r * 0.5, c.g * 0.5, c.b * 0.5], i * 3); }); g.setAttribute('spot', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('tint', new T.InstancedBufferAttribute(b, 3));
  g.boundingBox = new T.Box3(); mesh.geometry.computeBoundingSphere(); g.boundingSphere = mesh.geometry.boundingSphere.clone(); g.boundingSphere.radius += 0.6; mesh.geometry.addEventListener('dispose', () => g.dispose()); return g;
}

// ------------------------------------------------------------ on and off ---
export class Fine {
  constructor(game) { Object.defineProperty(detail, 'k', { get: () => this.force ?? this.round(), set: v => { this.force = v; }, configurable: true }); detail.men = MEN; detail.parts = PARTS; this.game = game; this.on = false; this.level = 0; }
  get here() { return this.on && this.level < 2; }
  set(on) {
    if (on && !this.ready) { this.ready = true; U.fineTex.value = patterns(); learn(); const r = this.game.renderer, draw = r.render; r.render = (scene, camera) => { this.before(scene); draw.call(r, scene, camera); this.after(); }; }
    this.on = on;
  }
  // Rounder shapes, and characters of clay, for what is built from now on. Not for the view from above, and fewer in a headset.
  round() { const { game: g } = this; return !this.here || g.state === 'workshop' ? 1 : g.vr?.on ? 1.25 : g.eyesOn[0] || (g.eyesOn[1] && g.count > 1) || g.extra || g.filming || g.state === 'ending' ? 1.6 : 1; }
  // The pictures for the album and the Workshop's little portraits are drawn somewhere else, and stay as they are.
  wanted(scene) { const { game: g } = this; if (!this.here || g.state === 'workshop' || g.renderer.getRenderTarget() && !g.renderer.xr.isPresenting) return false; return scene !== g.scene || g.state === 'title' || !!g.vr?.on || !!g.extra || !!g.world?.first; }
  before(scene) {
    const { game: g } = this, on = this.wanted(scene), { world: w } = g; U.fine.value = on ? 1 : 0; HALO.visible = on && this.level < 1; U.fineLite.value = this.level ? 1 : 0; ink().visible = !on; if (!on) return; U.fineTime.value = performance.now() / 1000 % 3600;
    const mine = scene === g.scene && w; if (mine && (this.world !== w || this.tall !== w.tall)) { this.pools?.dispose(); this.world = w; this.tall = w.tall; this.pools = new Pools(w); U.finePool.value = this.pools.map; U.fineBox.value.set(w.cols, w.rows, 1); } U.fineBox.value.z = mine ? 1 : 0; const paint = mine && (w.first && g.players[0]?.room?.theme || w.theme).paint; U.fineWood.value.set(paint === 'planks' ? 1 : 0, paint === 'planks' || w?.theme === THEMES.forest ? 1 : 0);
    let sky = null; scene.traverseVisible(m => { if (m.isHemisphereLight) sky ??= m; const q = m.isMesh && m.geometry.userData.spots; if (q && !m.userData.halo) { m.userData.halo = true; const h = new T.Mesh(m.geometry.userData.halo ??= halo(m), HALO); h.raycast = () => {}; (this.fresh ??= []).push([m, h]); } }); for (const [m, h] of this.fresh || []) m.add(h); this.fresh = null;
    const back = scene.background?.isColor ? scene.background : null; if (sky) { U.fineSky.value.copy(sky.color).multiplyScalar(0.75); U.fineEarth.value.copy(sky.groundColor); } const m = U.fineMist.value, c = (this.tint ??= new T.Color()).copy(back || U.fineSky.value).lerp(U.fineSky.value, 0.25); m.set(c.r, c.g, c.b, mine ? (w.theme.dark ? 0.5 : g.extra?.above ? 0 : 0.14) : 0.25);
  }
  after() { U.fine.value = 0; HALO.visible = false; ink().visible = true; }
}
