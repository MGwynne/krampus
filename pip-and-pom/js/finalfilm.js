// ---------------------------------------------------------------------------
// finalfilm.js: the very last film, after the last battle with Krampus.
//
//    0 s  Krampus gets up again             13 s  the elf's arms open wide, and so do his
//    4 s  the elf shuts out the noise...    18 s  he screams
//    7 s  ...and rises off the ground       BOOM  he bursts into glitter
//   10 s  hands out: Krampus is lifted up   PARTY the elves land and jump for joy
//
// It borrows the stage from darkfilm.js. Every pose comes from one number, the time.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { person } from './models.js';
import { Paint } from './build.js';
import { DarkFilm, ramp } from './darkfilm.js';
import { again } from './filmcats.js';
import { sfx, music, say, hush, loadVoices } from './audio.js';

export const BOOM = 21, PARTY = 26, END = 28.5;
const GLITTERS = [[0xffc93c, 0xffe9a0, 0xff5fa8, 0x5cffd8, 0xb48cff, 0xffffff, 0xff4b5c, 0x4da6ff], [0xffc93c, 0xffe9a0, 0xffffff, 0xffb02e, 0xfff6d8, 0xffd96b, 0xffffff, 0xff9f3a], [0x4da6ff, 0x8fdcff, 0xffffff, 0x5cffd8, 0xcfeeff, 0xb48cff, 0x3d7be0, 0xffffff], [0xff4b5c, 0x4be07a, 0xffffff, 0xff8a9a, 0x9ff0b4, 0xffc93c, 0xe2273b, 0x2fae55]], LOTS = 1100, NIGHT = new T.Color(0x0d0a18), DAWN = new T.Color(0x4a4a8c);
const SAYS = { stop: [['You can not stop me!', 'krampus-4'], ['Oh no. Not the floating again!', 'krampus-12']], down: [['Hey! Put me down!', 'krampus-5'], ['Stop! I get so dizzy up here!', 'krampus-13']] };
const SHOTS = [
  [0, [3.6, 1.8, 7.4], [2.4, 1.6, 6.2], [0, 1.5, 0.4], [0, 1.7, 0.4]],
  [4.4, [0.7, 0.9, 2.2], [0.1, 1, 2.6], [0, 0.95, 5], [0, 0.95, 5]],
  [7, [2.6, 0.35, 1.9], [1.9, 0.4, 1.6], [0, 1, 5], [0, 2, 5]],
  [9.8, [2.9, 2.9, 9], [2.4, 3, 9.3], [0, 1.9, 0], [0, 2.9, 0]],
  [13.4, [3.6, 0.6, 5.4], [2.7, 0.8, 6.2], [0, 3, 0], [0, 3.8, 0]],
  [16.4, [8.8, 2.4, 4.4], [8.1, 2.6, 4], [0, 3.3, 1.8], [0, 3.4, 1.8]],
  [18.4, [0.7, 3.4, 4.8], [0.2, 4, 3.6], [0, 4.7, 0], [0, 4.7, 0]],
  [BOOM, [3.3, 1.6, 9.6], [2.6, 1.7, 9], [0, 3.4, 0], [0, 2.6, 1]],
  [24, [0.3, 1.3, 1.1], [0, 1.4, 1.5], [0, 1.5, 5], [0, 1.1, 5]],
];

