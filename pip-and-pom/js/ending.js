// ---------------------------------------------------------------------------
// ending.js: the film at the very end, on its own 3D stage with its own camera.
//
//    0 s  Master Santa falls            24 s  the elves step forward
//   10 s  ...but his eyes glow!         34 s  they finish him off
//   16 s  "I will rise again!"          39 s  the party, until somebody presses the button
//
// Everybody's pose is worked out from one number, the time. SHOTS says where the camera is.
// The voice files are made by tools/make-voice.py.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add, candyCane } from '../../game/js/models.js';
import { HEROES } from './config.js';
import { heroModel, person, thing, chest } from './models.js';
import { melt, Effects, Paint } from './build.js';
import { again, FilmCats, Guests } from './filmcats.js';
import { sfx, music, say, hush, loadVoices } from './audio.js';

export const PARTY = 39, END = 46;
const ramp = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const mix = (a, b, k) => a + (b - a) * k;
const CONFETTI = [0xff4b5c, 0xffc93c, 0x4be07a, 0x4da6ff, 0xc05cff, 0xffffff];
// [start, camera from, camera to, look from, look to]
// What he says, and what he is full of, changes every time you win again.
const SAYS = {
  beaten: [['No! Beaten! By little elves!', 'santa-1'], ['Oh no! Not you again!', 'santa-6'], ['Beaten! And I had a new plan and everything!', 'santa-7']],
  back: [['I will return! When the snow falls again, I will rise again!', 'santa-3'], ['I will be back! With a much bigger hat!', 'santa-8'], ['I will be back! Right after my nap!', 'santa-9']],
  stop: [['Wait. What are you doing? No! No! Not the candy canes!', 'santa-4'], ['Wait! Can we talk about this? Have a mince pie!', 'santa-10'], ['No! No! I have only just washed this coat!', 'santa-11']],
};
const BURST = [['box1', 'box2', 'box3', 'present'], ['bell', 'star', 'bauble', 'box2'], ['mint', 'heart', 'mint', 'box1'], ['snowball', 'hat', 'bigball', 'box3']];
const SHOTS = [
  [0, [1.4, 4.2, 9.5], [0.5, 2.9, 7.6], [0, 1.6, 0], [0, 1.4, 0]],
  [3, [1.3, 1.5, 4.2], [0.7, 1.6, 3.5], [0, 1.9, 0], [0, 1.9, 0]],
  [7.4, [-5.2, 1.3, 3.4], [-4.6, 1.1, 2.6], [0, 1.2, -0.4], [0, 0.6, -1]],
  [9, [0.5, 1.2, 2], [0, 1.1, 2.3], [0, 1.1, 5.2], [0, 1.1, 5.2]],
  [10.6, [2.8, 0.6, 5], [1.3, 0.8, 4.7], [0, 0.9, 0], [0, 2.4, 0]],
  [16, [-6, 0.6, 3.4], [-2, 0.8, 7], [0, 2.8, 0], [0, 3.6, 0]],
  [20, [0.5, 1.6, 4.4], [0.4, 2.6, 3.7], [0, 4.1, 0], [0, 4.3, 0]],
  [23.8, [0.7, 0.7, 1.6], [0, 1, 1.9], [0, 1.2, 5], [0, 1.2, 5]],
  [27, [-1.2, 2, 3.6], [-0.7, 2.2, 3.2], [0, 2.3, 0], [0, 2.3, 0]],
  [29.8, [6.8, 1.6, 2.4], [6, 1.4, 2], [0, 1.5, 1.6], [0, 1.6, 1.2]],
  [32.3, [4.8, 0.5, 4.4], [4, 0.9, 3.4], [0, 1.4, 2], [0, 2.1, 0.8]],
  [34.5, [0, 2.8, 9.8], [0, 2.4, 9], [0, 2.1, 0], [0, 2.8, 0]],
  [36.8, [3, 1, 0.5], [2.6, 0.7, 0.3], [0, 1.9, 0], [0, 0.35, 0]],
];

