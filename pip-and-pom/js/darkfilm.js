// ---------------------------------------------------------------------------
// darkfilm.js: the film in the Tanglewood, after The Nightwhisper is beaten.
//
//    0 s  it falls, and its mask cracks      14 s  the mask bursts: it was Krampus all along!
//    7 s  the vines pull it up into the air  17 s  "I always come back!"
//   10 s  it twists and changes              27 s  the last battle begins (in the game, not here)
//
// It works like ending.js: every pose comes from one number, the time.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add } from '../../game/js/models.js';
import { HEROES } from './config.js';
import { heroModel, person, thing } from './models.js';
import { vine, curl } from './creatures.js';
import { melt, Effects, Paint, SWAY, swayTime } from './build.js';
import { THEMES, paintRot } from './themes.js';
import { again, FilmCats } from './filmcats.js';
import { sfx, music, say, hush, loadVoices } from './audio.js';

export const CHANGE = 14, FIGHT = 27.5;
export const ramp = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const TEAL = 0x5cffd8, VIOLET = 0xb48cff, MOON = 0xf6ecc4, FIRE = 0xff7a2c;
const SAYS = {                                                              // something else every time
  hello: [['Surprise! It was me all along. Krampus!', 'krampus-2'], ['Surprise! Me again! Did you miss me?', 'krampus-8'], ['Ta da! It is always me! You never learn!', 'krampus-9']],
  back: [['I always come back!', 'krampus-3'], ['This time I brought snacks!', 'krampus-10'], ['I really need a better hobby!', 'krampus-11']],
};
const SHOTS = [
  [0, [2.6, 2.6, 8.4], [1.4, 2.2, 6.6], [0, 1.7, 0], [0, 1.5, 0]],
  [3.4, [-1, 2.5, 4], [-0.5, 2.6, 3.3], [0, 2.5, 0], [0, 2.4, 0]],
  [7, [5.2, 0.7, 5], [3.4, 0.6, 6], [0, 2, 0], [0, 3.2, 0]],
  [10.4, [0, 1.9, 5.6], [0, 2.8, 4.2], [0, 3.4, 0], [0, 3.6, 0]],
  [14, [-3.4, 0.8, 6.4], [-1.6, 0.9, 5.4], [0, 2.6, 0], [0, 1.9, 0]],
  [16.8, [1.1, 1.6, 4], [0.5, 2.3, 3.4], [0, 2.7, 0.2], [0, 2.75, 0.2]],
  [21.6, [0.8, 0.8, 2], [0.1, 1, 2.4], [0, 1.1, 5.2], [0, 1.1, 5.2]],
  [23.6, [-4.6, 1.2, 4.6], [-3, 1, 5.8], [0, 2.1, 0], [0, 2.3, 0.6]],
];

export class DarkFilm {
  constructor(game, onEnd, take = 0) {
    this.game = game; this.onEnd = onEnd; this.take = take; this.t = 0; this.shake = 0; this.bolt = 0; this.talking = 0; this.own = []; this.words = document.getElementById('film-text'); this.words.textContent = '';
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(40, 1, 0.1, 160); this.fx = new Effects(this.scene, [document.createElement('div')], () => []); this.buildStage();
    this.elves = game.stats.map((s, i) => { const m = heroModel(i, HEROES[i].color, s.outfit); m.side = game.stats.length === 1 ? 0 : i ? 1 : -1; this.scene.add(m.root); return m; });
    this.cats = new FilmCats(this); this.cast(); this.plan = this.events().sort((a, b) => a[0] - b[0]); this.pose();
  }
  // Where the camera is, and when the film stops. finalfilm.js uses the same stage with its own.
  get shots() { return SHOTS; }
  get end() { return FIGHT; }
  cast() {
    const W = this.whisper = person('nightwhisper'), K = this.krampus = person('krampus'); this.paints = [new Paint(W.root), new Paint(K.root)]; this.scene.add(W.root, K.root); K.root.visible = false; const silly = again([null, 'bigstar', 'present', 'heart'], this.take); if (silly) { const o = thing(silly); o.position.set(0, silly === 'present' ? 0.3 : 0.62, 0); o.scale.setScalar(silly === 'heart' ? 0.8 : 1); K.p.head.add(o); }          // it was stuck to his head under the mask
    this.hat = thing('hat'); this.hat.scale.setScalar(1.25); this.hat.visible = false; this.scene.add(this.hat);
    this.shards = Array.from({ length: 12 }, (_, i) => { const m = new T.Mesh(this.keep(new T.SphereGeometry(0.12 + i % 3 * 0.05, 8, 6)), this.keep(new T.MeshBasicMaterial({ color: i % 4 ? MOON : VIOLET }))); m.visible = false; m.scale.z = 0.4; this.scene.add(m); const a = i * 0.524; return { m, x: Math.sin(a) * (2 + i % 3), y: 1 + i % 4, z: Math.cos(a) * (2 + i % 3) * 0.8 + 0.6 }; });
  }
  keep(x) { this.own.push(x); return x; }