export class FinalFilm extends DarkFilm {
  get shots() { return SHOTS; }
  get end() { return END; }
  cast() {
    this.krampus = person('krampus'); this.krampus.root.scale.setScalar(1.15); this.paints = [new Paint(this.krampus.root)]; this.scene.add(this.krampus.root); this.at = new T.Object3D(); if (this.krampus.p.whip) this.whip = this.krampus.p.whip;
    this.mouth = new T.Mesh(this.keep(new T.SphereGeometry(0.1, 14, 10)), this.keep(new T.MeshBasicMaterial({ color: 0x1a0408 }))); this.mouth.position.set(0, -0.19, 0.31); this.krampus.p.head.add(this.mouth);
    const g = this.glitter = this.keep(new T.InstancedMesh(this.keep(new T.PlaneGeometry(0.1, 0.1)), this.keep(new T.MeshBasicMaterial({ side: T.DoubleSide })), LOTS)), c = new T.Color(); for (let i = 0; i < LOTS; i++) g.setColorAt(i, c.set(again(GLITTERS, this.take)[i % 8])); g.frustumCulled = false; this.scene.add(g);
    if (this.take) { this.tiny = person('krampus'); this.tiny.root.scale.setScalar(0.17); this.tiny.root.visible = false; this.scene.add(this.tiny.root); }                // the next times, a very small Krampus runs away from the glitter
  }
  events() {
    const talk = (at, long, words, file) => loadVoices([file]) || [[at, () => { say(file); this.words.textContent = words; this.talking = at + long; }], [at + long + 0.4, () => { this.words.textContent = ''; }]];
    return [
      [0, () => { music(''); sfx('wind'); }], [0.7, () => { sfx('thump'); this.shake = 0.2; }], ...talk(1.4, 2.7, ...again(SAYS.stop, this.take)), [4.6, () => sfx('good')], [5.6, () => sfx('shield')], [7, () => { sfx('portal'); sfx('wind'); }], [8.4, () => sfx('magic')],
      [10, () => { sfx('portal'); this.shake = 0.15; }], ...talk(10.6, 2.6, ...again(SAYS.down, this.take)), [13.5, () => { sfx('dash'); sfx('magic'); this.shake = 0.3; this.paints[0].flash(); }], [15, () => sfx('wind')],
      ...[16.4, 17.3, 18, 18.6, 19.1, 19.5, 19.9, 20.2, 20.5, 20.8].map(a => [a, () => { sfx('thump'); this.paints[0].flash(); this.shake = 0.1 + (a - 16) * 0.05; }]), ...talk(18.3, 2.4, 'NOOOOOOOO!', 'krampus-6'), [18.3, () => sfx('scream')],
      [BOOM, () => { hush(); this.words.textContent = ''; this.talking = 0; sfx('boom'); sfx('pop'); sfx('bells'); this.game.whiteOut(); this.shake = 0.8; }], [BOOM + 0.7, () => sfx('ice')], [BOOM + 1.6, () => sfx('ice')], [BOOM + 2.6, () => sfx('bells')], [24.9, () => sfx('land')],
      [PARTY, () => { music('victory'); sfx('level'); }], [END, () => this.onEnd()],
    ];
  }
  pose() {
    const { t } = this, K = this.krampus.root, p = this.krampus.p, talk = t < this.talking ? Math.abs(Math.sin(t * 9)) * Math.abs(Math.sin(t * 3.1)) : 0, rise = ramp(t, 7, 9.4) * (1 - ramp(t, 23.2, 24.9)), lift = ramp(t, 10, 13), wide = ramp(t, 13.4, 14.1), scream = ramp(t, 18.1, 18.5), burst = t >= BOOM;
    // Krampus: down on his knees, up again, then helpless in the air
    const kneel = 1 - ramp(t, 1.2, 2.2), kick = lift * (1 - wide), shiver = wide * (0.015 + 0.05 * ramp(t, 16, BOOM)); K.visible = !burst; K.position.set(Math.sin(t * 47) * shiver, -0.45 * kneel + lift * 2.1 + Math.sin(t * 1.9) * 0.1 * lift, Math.cos(t * 41) * shiver); K.rotation.set(-0.12 * lift, Math.sin(t * 1.1) * 0.12 * lift, Math.sin(t * 3) * 0.12 * kick); K.scale.setScalar(1.15 * (1 + 0.14 * ramp(t, 19.4, BOOM)));
    p.legL.rotation.set(1.3 * kneel + Math.sin(t * 13) * 0.8 * kick - 0.1 * wide, 0, -0.75 * wide); p.legR.rotation.set(1.3 * kneel - Math.sin(t * 13) * 0.8 * kick - 0.1 * wide, 0, 0.75 * wide);
    const boast = ramp(t, 1.6, 2) * (1 - ramp(t, 4.2, 4.6)); p.armL.rotation.set(-0.3 - boast * 1.6 - talk * 0.3 * (1 - wide) + Math.sin(t * 11) * 0.7 * kick, 0, 0.3 + 0.3 * boast + 1.75 * wide + Math.sin(t * 23) * 0.05 * wide); p.armR.rotation.set(-0.3 - boast * 1.6 + talk * 0.3 * (1 - wide) - Math.sin(t * 11) * 0.7 * kick, 0, -0.3 - 0.3 * boast - 1.75 * wide + Math.sin(t * 21) * 0.05 * wide);
    p.body.rotation.x = 0.25 * kneel - 0.12 * wide; p.head.rotation.set(0.35 * kneel - talk * 0.2 - 0.32 * scream + 0.3 * kick, Math.sin(t * 5) * 0.3 * kick + Math.sin(t * 29) * 0.07 * scream, 0); this.mouth.visible = scream > 0; this.mouth.scale.set(1.15, 0.2 + scream * (1.25 + Math.sin(t * 31) * 0.15), 0.6); if (this.whip) this.whip.visible = t < 10.4; p.tongue.scale.set(1.3 + 0.3 * scream, 1 + 0.5 * scream, 0.5);
    // the elves: a deep breath, up into the air, both hands out, then open wide
    const calm = ramp(t, 4.8, 5.5) * (1 - ramp(t, 6.5, 7.2)), reach = ramp(t, 9, 10) * (1 - ramp(t, 22.4, 23.6)), joy = ramp(t, 25.2, 25.8);
    this.elves.forEach((e, i) => {
      const { root: r, p: q, side } = e, hop = joy * Math.abs(Math.sin((t - 25.2) * 5 + i * 1.57)), push = Math.sin(t * 30 + i) * 0.03 * wide * reach; q.sword.visible = t < 5.4;
      r.position.set(side * 1.05, rise * (1.25 + Math.sin(t * 1.8 + i) * 0.09) + hop * 0.6, 5); r.rotation.set(0.1 * reach, Math.PI - side * 0.12, 0);
      q.head.rotation.x = 0.4 * calm - 0.2 * reach; q.head.rotation.y = side * 0.5 * joy * Math.max(0, Math.sin(t * 2)); q.body.rotation.x = 0.08 * reach; for (const [arm, s] of [[q.armL, 1], [q.armR, -1]]) arm.rotation.set(-1.55 * reach - 2.8 * joy + push - 0.3 * calm, 0, s * (0.12 + 0.35 * rise * (1 - reach) + 0.55 * wide * reach + 0.25 * joy));
      q.legL.rotation.x = 0.35 * rise + Math.sin(t * 1.6 + i) * 0.08 * rise; q.legR.rotation.x = 0.12 * rise - Math.sin(t * 1.6 + i) * 0.08 * rise; q.cape.rotation.x = 0.15 + rise * (0.85 + Math.sin(t * 7 + i) * 0.16) + hop * 0.4; if (q.star) q.star.rotation.y = t * 2;
    });
    const fly = this.take % 2 ? rise : 0; this.cats.pose(t, this.elves, { scared: 0.6 * ramp(t, 13, 14) * (1 - ramp(t, 22, 23)), joy, fly, back: 0.2 });
    if (this.tiny) { const k = (t - PARTY + 0.6) / 3.4, { root: r, p: q } = this.tiny, s = Math.sin(t * 24); r.visible = k > 0 && k < 1; r.position.set(-2.4 + k * 4.8, Math.abs(s) * 0.05, 3.9); r.rotation.y = Math.PI / 2; q.legL.rotation.x = s; q.legR.rotation.x = -s; q.armL.rotation.x = q.armR.rotation.x = -2.6; const c = this.cats.L[0]; if (c && r.visible) { c.root.position.set(r.position.x - 0.9, Math.abs(Math.cos(t * 12)) * 0.08, 3.95); c.root.rotation.set(0, Math.PI / 2, 0); } }          // ...and the cat runs after it
    this.sparkle(t, K.position.y); const day = this.dawn = ramp(t, BOOM + 0.6, PARTY); this.dawn *= 1.3; this.scene.background.copy(NIGHT).lerp(DAWN, day); this.scene.fog.color.copy(this.scene.background);
    this.glow.color.set(0xffd98a); this.glow.intensity = lift * (5 + Math.sin(t * 17) * 2) + 30 * ramp(t, 17, BOOM) * (1 - ramp(t, BOOM, BOOM + 2.2)); this.glow.position.set(0, K.position.y + 1.6, 1.8); this.lamp.position.set(0, 1.6 + rise, 3.8); this.lamp.intensity = 9 + rise * 8;
  }
  // Every speck of glitter knows where it is from its number and the time. First it swirls round the elves and
  // round Krampus, and at BOOM all of it flies out and floats down like snow.
  // Half of it stays on the ground, and half keeps falling for as long as the party lasts.
  sparkle(t, y) {
    const o = this.at, h = t - BOOM; for (let i = 0; i < LOTS; i++) {
      const a = i * 2.39996, f = i * 0.754878 % 1, g = i * 0.569840 % 1; let size = 0.55 + 0.45 * Math.sin(t * 7 + i);
      if (h >= 0) { const up = 1 - 2 * f, flat = Math.sqrt(1 - up * up), far = (1.5 + g * 6.5) * (1 - Math.exp(-2.6 * h)); let y1 = 3.8 + up * far * 0.75 + 1.2 * Math.min(h, 1) - (0.6 + g * 0.6) * Math.max(0, h - 0.4); y1 = i % 2 ? (y1 + 60) % 6 : Math.max(0.05 + g * 0.05, y1); o.position.set(Math.sin(a) * flat * far + Math.sin(t + i) * 0.15, y1, Math.cos(a) * flat * far + Math.cos(t * 0.8 + i) * 0.15); size *= 1.25; }
      else if (i < 230) { const k = (f + t * 0.16) % 1, w = 1.25 + 0.35 * Math.sin(k * 6 + i); o.position.set(Math.sin(a + t * 2.6) * w, y + 0.2 + k * 3.2, Math.cos(a + t * 2.6) * w); size *= ramp(t, 9.8 + g, 11 + g); }
      else if (i < 350) { const e = this.elves[i % this.elves.length].root.position, k = (f + t * 0.3) % 1; o.position.set(e.x + Math.sin(a + t * 3) * (0.55 + g * 0.25), e.y + k * 1.5 - 0.1, e.z + Math.cos(a + t * 3) * (0.55 + g * 0.25)); size *= 0.6 * ramp(t, 5.4 + g, 7 + g) * Math.sin(k * 3.1416); }
      else size = 0;
      o.rotation.set(t * (2 + g * 3) + i, i, t * 2); o.scale.setScalar(Math.max(0.0001, size)); o.updateMatrix(); this.glitter.setMatrixAt(i, o.matrix);
    }
    this.glitter.instanceMatrix.needsUpdate = true;
  }
  // Skipping goes to the party, like the other ending.
  skip() { if (this.t >= PARTY) return; hush(); this.words.textContent = ''; this.talking = this.shake = 0; this.t = PARTY - 0.01; this.plan = this.plan.filter(([at]) => at >= PARTY); this.game.whiteOut(); }
}
