// ---------------------------------------------------------------------------
// eve.js: Christmas Eve. A calm ride before bed: no baddies, no hurry, and nothing can go wrong.
// Fly over the village and drop a present down every chimney. Too early or too late? Then it floats down on a little
// parachute, and a snowman carries it inside. With two players one steers, and the other one drops the presents.
// Nobody steering? The reindeer know the way. At the end everybody goes to bed.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add } from '../../game/js/models.js';
import { Extra, progress } from './extras.js';
import { HEROES } from './config.js';
import { heroModel, person, thing } from './models.js';
import { petDesign } from './makers.js';
import { CATS, wag } from './pet.js';
import { Effects, melt } from './build.js';
import { sfx, music } from './audio.js';

const HOUSES = 12, GAP = 21, SPEED = 6.4, WIDE = 4.6, LOW = 3.6, HIGH = 5.4, FAR = -84, SOFT = [0xffe9b0, 0xffc9d8, 0xcfe0ff], WALLS = [0x8a5a7a, 0x5a6aa8, 0x4f8a80, 0xa8705a, 0x7a5fa0];
const WISHES = ['A train set, for number 7.', 'Very warm socks. With ducks on.', 'A trumpet. Sorry, neighbours.', 'A book about whales.', 'A teddy bear with one ear.', 'Paint. A LOT of paint.', 'A kite, for a windy day.', 'A tiny umbrella, for a hamster.', 'A jigsaw. All the pieces are there. I counted.', 'A new nose, for somebody\'s snowman.', 'A drum. Oh dear.', 'Roller skates, for Grandma.', 'A torch, for reading under the blanket.', 'A dinosaur who likes hugs.', 'Marbles, in a little bag.', 'Slippers for a dog. Four of them.'];
const HUSH = ['Shhh. Everybody is asleep.', 'Look at all those stars.', 'You can hear the snow fall.', 'Somebody is snoring down there.', 'The reindeer know the way.', 'One of the reindeer is humming.', 'It smells of mince pies up here.', 'The moon is nice and round tonight.'];
const FLOATS = ['Never mind! The snowman will take it inside.', 'It floats down like a feather. The snowman has got it.', 'The snowman says: "Leave it to me."'];

