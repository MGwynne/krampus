// ---------------------------------------------------------------------------
// coat.js: covered in gravy! It is painted on by the graphics chip, on top of whatever somebody is made of, so it fits every
// baddie and every boss. It starts at the top of the head, runs down in long drips, and lies thick on everything that looks up.
// It is a little bit outside the body, so it has a real edge. After a while it all slides off again.
//   coat.pour(0.3)   a bit more gravy        coat.sick = 1   green in the face: poisoned (elements.js)
// Each baddie has its own copy of the materials (they share one program), because everybody is covered a different amount.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';

const STAYS = 4.5, SLIDES = 1.6;                        // seconds
const clock = { get value() { return performance.now() / 1000 % 3600; } };
// How much gravy is there at a place on the body? "at" is measured from the feet, whatever size or way round somebody is.
const SHARED = `
uniform float gLevel, gOff, gTop, gSeed, gSick, gTime; varying vec3 vCoat; varying vec3 vCoatN;
float gDrip(vec2 p) { p = p * (15.0 / sqrt(gTop)) + gSeed; float s = sin(p.x + sin(p.y * 0.7)) * 0.5 + sin(p.y * 1.15 + sin(p.x * 0.6) + 1.7) * 0.5; return smoothstep(-0.75, 0.85, s); }
float gDeep(vec3 at, float up) { float d = gDrip(at.xz), y = at.y / gTop + 0.2 * max(0.0, up); return min(y - (1.1 - gLevel * (0.5 + 0.72 * d)), (1.12 - gOff * (0.72 + 0.75 * (1.0 - d))) - at.y / gTop + step(gOff, 0.001)); }
`;
const VERTEX = `#include <begin_vertex>
vCoat = (gRoot * modelMatrix * vec4(transformed, 1.0)).xyz; vCoatN = normalize(mat3(gRoot) * mat3(modelMatrix) * objectNormal);
transformed += objectNormal * 0.035 * smoothstep(0.0, 0.09, gDeep(vCoat, vCoatN.y)) * step(0.001, gLevel);`;
const FRAGMENT = `#include <normal_fragment_maps>
if (gSick > 0.0) { float green = gSick * (0.42 + 0.16 * sin(gTime * 5.0 + vCoat.y * 7.0)); float grey = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.5, 0.05) * (0.35 + grey * 1.3), green); }
if (gLevel > 0.001) {
  float deep = gDeep(vCoat, vCoatN.y), wet = smoothstep(0.0, 0.018, deep);
  if (wet > 0.0) {
    // Round at the edge, and a bit lumpy everywhere. The bumps come from how the thickness changes from one dot to the next.
    vec3 q = vCoat * 9.0 - vec3(0.0, -gTime * 0.35, 0.0); float lump = sin(q.x + sin(q.y)) * sin(q.y * 0.9 + q.z) * 0.5, high = (1.0 - exp(-deep * 22.0)) * 0.05 + lump * 0.006;
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1); vec2 dh = clamp(vec2(dFdx(high), dFdy(high)), -0.03, 0.03); vec3 bent = normalize(abs(det) * normal - sign(det) * (dh.x * r1 + dh.y * r2) + 1e-6); normal = normalize(mix(normal, bent, wet));
    vec3 thin = vec3(0.46, 0.2, 0.048), thick = vec3(0.27, 0.1, 0.022); diffuseColor.rgb = mix(diffuseColor.rgb, mix(thin, thick, smoothstep(0.0, 0.25, deep) * 0.8 + lump * 0.25), wet); diffuseColor.a = mix(diffuseColor.a, 1.0, wet); roughnessFactor = mix(roughnessFactor, 0.16, wet); metalnessFactor *= 1.0 - wet;
    vec3 eye = normalize(vViewPosition), lamp = normalize((viewMatrix * vec4(0.35, 1.0, 0.55, 0.0)).xyz); totalEmissiveRadiance += wet * vec3(1.0, 0.86, 0.62) * (pow(saturate(dot(normal, normalize(lamp + eye))), 42.0) * 0.55 + pow(1.0 - saturate(dot(normal, eye)), 3.0) * 0.09);
  }
}`;
function wear(own, U) {
  const m = own.clone(); m.userData = { ...own.userData }; const was = Object.hasOwn(own, 'onBeforeCompile') ? own.onBeforeCompile : null;
  m.onBeforeCompile = function (s, r) { was?.call(this, s, r); Object.assign(s.uniforms, U); s.vertexShader = 'uniform mat4 gRoot;\n' + SHARED + s.vertexShader.replace('#include <begin_vertex>', VERTEX); s.fragmentShader = SHARED + s.fragmentShader.replace('#include <normal_fragment_maps>', FRAGMENT); };
  const key = `coat${was ? was.toString().length : ''}`; m.customProgramCacheKey = () => key; return m;
}
const BOX = new T.Box3(), SIZE = new T.Matrix4();
export class Coat {
  constructor(root) {
    root.updateWorldMatrix(true, true); BOX.makeEmpty(); root.traverse(m => { if (m.isMesh && m.visible && !m.material.transparent) BOX.expandByObject(m); }); const back = new T.Matrix4(), top = Math.max(0.5, (BOX.max.y - root.position.y) / (root.scale.y || 1));
    this.level = this.want = this.off = this.sick = this.left = 0; const me = this; this.made = new Map();
    this.uniforms = { gTop: { value: Number.isFinite(top) ? top : 1.5 }, gSeed: { value: Math.random() * 9 }, gTime: clock, gLevel: { get value() { return me.level; } }, gOff: { get value() { return me.off; } }, gSick: { get value() { return me.sick; } }, gRoot: { get value() { return Math.abs(root.matrixWorld.determinant()) < 1e-9 ? SIZE : back.copy(root.matrixWorld).invert(); } } };
  }
  pour(n) { if (this.off > 0.35) { this.level = this.want = 0; } this.off = 0; this.want = Math.min(1, this.want + n); this.left = STAYS; }
  get on() { return this.want > 0 || this.sick > 0; }
  // Eyes that glow stay clean, so somebody looks out of the gravy.
  of(own) { if (!own.isMeshStandardMaterial) return own; if (!this.made.has(own)) this.made.set(own, wear(own, this.uniforms)); return this.made.get(own); }
  update(dt) { if (!this.want) return; this.level += (this.want - this.level) * Math.min(1, dt * 3.5); if ((this.left -= dt) < 0) { this.off = Math.min(1, this.off + dt / SLIDES); if (this.off >= 1) this.want = this.level = this.off = 0; } }
  dispose() { for (const m of this.made.values()) m.dispose(); this.made.clear(); }
}