export class Ending {
  constructor(game, onEnd, take = 0) {
    this.game = game; this.onEnd = onEnd; this.take = take; this.t = 0; this.shake = 0; this.own = []; this.words = document.getElementById('film-text'); this.words.textContent = '';
    this.scene = new T.Scene(); this.camera = new T.PerspectiveCamera(40, 1, 0.1, 160); this.fx = new Effects(this.scene, [document.createElement('div')], () => []);
    this.buildStage();
    const S = this.santa = person('masterSanta'); this.paint = new Paint(S.root); this.scene.add(S.root); S.p.head.rotation.order = 'YXZ';
    this.eyes = [-1, 1].map(s => { const e = new T.Mesh(this.keep(new T.SphereGeometry(0.075, 12, 10)), this.keep(new T.MeshBasicMaterial({ color: 0xff2a1a }))); e.position.set(s * 0.115, 0.06, 0.29); S.p.head.add(e); return e; });
    this.elves = game.stats.map((s, i) => { const m = heroModel(i, HEROES[i].color, s.outfit); m.side = game.stats.length === 1 ? 0 : i ? 1 : -1; m.p.head.rotation.order = 'YXZ'; this.scene.add(m.root); return m; });
    this.hat = thing('hat'); this.hat.scale.setScalar(1.7); this.hat.visible = false; this.scene.add(this.hat);
    this.gifts = Array.from({ length: 22 }, (_, i) => { const o = thing(again(BURST, take)[i % 4]), a = i * 2.4; o.visible = false; o.scale.setScalar(i % 3 ? 0.8 : 1.1); this.scene.add(o); return { o, x: Math.sin(a) * (3.4 + i % 5 * 0.7), z: Math.cos(a) * (3.4 + i % 5 * 0.7), up: 4 + i % 4, spin: i % 2 ? 7 : -6 }; });
    this.box = chest(true, true); this.box.root.visible = false; this.box.root.scale.setScalar(2);
    this.treats = Array.from({ length: 16 }, (_, i) => { const o = thing(['star', 'heart', 'bauble', 'mint', 'bell', 'present', 'key', 'hat'][i % 8]), a = (i / 15 - 0.5) * 3.4 + Math.sin(i * 9) * 0.1, far = 2.1 + i * 7 % 5 * 0.32; o.visible = false; o.scale.setScalar([0.85, 0.4, 0.85, 0.85, 0.85, 0.85, 0.85, 0.55][i % 8]); this.scene.add(o); return { o, x: Math.sin(a) * far, z: Math.cos(a) * far, late: i * 0.13, spin: i % 2 ? 9 : -8 }; });     // these fly out of the chest
    this.scene.add(this.box.root);
    this.cats = new FilmCats(this); this.guests = new Guests(this, take); this.plan = this.events().sort((a, b) => a[0] - b[0]); this.pose();
  }
  keep(x) { this.own.push(x); return x; }