export class Eve extends Extra {
  ride = true; above = true;
  start() { const { game: g } = this; g.clear(); g.input.letGo(); g.ending = new Night(g, this); g.state = 'ending'; g.screen(null); document.body.classList.add('in-game', 'riding'); music('night'); g.whiteOut(); }
  leave() { document.body.classList.remove('riding'); document.getElementById('ride').textContent = ''; }
  over() { const n = (progress.best.eve || 0) + 1; this.best(n); this.finish('Good <span>night!</span>', 'Every chimney has got a present, and every elf has got a blanket.', n > 1 ? `🌙 ${n} quiet nights` : '🌙 Your first quiet night', () => music('night')); }
}
class Night {
  constructor(game, extra) {
    Object.assign(this, { game, extra, t: 0, x: 0, y: 4.4, vx: 0, vy: 0, wait: 0, note: 0, said: '', done: 0, own: [], houses: [], falls: [], street: [], next: -34, made: 0, hushAt: 11, k: Math.floor(Math.random() * 97), snap: 1 });
    const s = this.scene = new T.Scene(); s.background = new T.Color(0x141a44); s.fog = new T.Fog(0x141a44, 38, 86); this.camera = new T.PerspectiveCamera(50, 1, 0.1, 200); this.box = document.getElementById('ride'); this.box.innerHTML = '<b></b><em></em><p></p>'; this.fx = new Effects(s, [document.createElement('div')], () => []);
    const moonlight = new T.DirectionalLight(0xbfd0ff, 1.5); moonlight.position.set(-6, 12, -4); s.add(new T.HemisphereLight(0x8fa4ff, 0x5a4a80, 1.5), moonlight); const lamp = new T.DirectionalLight(0xffe2b0, 0.9); lamp.position.set(2, 6, 9); s.add(lamp);
    const ground = new T.Mesh(this.keep(new T.PlaneGeometry(220, 200)), this.keep(new T.MeshLambertMaterial({ color: 0xb9c6ff }))); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -3.4, -50); s.add(ground);
    const dots = (n, at, size, color, fog = false) => { const g = this.keep(new T.BufferGeometry()); g.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: n }, at).flat(), 3)); const p = new T.Points(g, this.keep(new T.PointsMaterial({ color, size, fog, transparent: true }))); p.frustumCulled = false; s.add(p); return p; };
    this.stars = dots(420, () => { const a = (Math.random() - 0.5) * 2.6, h = 6 + Math.random() ** 1.5 * 70; return [Math.sin(a) * 120, h, -Math.cos(a) * 120]; }, 0.75, 0xfff6dc); this.snow = dots(260, () => [(Math.random() - 0.5) * 30, Math.random() * 14 - 3, Math.random() * -60 + 6], 0.1, 0xffffff);
    const flat = (r, c, x, y, z, o = 1) => { const m = new T.Mesh(this.keep(new T.CircleGeometry(r, 48)), this.keep(new T.MeshBasicMaterial({ color: c, fog: false, transparent: true, opacity: o, depthWrite: false }))); m.position.set(x, y, z); s.add(m); return m; }; const my = 13; flat(13, 0x8fa4ff, 26, my, -126, 0.13); flat(9.6, 0xcfd8ff, 26, my, -125, 0.17); flat(7, 0xfff3cf, 26, my, -124); for (const [x, y, r] of [[-2.4, 1.6, 1.3], [2.4, 3, 0.9], [1.6, -2.4, 1.6], [-3, -2.4, 0.8]]) flat(r, 0xf0dfae, 26 + x, my + y, -123.5);
    // The northern lights: three curtains that wave, very slowly.
    this.lights = [0x4be0a8, 0x6fb0ff, 0xb48cff].map((c, i) => { const geo = this.keep(new T.PlaneGeometry(130, 13, 48, 4)), fade = [], at = geo.attributes.position; for (let j = 0; j < at.count; j++) { const v = Math.max(0, 1 - (at.getY(j) + 6.5) / 13) * Math.min(1, (at.getY(j) + 6.5) / 3) * Math.max(0, 1 - (Math.abs(at.getX(j)) / 65) ** 2); fade.push(v, v, v); } geo.setAttribute('color', new T.Float32BufferAttribute(fade, 3)); const m = new T.Mesh(geo, this.keep(new T.MeshBasicMaterial({ color: c, vertexColors: true, transparent: true, opacity: 0.3, fog: false, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }))); m.position.set(-30 + i * 12, 9 + i * 5, -130 - i * 4); s.add(m); return m; });
    const S = this.sleigh = new T.Group(); this.car = thing('sleigh'); this.car.rotation.y = Math.PI; S.add(this.car); this.deer = [-0.6, 0.6].map(x => { const m = person('reindeer'); m.root.scale.setScalar(0.42); m.root.position.set(x, 0, -2.9); m.root.rotation.y = Math.PI; S.add(m.root); return m; });
    this.elves = game.stats.map((q, i) => { const m = heroModel(i, HEROES[i].color, q.outfit); m.root.position.set(game.stats.length === 1 ? 0 : i ? 0.36 : -0.36, 0.45, -0.1); m.root.rotation.y = Math.PI; m.root.scale.setScalar(0.8); m.p.legL.rotation.x = m.p.legR.rotation.x = -1.3; m.p.sword.visible = false; S.add(m.root); return m; }); const k = game.stats.findIndex(q => q.pet); if (k >= 0) { this.cat = petDesign(CATS[k]); this.cat.root.position.set(0, 0.9, 0.95); this.cat.root.rotation.y = Math.PI; S.add(this.cat.root); }
    s.add(S); this.kinds = [...WALLS.flatMap(c => [this.home(c, false), this.home(c, true)])]; this.tree = this.fir(); for (let z = 6; z > FAR; z -= 7) this.addTrees(z); while (this.made < 4) this.addHouse();
    this.say(game.solo ? `${game.input.name(0, 'attack')} drops a present. Aim for the golden ring!` : `${HEROES[0].name} steers, ${HEROES[1].name} drops the presents. Aim for the golden rings!`, 7);
  }
  keep(o) { this.own.push(o); return o; }
  made3d(g) { melt(g); g.traverse(m => { if (m.geometry) this.keep(m.geometry); }); return g; }
  home(c, lit) { const g = new T.Group(), W = lit ? 0xffd98a : 0x39406e; add(g, 'raw', [4, 3, 4.6], c, [0, 1.5, 0]); add(g, 'cone', [3.7, 2.1, 4], 0xe6ecff, [0, 4, 0], { rot: [0, Math.PI / 4, 0] }); add(g, 'raw', [0.95, 2.6, 0.95], 0x9a4a44, [0.9, 4.3, 0.7]); add(g, 'raw', [1.2, 0.26, 1.2], 0xf6fbff, [0.9, 5.6, 0.7]); for (const x of [-1.1, 1.1]) { add(g, 'raw', [0.85, 0.9, 0.1], W, [x, 1.7, 2.32], lit ? { glow: 1 } : {}); add(g, 'raw', [1, 0.14, 0.2], 0xf6fbff, [x, 1.2, 2.36]); } add(g, 'raw', [0.8, 1.5, 0.1], 0x5a3a26, [0, 0.75, 2.33]); add(g, 'tor', [0.22, 0.07], 0x2a9d5a, [0, 1.15, 2.42]); for (let i = 0; i < 8; i++) add(g, 'sph', [0.08, 8], [0xff6a7a, 0xffd35c, 0x6fe0a0, 0x7fb8ff][i % 4], [-1.9 + i * 0.54, 3.05, 2.36], { glow: 0.9 }); return this.made3d(g); }
  fir() { const g = new T.Group(); add(g, 'cyl', [0.18, 0.22, 0.6], 0x5a3a26, [0, 0.3, 0]); for (let i = 0; i < 3; i++) { add(g, 'cone', [1.15 - i * 0.28, 1.2, 10], 0x2f6a5a, [0, 1 + i * 0.7, 0]); add(g, 'cone', [0.75 - i * 0.2, 0.5, 10], 0xe6ecff, [0, 1.42 + i * 0.7, 0]); } return this.made3d(g); }
  addTrees(z) { for (const x of [-15, -10.5, -7.6, 7.6, 10.5, 15]) { if (Math.random() < 0.3) continue; const o = this.tree.clone(); o.scale.setScalar(0.8 + Math.random() * 0.7); o.position.set(x + Math.random() * 2 - 1, -3.4, z + Math.random() * 5); this.scene.add(o); this.street.push(o); } }
  // The last house belongs to somebody you know. He is asleep on the roof, with a teddy.
  addHouse() {
    const last = this.done + this.houses.filter(h => !h.got).length >= HOUSES - 1, i = this.made++, x = [-2.6, 2.2, 0, -3.4, 3.2, -1, 1.4][(i * 3 + this.k) % 7], c = (i + this.k) % 5, g = new T.Group(), dark = this.kinds[c * 2].clone(), lit = this.kinds[c * 2 + 1].clone(); lit.visible = false; g.add(dark, lit); const ring = new T.Mesh(this.ringGeo ??= this.keep(new T.TorusGeometry(1, 0.07, 8, 36)), this.keep(new T.MeshBasicMaterial({ color: 0xffd35c, transparent: true, opacity: 0.9 }))); ring.rotation.x = Math.PI / 2; ring.position.set(0.9, 6.15, 0.7); g.add(ring);
    if (last) { const m = person('krampus'); m.root.scale.setScalar(0.62); m.root.position.set(-1.1, 3.75, 1.2); m.root.rotation.set(-0.5, 0.35, 0.35); g.add(m.root); const t = person('giftHop'); t.root.scale.setScalar(0.35); t.root.position.set(-0.45, 4.05, 2); g.add(t.root); }
    g.position.set(x, -3.4, this.next); this.next -= GAP; this.scene.add(g); this.houses.push({ g, dark, lit, ring, x: x + 0.9, last, zzz: 1, wish: last ? 'Even Krampus gets one. It is a night light.' : WISHES[(i * 5 + this.k) % WISHES.length] });
  }
  say(text, time = 3.6) { this.said = text; this.note = time; }
  step(dt) {
    const { game: g, fx } = this; if (g.state !== 'ending') return; this.t += dt; this.wait -= dt; this.note -= dt; const H = g.input, a = H.of(0), b = g.solo ? a : H.of(1), hold = k => (a.down(k) ? 1 : 0), v = SPEED * Math.min(1, this.t / 3 + 0.3), to = this.houses.find(h => !h.got && !h.sent && h.g.position.z < 0.5), dx = hold('right') - hold('left'), dy = hold('up') - hold('down');
    if (this.bed) { this.goHome(dt); return; }
    const free = !dx && !dy && to && to.g.position.z > -30; const at = this.to, go = (d, v) => Math.max(-v, Math.min(v, d * 3)); this.vx += ((at ? go(at.x - this.x, 5) : dx * 5) + (free && !at ? Math.max(-1.6, Math.min(1.6, (to.x - this.x) * 0.9)) : 0) - this.vx) * Math.min(1, dt * 3); this.vy += ((at ? go(at.y - this.y, 2.4) : dy * 2.4 + (dy ? 0 : (4.4 - this.y) * 0.3)) - this.vy) * Math.min(1, dt * 3); this.x = Math.max(-WIDE, Math.min(WIDE, this.x + this.vx * dt)); this.y = Math.max(LOW, Math.min(HIGH, this.y + this.vy * dt));
    if ((b.take('attack') || (!g.solo && a.take('attack')) || b.take('use')) && this.wait <= 0) this.drop();
    for (const h of [...this.houses]) {
      const p = h.g.position; p.z += v * dt; const z = p.z + 0.7; h.ring.scale.setScalar(0.85 + Math.sin(this.t * 2.4) * 0.09); h.ring.material.opacity = h.got || h.sent ? Math.max(0, h.ring.material.opacity - dt) : Math.abs(z) < 7 && Math.abs(this.x - h.x) < 2.4 ? 1 : 0.55; if ((h.zzz -= dt) < 0 && z > -40) { h.zzz = 2.6; fx.burst(p.x - 0.5, 2.2, p.z + 2.4, { n: 2, colors: [0xcfe0ff], speed: 0.4, up: 1, grav: -0.4, life: 2, size: 0.12 }); }
      if (p.z > 13) { this.scene.remove(h.g); this.houses.splice(this.houses.indexOf(h), 1); }                           // missed one? There are always more houses
    }
    this.next += v * dt; while (this.next > FAR && this.houses.filter(h => !h.got).length + this.done < HOUSES + this.houses.filter(h => !h.got && h.g.position.z > -2).length) this.addHouse();
    this.falls = this.falls.filter(f => this.fall(f, dt, v)); this.scenery(dt, v);
    if ((this.hushAt -= dt) < 0) { this.hushAt = 15; if (this.note <= 0) this.say(HUSH[(Math.floor(this.t / 9) + this.k) % HUSH.length], 4); } if (this.done >= HOUSES && !this.falls.length && this.note < 1) { this.bed = 0.01; this.say('That was the last one. Home, reindeer. Quietly.', 5); }
  }
  scenery(dt, v) {
    for (const o of [...this.street]) { o.position.z += v * dt; if (o.position.z > 14) { o.position.z -= 14 - FAR; } } for (const [p, w] of [[this.snow, v * 0.8]]) { const q = p.geometry.attributes.position; for (let i = 0; i < q.count; i++) { let y = q.getY(i) - dt * 0.7, z = q.getZ(i) + w * dt; if (y < -3.4) y += 14; if (z > 7) z -= 66; q.setY(i, y); q.setZ(i, z); } q.needsUpdate = true; }
    this.lights.forEach((m, i) => { const q = m.geometry.attributes.position; for (let j = 0; j < q.count; j++) q.setZ(j, Math.sin(q.getX(j) * 0.09 + this.t * 0.25 + i) * 6); q.needsUpdate = true; m.material.opacity = 0.45 + Math.sin(this.t * 0.3 + i * 2) * 0.15; }); this.stars.material.opacity = 0.85 + Math.sin(this.t * 0.8) * 0.1;
    if ((this.wishAt = (this.wishAt ?? 16) - dt) < 0) { this.wishAt = 24; const m = new T.Mesh(this.keep(new T.SphereGeometry(0.5, 8, 6)), this.keep(new T.MeshBasicMaterial({ color: 0xfff6dc, fog: false }))), x = -50; this.fx.play(m, 2.4, k => { m.position.set(x + k * 90, 52 - k * 20, -118); m.scale.set(1 + 5 * (1 - k), 1 - k * 0.6, 1); }); sfx('magic'); if (this.note <= 0) this.say('A shooting star! Make a wish.', 4); }
    const S = this.sleigh; S.position.set(this.x, this.y + Math.sin(this.t * 1.5) * 0.1, 0); S.rotation.set(this.vy * 0.06, 0, -this.vx * 0.06); this.deer.forEach((m, i) => m.p.legs.forEach((l, j) => { l.rotation.x = Math.sin(this.t * 6 + i + (j % 3 ? 3 : 0)) * 0.5; })); this.elves.forEach((m, i) => { const up = i === this.elves.length - 1 && this.wait > 0.5; m.p.armR.rotation.x = up ? -2.6 : -1; m.p.armL.rotation.x = -1; m.p.head.rotation.z = Math.sin(this.t * 0.9 + i) * 0.1; }); if (this.cat) wag(this.cat.p, this.t * 0.7, 0);
    if (Math.random() < dt * 14) this.fx.burst(this.x + (Math.random() - 0.5) * 0.8, this.y + 0.1, 1.4, { n: 1, colors: SOFT, speed: 0.5, up: 0.2, grav: 0.3, life: 1.6, size: 0.05 }); this.fx.update(dt); this.words();
  }
  // In a headset: the line your hand makes crosses the place where the sleigh flies. Go there.
  point(L) { const k = L && -L.at.z / L.to.z; this.to = L ? { x: L.at.x + L.to.x * k, y: L.at.y + L.to.y * k - 0.7 } : null; }
  // Near enough is good enough.
  drop() {
    const h = this.houses.filter(q => !q.got && !q.sent && q.g.position.z > -11 && q.g.position.z < 2.5 && Math.abs(q.x - this.x) < 2.4)[0], o = thing(['box1', 'box2', 'present'][this.done % 3]); this.wait = 0.9; o.scale.setScalar(0.85); o.position.set(this.x, this.y + 0.4, -0.4); this.scene.add(o); if (h) h.sent = true;
    const f = { o, h, t: 0, x: this.x, y: this.y + 0.4 }; if (!h) { const c = new T.Group(); add(c, 'dome', [0.7, 1.5], [0xff8fa8, 0x8fc0ff, 0xffe08a][this.falls.length % 3], [0, 1.5, 0]); for (const x of [-0.5, 0.5]) add(c, 'cyl', [0.015, 0.015, 1.25], 0xffffff, [x * 0.65, 0.95, 0], { rot: [0, 0, -x * 0.75] }); o.add(this.made3d(c)); this.lost = (this.lost || 0) + 1; this.say(FLOATS[this.lost % 3], 4); sfx('friend'); } else sfx('throw'); this.falls.push(f);
  }
  fall(f, dt, v) {
    f.t += dt; const p = f.o.position; if (!f.h) { p.y -= 1.5 * dt; p.z += v * 0.75 * dt; p.x = f.x + Math.sin(f.t * 2) * 0.35; f.o.rotation.z = Math.sin(f.t * 2) * 0.2; if (p.y > -3.1 && p.z < 12) return true; this.scene.remove(f.o); return false; }
    const k = Math.min(1, f.t / 1.05), q = f.h.g.position; p.set(f.x + (f.h.x - f.x) * k, f.y + (2.1 - f.y) * k * k + Math.sin(k * Math.PI) * 1.3, -0.4 + (q.z + 0.7 + 0.4) * k); f.o.rotation.y += dt * 2; f.o.scale.setScalar(0.85 - k * 0.3); if (k < 1) return true;
    const { h } = f; this.scene.remove(f.o); h.got = true; h.dark.visible = false; h.lit.visible = true; this.done++; sfx(['bells', 'good', 'heal'][this.done % 3]); this.fx.burst(h.x, 2.5, q.z + 0.7, { n: 26, colors: h.last ? [0xffd35c, 0xb48cff, 0xffffff] : SOFT, speed: 1.6, up: 3, grav: 0.8, life: 1.8, size: 0.12 }); this.say(h.wish, 4.2); this.hushAt = Math.max(this.hushAt, 8); return false;
  }
  // Up past the moon, and home.
  goHome(dt) { this.bed += dt; const k = Math.min(1, this.bed / 5); this.vx += (0 - this.vx) * dt * 2; this.vy = 1.6 * k; this.x += (1.5 - this.x) * dt * 0.5; this.y += k * k * 5 * dt; for (const h of this.houses) h.g.position.z += SPEED * dt; this.falls = this.falls.filter(f => this.fall(f, dt, SPEED)); this.scenery(dt, SPEED); this.scene.background.multiplyScalar(1 - dt * 0.12); if (this.bed > 5.2 && !this.over) { this.over = true; this.extra.over(); } }
  words() { const [b, e, p] = this.box.children, set = (q, t) => { if (q.textContent !== t) q.textContent = t; }; set(b, `🎁 ${Math.min(this.done, HOUSES)} of ${HOUSES}`); set(e, ''); set(p, this.note > 0 ? this.said : ''); }
  skip() { this.game.pause(true); }
  draw(r, w, h) { const c = this.camera, wide = w / h; c.aspect = wide; c.fov = wide < 0.8 ? 72 : 50; c.position.set(this.x * (this.still ? 0.15 : 0.45), (this.still && !this.bed ? 2.2 : this.y * 0.5) + 5.2, 8.8); c.lookAt(this.x * 0.6, this.y * 0.55 + 0.4, -8); c.updateProjectionMatrix(); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.render(this.scene, c); }
  dispose() { this.fx.clear(); this.own.forEach(o => o.dispose()); }
}