  buildStage() {
    const s = this.scene, g = new T.Group(), wavy = new T.Group(), C = THEMES.whisper.strands; s.background = new T.Color(0x0d0a18); s.fog = new T.Fog(0x0d0a18, 11, 48);
    { const c = document.createElement('canvas'); c.width = c.height = 1400; let q = 4242; paintRot(c.getContext('2d'), 1400, 1400, THEMES.whisper, () => (q = q * 16807 % 2147483647) / 2147483647, true); const map = this.keep(new T.CanvasTexture(c)); map.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(this.keep(new T.CircleGeometry(15, 40)), this.keep(new T.MeshLambertMaterial({ map }))); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; s.add(m); }
    for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 8.5 + i % 5 * 1.2, k = 0.7 + i * 7 % 5 * 0.3; if (Math.cos(a) * r > 5) continue; add(g, 'gem', [0.9, 1], THEMES.whisper.heap[i % 4], [Math.sin(a) * r, 0.2 * k, Math.cos(a) * r], { rot: [i, i * 2, 0], scale: [k * 1.3, k, k * 1.2] }); }
    for (let k = 0; k < 7; k++) vine(g, Array.from({ length: 15 }, (_, i) => { const a = k * 0.8976 + i * 0.13, r = 1.2 + i * 0.52; return [Math.sin(a) * r + Math.sin(i * 1.7 + k * 3) * 0.35, 0.05, Math.cos(a) * r + Math.cos(i * 2.1 + k) * 0.35]; }), 0.08 + k % 3 * 0.07, 0.03, C[k % 4], 3);
    for (let i = 0; i < 26; i++) { const a = 0.75 + i / 25 * 4.8, r = 7 + i % 3 * 1.1; vine(wavy, curl(Math.sin(a + Math.PI / 5) * r, 0, Math.cos(a + Math.PI / 5) * r, -Math.sin(a) * (1.5 + i % 4 * 0.5), -Math.cos(a) * (1.5 + i % 4 * 0.5), 3 + i * 7 % 5 * 0.8, 12), 0.34, 0.06, C[i % 4], 2); }
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, r = 17 + i * 5 % 7 * 2.4, h = 9 + i * 3 % 5 * 2.5; vine(g, [[Math.sin(a) * r, -5, Math.cos(a) * r], [Math.sin(a + 0.05) * r, h * 0.3, Math.cos(a + 0.05) * r], [Math.sin(a - 0.04) * r, h * 0.65, Math.cos(a - 0.04) * r], [Math.sin(a + 0.1) * r, h, Math.cos(a + 0.1) * r]], 1.1, 0.25, 0x1c1628, 1); }
    for (let i = 0; i < 9; i++) { const a = 1.2 + i * 0.52, x = Math.sin(a) * 6, z = Math.cos(a) * 6; add(g, 'cyl', [0.1, 0.15, 0.6, 8], 0xcbb9d9, [x, 0.3, z]); add(g, 'dome', [0.42], i % 2 ? 0x2f8a86 : 0x5b3a9c, [x, 0.5, z]); add(g, 'sph', [0.08, 8], i % 2 ? TEAL : VIOLET, [x, 0.88, z + 0.12], { glow: 1 }); }
    for (const q of [g, wavy]) { melt(q); q.traverse(m => { if (m.isMesh) this.keep(m.geometry); }); s.add(q); } wavy.children.forEach(m => { m.material = SWAY; m.frustumCulled = false; });
    const geo = this.keep(new T.BufferGeometry()); geo.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 260 }, (_, i) => [Math.sin(i * 7.1) * 11, (i * 0.618 % 1) * 9, Math.cos(i * 4.3) * 11]).flat(), 3)); this.dust = new T.Points(geo, this.keep(new T.PointsMaterial({ color: 0x9affe0, size: 0.07 }))); this.dust.frustumCulled = false; s.add(this.dust);
    this.sky = new T.HemisphereLight(0xa9b8ff, 0x3a2f66, 1.5); const sun = this.sun = new T.DirectionalLight(0xcfe0ff, 1.7); sun.position.set(-5, 10, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.04; Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); const rim = new T.DirectionalLight(0x8a5cff, 1.6); rim.position.set(3, 5, -9);
    this.glow = new T.PointLight(VIOLET, 0, 16, 1.3); this.lamp = new T.PointLight(0xffc987, 9, 7, 1.4); s.add(this.sky, sun, rim, this.glow, this.lamp);
  }
  events() {
    const talk = (at, long, words, file) => loadVoices([file]) || [[at, () => { say(file); this.words.textContent = words; this.talking = at + long; }], [at + long + 0.4, () => { this.words.textContent = ''; }]], flash = at => [at, () => { this.bolt = 1; sfx('thunder'); this.shake = 0.25; }], up = (y, o) => this.fx.burst(0, y, 0, { spread: 0.6, life: 1.3, ...o });
    return [
      [0, () => { music(''); sfx('wind'); }], [1.2, () => { sfx('thump'); this.shake = 0.25; }], [2.6, () => { sfx('ice'); up(2.6, { n: 14, colors: [MOON], speed: 3 }); }], ...talk(3.5, 3.1, 'You broke... my mask...', 'krampus-1'), [5.2, () => sfx('ice')],
      [7, () => { sfx('root'); sfx('whisper'); }], [8.4, () => sfx('wind')], flash(9.6), ...[10.6, 11.4, 12, 12.5, 12.9, 13.2, 13.5].map(a => [a, () => { sfx('thump'); this.paints[0].flash(); this.shake = 0.12 + (a - 10) * 0.05; up(3.3, { n: 14, colors: [VIOLET, FIRE, MOON], speed: 6 }); }]),
      [CHANGE, () => { sfx('boom'); sfx('roar'); this.game.whiteOut(); this.shake = 0.7; up(2.6, { n: 180, colors: [0x3a2a7a, VIOLET, FIRE, MOON, 0x3d2b38], speed: 9, up: 7, size: 0.15, life: 1.8 }); }], [15.3, () => { sfx('thump'); this.shake = 0.5; this.fx.burst(0, 0.1, 0, { n: 40, colors: [0x5a3f6b, FIRE], speed: 6, up: 2 }); }],
      ...talk(16.9, 4.4, ...again(SAYS.hello, this.take)), flash(18.6), [21.8, () => sfx('good')], [22.8, () => sfx('item')],
      ...talk(23.7, 3.3, ...again(SAYS.back, this.take)), flash(25.4), [FIGHT, () => this.onEnd()],
    ];
  }
  pose() {
    const { t } = this, W = this.whisper, K = this.krampus, talk = t < this.talking ? Math.abs(Math.sin(t * 9)) * Math.abs(Math.sin(t * 3.1)) : 0;
    const fall = ramp(t, 0.5, 1.4) * (1 - ramp(t, 7, 9)), up = ramp(t, 7, 10), twist = ramp(t, 10, CHANGE); W.root.visible = t < CHANGE;
    W.root.position.set(Math.sin(t * 38) * 0.07 * twist, -0.5 * fall + up * 1.3 + Math.sin(t * 2) * 0.08, 0); W.root.rotation.set(0.12 * fall, twist * twist * 9, Math.sin(t * 5) * 0.1 * fall + Math.sin(t * 31) * 0.08 * twist); W.root.scale.set(1 - 0.25 * twist + Math.sin(t * 27) * 0.12 * twist, 1 + 0.25 * twist, 1 - 0.25 * twist + Math.sin(t * 33) * 0.12 * twist);
    W.p.head.rotation.set(0.45 * fall - talk * 0.15 - 0.5 * up, 0, Math.sin(t * 1.7) * 0.08); W.p.armL.rotation.set(-0.5 - up * 1.6, 0, 0.2 + up * 0.6); W.p.armR.rotation.set(-0.5 - up * 1.6, 0, -0.2 - up * 0.6); W.p.ring.rotation.y = t * (1 + twist * 9); W.p.hat.visible = t < CHANGE;
    const land = ramp(t, CHANGE, 15.3), roar = ramp(t, 15.4, 15.9) * (1 - ramp(t, 16.5, 17)), laugh = ramp(t, 23.6, 24); K.root.visible = t >= CHANGE; K.root.position.set(0, (1 - land * land) * 1.9, ramp(t, 24, 26.5) * 0.9); K.root.rotation.set(0, 0, 0); K.root.scale.setScalar(mix(0.55, 1.15, ramp(t, CHANGE, 14.7)));
    const step = Math.sin(t * 6) * (t > 24 && t < 26.5 ? 0.4 : 0); K.p.legL.rotation.x = step - 0.5 * (1 - land); K.p.legR.rotation.x = -step + 0.4 * (1 - land); K.p.armL.rotation.set(-2.4 * roar - 0.35 - talk * 0.4 - laugh * 0.9, 0, 0.35 + roar * 0.5); K.p.armR.rotation.set(-2.4 * roar - 0.35 + talk * 0.3 - laugh * 0.5, 0, -0.35 - roar * 0.5); K.p.head.rotation.set(-0.5 * roar - talk * 0.2 + 0.08, Math.sin(t * 1.2) * 0.12, 0); K.p.body.rotation.x = -0.15 * roar + (t > 23.6 && t < this.talking ? Math.sin(t * 20) * 0.04 : 0);
    const h = Math.max(0, t - CHANGE); this.hat.visible = t >= CHANGE; const hy = Math.max(0.12, 3.6 + h * 5 - h * h * 5.2); this.hat.position.set(Math.min(h, 1.7) * 1.5, hy, Math.min(h, 1.7) * 0.7); this.hat.rotation.set(0.1, h * (hy > 0.13 ? 5 : 0), hy > 0.13 ? h * 3 : 0.3);
    this.shards.forEach(q => { q.m.visible = h > 0; q.m.position.set(q.x * h * 1.1, Math.max(0.05, 3 + q.y * h * 1.8 - h * h * 5), q.z * h * 1.1); q.m.rotation.x = h * 7; });
    this.elves.forEach((e, i) => {
      const { root: r, p: q, side } = e, scared = ramp(t, 9.4, 10) * (1 - ramp(t, 21.4, 21.9)), brave = ramp(t, 22.3, 22.8), back = ramp(t, CHANGE, 14.6) * (1 - ramp(t, 22, 23)); r.position.set(side * 0.95 + (side ? 0 : 0.4), Math.abs(Math.sin(t * 22)) * 0.04 * scared, 5 + back * 0.7); r.rotation.set(0, Math.PI - side * 0.15, 0);
      q.head.rotation.x = -0.32 * scared - 0.1; q.head.rotation.y = side * 0.7 * ramp(t, 21.6, 22) * (1 - ramp(t, 22.4, 22.7)); q.body.rotation.x = -0.14 * scared + 0.12 * brave; q.armL.rotation.x = -1.3 * scared - 0.3 * brave; q.armR.rotation.x = mix(-1.3 * scared, -2.5, brave); q.armL.rotation.z = 0.12; q.armR.rotation.z = -0.12; q.cape.rotation.x = 0.15 + scared * 0.5 + Math.sin(t * 6 + i) * 0.08; if (q.star) q.star.rotation.y = t * 2;
    });
    this.cats.pose(t, this.elves, { scared: ramp(t, 9.4, 10) * (1 - ramp(t, 21.4, 21.9)) }); this.glow.color.set(t < CHANGE ? VIOLET : FIRE); this.glow.intensity = up * 12 * (t < CHANGE ? 1 + twist : 0.9) + Math.sin(t * 13) * 2 * up; this.glow.position.set(0, 1.6, 2); this.lamp.position.set(0, 2, 5.6);
  }
  step(dt) {
    this.t += dt; swayTime.value += dt * (1 + 3 * ramp(this.t, 9, 13)); while (this.plan.length && this.plan[0][0] <= this.t) this.plan.shift()[1](); if (this.over) return;
    this.pose(); this.paints.forEach(p => p.update(dt)); this.fx.update(dt); this.shake = Math.max(0, this.shake - dt * 0.6); this.bolt = Math.max(0, this.bolt - dt * 3);
    const a = this.dust.geometry.attributes.position, pull = ramp(this.t, 8, 13) * (this.t < CHANGE ? 1 : 0); for (let i = 0; i < a.count; i++) { const x = a.getX(i), z = a.getZ(i), w = dt * (0.1 + pull * 2.2); let y = a.getY(i) + dt * (0.3 + i % 4 * 0.15); if (y > 9) y = 0; a.setXYZ(i, x + z * w, y, z - x * w); } a.needsUpdate = true;
  }
  skip() { if (this.t >= FIGHT) return; hush(); this.words.textContent = ''; this.talking = 0; this.t = FIGHT; this.plan = this.plan.filter(([at]) => at >= FIGHT); }
  draw(r, w, h) {
    const { t, camera: c } = this, wide = w / h, S = this.shots, n = Math.max(0, S.findLastIndex(s => t >= s[0])), s = S[n], k = ramp(t, s[0], S[n + 1]?.[0] ?? this.end), v = (a, b) => a.map((q, i) => mix(q, b[i], k)), at = v(s[1], s[2]), to = v(s[3], s[4]), j = () => (Math.random() - 0.5) * this.shake;
    c.position.set(at[0] + j(), at[1] + j(), at[2] + j()); c.lookAt(...to); c.aspect = wide; c.fov = 2 * Math.atan(0.36 * Math.max(1, 1.5 / wide)) * 180 / Math.PI; c.updateProjectionMatrix(); this.sky.intensity = 1.5 + this.bolt * 4 + (this.dawn || 0); this.sun.intensity = 1.7 + this.bolt * 2; r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.render(this.scene, c);
  }
  dispose() { this.over = true; hush(); this.fx.clear(); this.words.textContent = ''; this.own.forEach(x => x.dispose()); this.sun.shadow.map?.dispose(); }
}