  // --------------------------------------------------------------- the stage ---
  buildStage() {
    const s = this.scene, g = new T.Group(), W = 0xf4f8ff, STONE = 0x6a6fa8; s.fog = new T.Fog(0x2a2a66, 26, 110);
    const dome = this.keep(new T.SphereGeometry(120, 24, 16)), c = [], low = new T.Color(0x5a4aa8), high = new T.Color(0x0b1038), q = new T.Color(); for (let i = 0; i < dome.attributes.position.count; i++) { q.copy(low).lerp(high, Math.min(1, Math.max(0, dome.attributes.position.getY(i) / 70))); c.push(q.r, q.g, q.b); } dome.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    s.add(new T.Mesh(dome, this.keep(new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false }))));
    const dots = (n, size, fn) => { const geo = this.keep(new T.BufferGeometry()); geo.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: n }, (_, i) => fn(i)).flat(), 3)); const m = new T.Points(geo, this.keep(new T.PointsMaterial({ color: 0xffffff, size, fog: false }))); m.frustumCulled = false; s.add(m); return m; };
    dots(420, 0.55, i => { const a = i * 2.39996, y = 6 + (i * 37 % 100) * 0.95, r = Math.sqrt(Math.max(0, 112 * 112 - y * y)); return [Math.sin(a) * r, y, Math.cos(a) * r]; }); this.snow = dots(380, 0.09, i => [Math.sin(i * 7.1) * 13, (i * 0.618 % 1) * 12, Math.cos(i * 4.3) * 13]);
    const moon = new T.Mesh(this.keep(new T.CircleGeometry(9, 40)), this.keep(new T.MeshBasicMaterial({ color: 0xfff3cf, fog: false }))); moon.position.set(-24, 30, -100); moon.lookAt(0, 2, 0); s.add(moon);
    add(g, 'cyl', [8.6, 9.2, 1.2, 40], STONE, [0, -0.6, 0]); add(g, 'cyl', [8.2, 8.2, 0.1, 40], W, [0, 0, 0]); add(g, 'cyl', [4.4, 4.4, 0.06, 40], 0xffc93c, [0, 0.05, 0]); add(g, 'cyl', [4.2, 4.2, 0.06, 40], 0xd4213a, [0, 0.06, 0]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI, o = { rot: [0, a, 0] }; add(g, 'raw', [0.2, 0.05, 7.2], W, [0, 0.085, 0], i % 2 ? o : { ...o, scale: [1, 1, 0.6] }); }
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, x = Math.sin(a) * 8.6, z = Math.cos(a) * 8.6; add(g, 'raw', [1.3, 1.1, 0.6], STONE, [x, 0.5, z], { rot: [0, a, 0] }); add(g, 'raw', [1.4, 0.16, 0.75], W, [x, 1.1, z], { rot: [0, a, 0] }); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.52, cane = candyCane(4, 0.3), x = Math.sin(a) * 7.3, z = Math.cos(a) * 7.3; cane.rotation.set(-Math.PI / 2, 0, a + 1.57); cane.position.set(x, 0, z); g.add(cane); }
    for (const [x, z, h] of [[-5.6, -4.6, 1.3], [5.6, -4.6, 1.3], [-7, 1, 1], [7, 1, 1], [-4.6, 5.9, 0.8], [4.6, 5.9, 0.8]]) { add(g, 'cyl', [0.2 * h, 0.24 * h, 0.6 * h, 8], 0x6b4526, [x, 0.3 * h, z]); for (let k = 0; k < 3; k++) { add(g, 'cone', [(1.15 - k * 0.27) * h, 1.2 * h, 12], [0x1a7a48, 0x1f8c52, 0x25a05e][k], [x, (1 + k * 0.72) * h, z]); for (let b = 0; b < 6; b++) { const a = b * 1.05 + k * 0.5, r = (1 - k * 0.27) * h; add(g, 'sph', [0.085 * h, 7], CONFETTI[(b + k) % 5], [x + Math.sin(a) * r, (0.58 + k * 0.72) * h, z + Math.cos(a) * r], { glow: 1 }); } } add(g, 'gem', [0.24 * h], 0xffe07a, [x, 3.35 * h, z], { glow: 1 }); }
    add(g, 'raw', [2.6, 0.5, 2], 0xffc93c, [0, 0.25, -6.3]); add(g, 'raw', [2, 1, 1.3], 0x8a1230, [0, 0.9, -6.4]); add(g, 'raw', [2.3, 3.4, 0.4], 0x8a1230, [0, 2, -7]); for (const k of [-1, 1]) { add(g, 'raw', [0.35, 1.5, 1.5], 0xffc93c, [k * 1.1, 1.1, -6.4]); add(g, 'sph', [0.32, 12], 0xffc93c, [k * 1.1, 3.8, -7]); }      // the throne
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, far = 34 + (i * 7 % 5) * 7, h = 13 + (i * 5 % 7) * 3, x = Math.sin(a) * far, z = Math.cos(a) * far; add(g, 'cone', [9 + i % 4 * 2, h, 7], 0x4a4f94, [x, h / 2 - 12, z]); add(g, 'cone', [(9 + i % 4 * 2) * 0.42, h * 0.42, 7], 0xe6ecff, [x, h * 0.795 - 11.9, z]); }
    melt(g); g.traverse(m => { if (m.isMesh) this.keep(m.geometry); }); s.add(g);
    this.sky = new T.HemisphereLight(0xb8c4ff, 0x6a5590, 1.9); const sun = this.sun = new T.DirectionalLight(0xdfe6ff, 2); sun.position.set(-6, 11, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.04; Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 30 });
    this.red = new T.PointLight(0xff3018, 0, 16, 1.4); const glow = new T.DirectionalLight(0xffc98a, 1.5); glow.position.set(4, 5, -9); s.add(this.sky, sun, glow, this.red);      // the warm light is from the throne side, for the elves' faces
  }

  // ------------------------------------------------------ sounds and sparks ---
  events() {
    const talk = (at, long, words, file) => loadVoices([file]) || [[at, () => { say(file); this.words.textContent = words; this.talking = at + long; }], [at + long + 0.4, () => { this.words.textContent = ''; }]];
    const flash = at => [at, () => { this.bolt = 1; sfx('thunder'); this.shake = 0.25; }], S = () => this.santa.root.position, spark = (n, o) => this.fx.burst(S().x, S().y + 1.8, S().z, { n, spread: 0.7, life: 1.4, ...o });
    return [
      [0, () => { music(''); sfx('wind'); spark(50, { colors: CONFETTI, speed: 5, up: 5 }); }], [1.7, () => { sfx('thump'); this.shake = 0.3; }], [6, () => sfx('wind')], [8.1, () => { sfx('boom'); this.shake = 0.45; this.fx.burst(0, 0.2, -1.5, { n: 50, speed: 5, up: 2, spread: 1, size: 0.12 }); }], [9.1, () => sfx('good')],
      ...talk(3.2, 3.5, ...again(SAYS.beaten, this.take)), [10.2, () => sfx('intro')], flash(10.8),
      ...talk(11.2, 5.3, 'Ho. Ho. Ho. You think this is the end?', 'santa-2'), [12.5, () => sfx('wind')], flash(16.1),
      ...talk(16.4, 7.1, ...again(SAYS.back, this.take)), [18, () => sfx('wind')], flash(21.4), flash(23),
      [24, () => sfx('shield')], [25.3, () => sfx('item')], ...talk(27, 5, ...again(SAYS.stop, this.take)), ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(k => [25.9 + k * 0.55, () => sfx('land')]),
      [32.5, () => sfx('dash')], [33.1, () => sfx('throw')],
      [34, () => { hush(); this.words.textContent = ''; sfx('hit'); sfx('boom'); this.game.whiteOut(); this.shake = 0.6; this.paint.flash(); spark(90, { colors: [0xffffff, 0xff3049, 0xffc93c], speed: 9, up: 6, size: 0.13 }); }], [34.4, () => sfx('squeal')],
      [35.9, () => { sfx('boom'); sfx('pop'); this.shake = 0.7; spark(240, { colors: CONFETTI, speed: 9, up: 9, size: 0.15, life: 2 }); }], [38.2, () => sfx('land')],
      [PARTY, () => { music('victory'); sfx('level'); }], [PARTY + 0.9, () => { sfx('thump'); this.fx.burst(0, 0.2, -1, { n: 20, speed: 4 }); }], [PARTY + 1.6, () => { sfx('chest'); this.fx.burst(0, 1.2, -0.6, { n: 60, colors: [0xffc93c, 0xffe9a0], speed: 4, up: 9, life: 1.6 }); }],
      [END, () => this.onEnd()],
    ];
  }

  // ---------------------------------------------- who stands where, and how ---
  pose() {
    const { t } = this, { root, p } = this.santa, talk = t < this.talking ? Math.abs(Math.sin(t * 9)) * Math.abs(Math.sin(t * 3.1)) : 0;
    const kneel = ramp(t, 0.9, 1.8) * (1 - ramp(t, 10.8, 14)), flat = ramp(t, 7.4, 8.2) * (1 - ramp(t, 10.4, 12.6)), fly = ramp(t, 14, 18) * (1 - ramp(t, 25, 27)), evil = ramp(t, 10.2, 11) * (1 - ramp(t, 26, 28)), fear = ramp(t, 27, 28) * (1 - ramp(t, 34, 34.1)), pop = ramp(t, 34, 35.9);
    root.visible = t < 35.9; root.position.set(Math.sin(t * 5) * 0.12 * (1 - ramp(t, 0.5, 1.6)), -0.42 * kneel * (1 - flat) + 0.55 * flat + fly * (2 + Math.sin(t * 1.7) * 0.15) + pop * 0.7, -0.6 * fear); root.rotation.set(-1.45 * flat - 0.12 * fear, pop * pop * 26, Math.sin(t * 6) * 0.14 * (1 - ramp(t, 0.5, 1.6)) + Math.sin(t * 38) * (0.02 * fear + 0.1 * pop)); root.scale.setScalar(1 + pop * 0.4 + Math.sin(t * 40) * 0.05 * pop);
    p.legL.rotation.x = p.legR.rotation.x = 1.45 * kneel * (1 - flat) + 0.35 * fly; p.body.rotation.x = 0.3 * kneel * (1 - flat) - talk * 0.05; p.head.rotation.x = 0.22 * kneel * (1 - flat) - 0.12 * evil - talk * 0.2 + 0.25 * fly; p.head.rotation.y = fear * Math.sin(t * 2.6) * 0.5 + (kneel && !flat && t < 7.4 ? Math.sin(t * 1.4) * 0.15 : 0);
    const spread = fly * 1.15, beg = fear * -1.9; p.armL.rotation.set(-0.5 * kneel * (1 - flat) - fly * 0.5 + beg - talk * 0.25, 0, 0.12 + spread + flat * 1.1 - fear * 0.3); p.armR.rotation.set(-0.5 * kneel * (1 - flat) - fly * 0.5 + beg + talk * 0.2, 0, -0.12 - spread - flat * 1.1 + fear * 0.3);
    p.weapon.visible = t < 1.7; p.cape.rotation.x = fly * (0.75 + Math.sin(t * 7) * 0.12) + 0.05; this.eyes.forEach(e => { e.visible = evil > 0.02; e.scale.setScalar(evil * (1 + Math.sin(t * 20) * 0.08)); }); this.red.intensity = evil * (13 + Math.sin(t * 13) * 3); this.red.position.set(0, root.position.y + 0.4, 2.2);

    const walk = ramp(t, 25.6, 31.2), run = ramp(t, 32.3, 33), leap = Math.min(1, Math.max(0, (t - 33) / 1)), back = ramp(t, 34.1, 34.7), party = ramp(t, 38.3, 39.5);
    this.elves.forEach((e, i) => {
      const { root: r, p: q, side } = e, strong = 1 - 0.35 * Math.abs(side), go = (t > 25.7 && t < 31.1) || (t > 32.3 && t < 33) || (t > 38.4 && t < 39.4) ? 1 : 0, step = Math.sin((t > 32 ? t * 17 : t * 11.4) + i * 1.3), hop = t > PARTY - 0.6 ? Math.abs(Math.sin(t * 5 + i * 1.57)) : 0, glee = t > PARTY - 0.6 || (t > 9 && t < 10.3) ? 1 : 0;
      const joy = glee && t < 11 ? Math.abs(Math.sin(t * 10 + i)) * 0.25 : 0, turn = Math.floor((t - PARTY) / 3.2 + i * 0.5), spin = t > PARTY ? (turn + ramp((t - PARTY) / 3.2 + i * 0.5 - turn, 0.55, 0.9)) * 6.283 : 0;
      r.position.set(side * (mix(1.05, 0.95, leap) + 0.3 * party) - (side ? 0 : 1.2 * party), Math.sin(leap * Math.PI * 0.72) * 1.9 * (1 - back) + joy + hop * 0.75, mix(mix(mix(mix(5.2, 3.6, walk), 3, run), 1.35, leap), 2.6, back) - party * 1.4 );
      r.rotation.set(0, Math.PI * (1 - party) - side * 0.35 * leap * (1 - back) + spin, 0); const look = ramp(t, 24.1, 24.5) * (1 - ramp(t, 25.1, 25.4)), nod = t > 24.6 && t < 25.2 ? Math.sin((t - 24.6) * 21) * 0.18 : 0, scared = ramp(t, 10.8, 11.4) * (1 - ramp(t, 23.6, 24));
      q.head.rotation.y = side * 0.8 * look; q.head.rotation.x = nod - 0.3 * scared; q.body.rotation.x = go * 0.14 - scared * 0.12 + (leap > 0 && back < 1 ? 0.25 * strong : 0); q.body.position.y = go * Math.abs(step) * 0.08; q.legL.rotation.x = go * step * 0.7 + (leap > 0 && back < 1 ? 0.7 : 0); q.legR.rotation.x = -go * step * 0.7 - (leap > 0 && back < 1 ? 0.5 : 0); q.cape.rotation.x = 0.1 + go * 0.4 + leap * (1 - back) * 1.1;
      const ready = ramp(t, 25, 25.5) * (1 - back), lift = ramp(t, 32.8, 33.3), chop = ramp(t, 33.75, 34), up = glee ? -2.85 + Math.sin(t * 9 + i) * 0.25 : 0; q.armL.rotation.x = glee ? up : -0.4 * scared - go * step * 0.5 - lift * (1 - chop) * 2.4 * (1 - back); q.armR.rotation.x = glee ? up : mix(mix(-0.2 + go * step * 0.2, -1.1, ready), mix(-3, -0.7, chop), lift * (1 - back)); q.armL.rotation.z = 0.12 + (glee ? 0.25 : 0); q.armR.rotation.z = -0.12 - (glee ? 0.25 : 0); if (q.star) q.star.rotation.y = t * 2;
    });

    this.cats.pose(t, this.elves, { scared: ramp(t, 10.8, 11.4) * (1 - ramp(t, 23.6, 24)), joy: party, back: 0.35 + 0.9 * party }); this.guests.pose(t, PARTY);
    const fall = ramp(t, 35.9, 38.2); this.hat.visible = t > 35.9; this.hat.position.set(Math.sin(fall * 11) * 1.2 * (1 - fall), 0.2 + (t < 36.5 ? (t - 35.9) * 5 + 2 : 5 * (1 - (t - 36.5) / 1.7)) * (t < 38.2 ? 1 : 0), Math.sin(fall * 7) * 0.5 * (1 - fall) - 2.4 * party); this.hat.rotation.set(0.1, t < 38.2 ? t * 2 : 0, Math.sin(fall * 11) * 0.5 * (1 - fall) + Math.sin(t * 14) * 0.25 * (1 - ramp(t, 38.2, 38.9)) * (t > 38.2 ? 1 : 0));
    this.gifts.forEach(g => { const k = Math.min(1, Math.max(0, (t - 35.9) / 1.3)); g.o.visible = k > 0; g.o.position.set(g.x * k, 1.8 * (1 - k) + g.up * 4 * k * (1 - k) + 0.05, g.z * k); g.o.rotation.set((1 - k) * g.spin, g.spin, 0); });
    const drop = Math.max(0, t - PARTY); this.box.root.visible = drop > 0; this.box.root.position.set(0, Math.max(0.08, 7 - drop * drop * 8.6), -0.6); this.box.p.lid.rotation.x = -1.9 * ramp(t, PARTY + 1.4, PARTY + 1.8);
    this.box.p.treats.position.y = -0.22 * (1 - ramp(t, PARTY + 1.4, PARTY + 1.8));
    this.treats.forEach(q => { const k = Math.min(1, Math.max(0, (t - PARTY - 1.7 - q.late) / 1.1)); q.o.visible = k > 0; q.o.position.set(q.x * k, 0.9 * (1 - k) + 11 * k * (1 - k) + 0.3 * k, -0.6 + (q.z + 0.6) * k); q.o.rotation.set((1 - k) * q.spin, q.spin + (1 - k) * 5, 0); });
    if (t > PARTY) { this.red.color.set(0xffc860); this.red.intensity = 7 * ramp(t, PARTY + 1.4, PARTY + 1.8); this.red.position.set(0, 1.7, -0.2); }          // gold light from inside the chest
  }

  step(dt) {
    this.t += dt; while (this.plan.length && this.plan[0][0] <= this.t) this.plan.shift()[1]();
    this.pose(); this.paint.update(dt); this.fx.update(dt * (this.t > 33.2 && this.t < 34.6 ? 0.4 : 1)); this.shake = Math.max(0, this.shake - dt * 0.6); this.bolt = Math.max(0, (this.bolt || 0) - dt * 3);
    const { t } = this, a = this.snow.geometry.attributes.position, storm = ramp(t, 14, 17) * (1 - ramp(t, 26, 28)); for (let i = 0; i < a.count; i++) { let y = a.getY(i) - dt * (1 + i % 5 * 0.25) * (1 - storm * 1.8); if (y < 0) y += 12; if (y > 12) y -= 12; const x = a.getX(i), z = a.getZ(i), w = dt * (0.12 + storm * 1.9); a.setXYZ(i, x + z * w - x * w * w / 2, y, z - x * w - z * w * w / 2); } a.needsUpdate = true;
    if (t > PARTY && (this.wait = (this.wait || 0) - dt) <= 0) { this.wait = 0.45; const k = Math.random() * 6.283, c = CONFETTI[Math.floor(Math.random() * 5)]; this.fx.burst(Math.sin(k) * 7, 5 + Math.random() * 3.5, Math.cos(k) * 7, { n: 34, colors: [c, c, 0xffffff], speed: 5, up: 3.4, grav: 3, size: 0.13, life: 1.6 }); if (t < END + 4 && Math.random() < 0.6) sfx('firework'); }
  }
  // Skipping goes to the party, not past it. Everybody gets a party.
  skip() { if (this.t >= PARTY) return; hush(); this.words.textContent = ''; this.t = PARTY - 0.01; this.talking = 0; this.shake = 0; this.plan = this.plan.filter(([at]) => at >= PARTY); this.game.whiteOut(); }

  draw(r, w, h) {
    const { t, camera: c } = this, wide = w / h, party = ramp(t, 37.2, 41), v = (a, b, k) => a.map((n, i) => mix(n, b[i], k)); let at, to;
    if (t >= PARTY) { const a = Math.sin((t - PARTY) * 0.45 - 0.4) * 0.27, far = mix(4, 5.4, ramp(t, PARTY, PARTY + 4)); at = [Math.sin(a) * far, 1.8, 0.6 + Math.cos(a) * far]; to = [0, mix(1.5, 1.1, ramp(t, END - 1, END + 1)), 0.7]; } else { const n = SHOTS.findLastIndex(s => t >= s[0]), s = SHOTS[Math.max(0, n)], k = ramp(t, s[0], SHOTS[n + 1]?.[0] ?? PARTY); at = v(s[1], s[2], k); to = v(s[3], s[4], k); }
    const j = () => (Math.random() - 0.5) * this.shake; c.position.set(at[0] + j(), at[1] + j(), at[2] + j()); c.lookAt(...to); c.aspect = wide; c.fov = 2 * Math.atan(0.36 * Math.max(1, 1.5 / wide)) * 180 / Math.PI; c.updateProjectionMatrix();
    this.sky.intensity = 1.9 + this.bolt * 4 + party * 0.7; this.sky.color.set(0xb8c4ff).lerp(new T.Color(0xffe6c4), party); this.sun.intensity = 2 + this.bolt * 2 + party * 0.6;
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.render(this.scene, c);
  }
  dispose() { hush(); this.fx.clear(); this.words.textContent = ''; this.own.forEach(x => x.dispose()); this.sun.shadow.map?.dispose(); }
}
