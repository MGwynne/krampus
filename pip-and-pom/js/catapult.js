// ---------------------------------------------------------------------------
// catapult.js: the gate of Krampus's Castle is locked, so the elves bring a catapult. Left and right turn it, up and down tip
// it, and then: fire! Hit the gate, and it blows up.
//
// The shot flies as a real one does. After t seconds it is at   start + speed * t + (gravity * t * t) / 2
// Only the last bit bends it, so its path is a parabola. On Hard there is wind too, which pushes it sideways in the same way.
// Every time the castle is somewhere else. There is always a low way to hit the gate, and a high one.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add, pivot } from '../../game/js/models.js';
import { Extra } from './extras.js';
import { castleWalls, castleGate } from './skits.js';
import { person, thing } from './models.js';
import { petDesign } from './makers.js';
import { CATS, wag } from './pet.js';
import { SCENERY } from './themes.js';
import { Effects, melt } from './build.js';
import { pick } from '../../game/js/actor.js';
import { sfx, music } from './audio.js';

const G = 9.8, SPEED = 23, FROM = [0, 2.6, 0], RAD = Math.PI / 180, BIG = 1.5, SEE = { easy: 1, normal: 0.5, hard: 0.28, extreme: 0.16 }, PUFF = [0xffffff, 0xcfeaff], BANG = [0xff7a2c, 0xffc93c, 0xffffff, 0x8a5a34];
export class Siege extends Extra {
  ride = true; above = true;
  start(at) { const { game: g } = this; this.at = at; g.clear(); g.input.letGo(); g.ending = new Catapult(g, this); g.state = 'ending'; g.screen(null); document.body.classList.add('in-game', 'riding'); music('boss'); g.whiteOut(); }
  leave() { document.body.classList.remove('riding'); document.getElementById('ride').textContent = ''; }
  won() { const { game: g } = this; g.skit('castle-in', () => { g.openExtra('castle', this.at); g.getReady('castle'); }); }
}

export class Catapult {
  constructor(game, extra) {
    Object.assign(this, { game, extra, t: 0, turn: (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 6), tip: 35, vt: 0, vp: 0, shots: 0, swing: 0, wait: 0.6, shake: 0, own: [], note: 0, said: '', shot: null, stuck: [] }); const hard = ['hard', 'extreme'].includes(game.modeName);
    this.far = 27 + Math.random() * 14; this.side = (Math.random() - 0.5) * 12; this.wind = hard ? (Math.random() - 0.5) * 4 : 0; this.see = SEE[game.modeName];
    const s = this.scene = new T.Scene(); s.background = new T.Color(0x4a3f86); s.fog = new T.Fog(0x4a3f86, 45, 120); this.camera = new T.PerspectiveCamera(45, 1, 0.1, 160); this.eye = new T.Vector3(0, 6, 9); this.look = new T.Vector3(0, 2, -20); this.box = document.getElementById('ride'); this.box.innerHTML = '<b></b><em></em><p></p>'; this.fx = new Effects(s, [document.createElement('div')], () => []);
    const sun = this.sun = new T.DirectionalLight(0xfff0dc, 2.3); sun.position.set(-9, 16, 12); s.add(new T.HemisphereLight(0xd6dcff, 0x7a6a90, 2), sun); const floor = new T.Mesh(this.keep(new T.CircleGeometry(150, 48)), this.keep(new T.MeshLambertMaterial({ color: 0xdfe6ff }))); floor.rotation.x = -Math.PI / 2; s.add(floor);
    const C = this.castle = new T.Group(), w = new T.Group(); castleWalls(w); melt(w); this.mine(w); this.gate = castleGate(); C.add(w, this.gate); C.scale.setScalar(BIG); C.position.set(this.side, 0, -this.far + 4.4 * BIG); s.add(C);            // the gate is 4.4 behind the middle of the castle
    const trees = new T.Group(); for (let i = 0; i < 34; i++) { const z = -4 - i * 1.9, x = (i % 2 ? 1 : -1) * (11 + i * 7 % 9 + i * 0.25), k = pivot(trees, x + this.side * Math.min(1, -z / this.far), 0, z); k.scale.setScalar(1.5 + i % 4 * 0.35); SCENERY.snowfir(k, i * 0.37 % 1); } melt(trees); this.mine(trees); s.add(trees);
    this.build(); this.dots = Array.from({ length: 34 }, () => { const m = new T.Mesh(this.ball ??= this.keep(new T.SphereGeometry(0.13, 8, 6)), this.yellow ??= this.keep(new T.MeshBasicMaterial({ color: 0xffe27a }))); s.add(m); return m; });
    this.boss = person('krampus'); this.boss.root.scale.setScalar(0.7 * BIG); C.add(this.boss.root); this.boss.root.scale.setScalar(0.7); this.boss.root.position.set(1.6, 4, -5); const kinds = ['elfPip', 'elfPom', 'elfGinger', 'elfMaster']; this.army = Array.from({ length: 12 }, (_, i) => { const m = person(kinds[i % 4]); m.x = (i % 2 ? 1 : -1) * (2.6 + (i >> 1) * 0.85); m.z = 1.2 - (i >> 1) * 0.5; m.root.position.set(m.x, 0, m.z); s.add(m.root); return m; });
    const k = game.stats.findIndex(q => q.pet); if (k >= 0) { this.cat = petDesign(CATS[k]); this.cat.root.position.set(1.5, 0, 1.2); this.cat.root.rotation.y = Math.PI; s.add(this.cat.root); } this.load(); const n = a => game.input.name(0, a); this.say(document.body.classList.contains('touch') ? 'Hit the gate! Aim with your thumb, then press the big button.' : `Hit the gate! ${n('left')} ${n('right')} turn, ${n('up')} ${n('down')} tip, ${n('attack')} fires.`, 7);
  }
  keep(o) { this.own.push(o); return o; }
  mine(g) { g.traverse(m => { if (m.isMesh) this.keep(m.geometry); }); }
  build() {
    const W = 0x8a5a34, D = 0x633f22, b = this.base = new T.Group(), f = new T.Group(); for (const x of [-0.8, 0.8]) { add(f, 'raw', [0.25, 0.3, 3], W, [x, 0.5, 0]); add(f, 'raw', [0.22, 1.9, 0.25], D, [x, 1.3, -0.2]); add(f, 'raw', [0.18, 1.7, 0.2], W, [x, 1.2, 0.45], { rot: [0.6, 0, 0] }); for (const z of [-1.1, 1.1]) add(f, 'cyl', [0.42, 0.42, 0.18, 16], 0xffc93c, [x * 1.2, 0.42, z], { rot: [0, 0, Math.PI / 2] }); }
    add(f, 'raw', [1.9, 0.22, 0.25], 0xe2273b, [0, 2.25, -0.2]); melt(f); this.mine(f); b.add(f); this.arm = pivot(b, 0, 1.1, 0.2); const a = new T.Group(); add(a, 'raw', [0.2, 0.2, 2.5], W, [0, 0, 1.1]); add(a, 'cyl', [0.5, 0.36, 0.25, 14], D, [0, 0.12, 2.3]); melt(a); this.mine(a); this.arm.add(a); this.scene.add(b);
  }
  // What flies next. Now and then an elf wants a go.
  load() { const n = this.shots, elf = n % 4 === 3; const o = this.ammo = elf ? person('elfPip').root : thing(['bigball', 'giant', 'bigball'][n % 3]); o.scale.setScalar(elf ? 0.8 : n % 3 === 1 ? 0.6 : 0.8); this.elf = elf; o.position.set(0, elf ? 0.2 : 0.55, 2.3); this.arm.add(o); if (elf) this.say(pick(['"Me next! Me next!"', '"I have always wanted to fly!"', '"Aim for something soft!"']), 2.5); }
  say(text, time = 3) { this.said = text; this.note = time; }
  // Speed at the start, from the two angles.
  get push() { const a = this.turn * RAD, b = this.tip * RAD; return [Math.sin(a) * Math.cos(b) * SPEED, Math.sin(b) * SPEED, -Math.cos(a) * Math.cos(b) * SPEED]; }
  at(v, t) { return [FROM[0] + v[0] * t + this.wind * t * t / 2, FROM[1] + v[1] * t - G * t * t / 2, FROM[2] + v[2] * t]; }
  // Has it hit something between here and there? The front of the wall is one flat plane, so we can work out the exact spot.
  hit([x, y, z], [x0, y0, z0]) {
    const wall = -this.far + 0.6; if (z0 > wall && z <= wall) { const k = (wall - z0) / (z - z0), hx = (x0 + (x - x0) * k - this.side) / BIG, hy = (y0 + (y - y0) * k) / BIG; if (hy > 0 && Math.abs(hx) < 1.75 && hy < 3.3) return 'gate'; if (hy > 0 && Math.abs(hx) < 7 && hy < 4.5) return 'wall'; if (hy > 0 && Math.abs(Math.abs(hx) - 7.6) < 1.6 && hy < 7.5) return 'tower'; if (hy >= 4.5 && hy < 6.2 && Math.abs(hx - 1.6) < 0.8) return 'krampus'; } return y < 0.2 ? 'ground' : '';
  }
  step(dt) {
    const { game: g, fx } = this; if (g.state !== 'ending') return; this.t += dt; this.note -= dt; this.wait -= dt; this.shake = Math.max(0, this.shake - dt); const H = [g.input.of(0), g.input.of(1)], down = k => (H.some(h => h.down(k)) ? 1 : 0), soft = Math.min(1, dt * 8);
    if (this.want && !this.shot && !this.done) { const k = Math.min(1, dt * 6); this.turn += (this.want[0] - this.turn) * k; this.tip += (this.want[1] - this.tip) * k; }
    if (!this.shot && !this.done) { this.vt += ((down('right') - down('left')) * 16 - this.vt) * soft; this.vp += ((down('up') - down('down')) * 20 - this.vp) * soft; this.turn = Math.max(-32, Math.min(32, this.turn + this.vt * dt)); this.tip = Math.max(8, Math.min(78, this.tip + this.vp * dt)); const press = H.map(h => h.take('attack')).some(Boolean); if (press && this.wait <= 0) this.fire(); }
    if (this.shot) this.fly(dt); this.swing = Math.max(0, this.swing - dt * (this.shot ? 0 : 1.6)); this.base.rotation.y = -this.turn * RAD; this.arm.rotation.x = -0.12 + this.swing * (1.25 + this.tip * RAD * 0.2);
    const v = this.push, end = this.done || this.shot ? 0 : this.shots >= 6 ? 1 : this.see; this.dots.forEach((m, i) => { const q = this.at(v, 0.15 + i * 0.13); m.visible = i < 34 * end && q[1] > 0 && q[2] > -this.far; m.position.set(...q); m.scale.setScalar(1 - i * 0.012); });
    this.army.forEach((m, i) => { const run = this.done ? Math.min(1, Math.max(0, (this.t - this.done - 0.7 - i * 0.05) / 1.9)) : 0, s = Math.sin(this.t * 14 + i), hop = this.shot || this.done ? Math.abs(Math.sin(this.t * 7 + i)) * 0.25 : 0; m.root.position.set(m.x + (this.side + Math.sin(i) - m.x) * run, hop, m.z + (-this.far - 1 - m.z) * run); m.root.rotation.y = Math.PI; m.root.visible = run < 1; m.p.armL.rotation.x = m.p.armR.rotation.x = hop || run ? -2.7 + s * 0.3 : -0.2; m.p.legL.rotation.x = run ? s : 0; m.p.legR.rotation.x = run ? -s : 0; });
    const K = this.boss.p, scared = this.scare > this.t; K.armL.rotation.x = K.armR.rotation.x = scared ? -2.8 + Math.sin(this.t * 20) * 0.3 : -0.3; this.boss.root.position.x = 1.6 + (scared ? Math.sin(this.t * 40) * 0.05 : Math.sin(this.t * 0.7) * 0.3); if (this.cat) wag(this.cat.p, this.t, 0); fx.update(dt); if (this.done && this.t > this.done + 2.9) { this.done = 1e9; this.extra.won(); return; } this.words();
  }
  // In a headset you point at what you want to hit, and the catapult works out the rest: how far to turn, and how far to tip.
  // (Only the wind is still up to you.) Which angle throws that far? From the same formula as the flight, turned round.
  point(L) {
    this.want = null; if (!L) return; const wall = -this.far + 0.6; let k = (wall - L.at.z) / L.to.z, y = L.at.y + L.to.y * k; if (y < 0) { k = -L.at.y / L.to.y; y = 0; } const x = L.at.x + L.to.x * k, z = L.at.z + L.to.z * k, D = Math.hypot(x, z), h = y - FROM[1], V = SPEED * SPEED, q = V * V - G * (G * D * D + 2 * h * V); if (z > -4) return;
    this.want = [Math.max(-32, Math.min(32, Math.atan2(x, -z) / RAD)), Math.max(8, Math.min(78, q < 0 ? 45 : Math.atan((V - Math.sqrt(q)) / (G * D)) / RAD))];
  }
  fire() { this.shots++; this.swing = 1; this.shot = { v: this.push, t: 0, o: this.ammo, last: FROM, elf: this.elf }; this.arm.remove(this.ammo); this.scene.add(this.ammo); this.ammo.position.set(...FROM); sfx('throw'); sfx('dash'); this.shake = 0.12; if (this.elf) { sfx('squeal'); this.say('"Wheeeeeeee!"', 2); } }
  fly(dt) {
    const s = this.shot; s.t += dt; const p = this.at(s.v, s.t), what = this.hit(p, s.last); s.o.position.set(...p); s.o.rotation.x -= dt * (s.elf ? 3 : 6); if (Math.random() < dt * 40) this.fx.burst(...p, { n: 1, colors: PUFF, speed: 0.6, up: 0.3, life: 0.6 }); s.last = p; if (!what) return;
    this.shot = null; this.wait = 0.5; const [x, , z] = p, y = Math.max(0.2, p[1]); if (what === 'gate') { this.boom(s.o); return; } this.fx.burst(x, y, z + 0.5, { n: 50, colors: PUFF, speed: 5, up: 4, size: 0.16 }); this.shake = 0.15; sfx('splat');
    if (s.elf) { s.o.position.set(x, 0.6, Math.max(z, -this.far + 1.6)); s.o.rotation.set(0, 0, Math.PI); s.o.position.y = 1.1; this.stuck.push(s.o); } else this.scene.remove(s.o);
    const gx = x - this.side, dir = Math.abs(gx) < 2.4 ? '' : gx > 0 ? ' More to the left.' : ' More to the right.'; this.say(s.elf ? pick(['"I am OK! Again! Again!"', '"Did we win?"', '"There is snow in my ears."']) : what === 'krampus' ? 'HEY! Right on the nose!' : what === 'tower' ? `Oops, that was the tower!${dir}` : what === 'wall' ? `So close!${dir || ' A bit lower.'}` : z > -this.far + 0.6 ? `Too short!${dir}` : Math.abs(gx) > 13 ? `Right past it!${dir}` : `Right over the top!${dir}`, 2.6); if (what === 'krampus' || what === 'wall') { this.scare = this.t + 1.6; sfx('growl'); } this.load();
  }
  boom(o) {
    this.done = this.t; this.scene.remove(o); this.scare = 1e9; this.shake = 0.8; sfx('boom'); sfx('bossDown'); this.game.whiteOut(); const at = [this.side, 2.2, -this.far + 0.8]; for (const n of [90, 70]) this.fx.burst(...at, { n, colors: BANG, speed: 11, up: 9, size: 0.22, life: 1.6 }); this.gate.visible = false; this.say('BOOOOOM! CHAAAARGE!', 3); this.game.fx.bump?.(0.4);
    for (let i = 0; i < 9; i++) { const m = new T.Mesh(this.plank ??= this.keep(new T.BoxGeometry(0.8, 2.4, 0.25)), this.brown ??= this.keep(new T.MeshLambertMaterial({ color: 0x8a5a34 }))), a = (i - 4) * 0.28, v = [Math.sin(a) * 9, 7 + i * 5 % 7, 5 + i * 3 % 5]; this.scene.add(m); this.fx.play(null, 2.4, k => { const t = k * 2.4; m.position.set(at[0] + v[0] * t, Math.max(0.15, at[1] + v[1] * t - G * t * t / 2), at[2] + v[2] * t); if (m.position.y > 0.2) m.rotation.set(t * 5 + i, t * 3, i); }); }
  }
  words() { const [b, e, p] = this.box.children, set = (q, t) => { if (q.textContent !== t) q.textContent = t; }, w = this.wind; set(b, `🎯 ${this.shots}`); set(e, `↔️ ${Math.round(Math.abs(this.turn))}° ${this.turn < -0.5 ? 'left' : this.turn > 0.5 ? 'right' : ''}   ↕️ ${Math.round(this.tip)}°${w ? `   💨 ${w > 0 ? '➡️' : '⬅️'} ${Math.abs(w).toFixed(1)}` : ''}`); set(p, this.note > 0 ? this.said : ''); }
  skip() { this.game.pause(true); }
  // The camera stands behind the catapult, and flies after the shot.
  draw(r, w, h) {
    const c = this.camera, wide = w / h, a = this.turn * RAD, k = 0.07, j = () => (Math.random() - 0.5) * this.shake, s = this.shot, eye = new T.Vector3(), look = new T.Vector3(); if (this.done) { eye.set(this.side * 0.6 + 4, 6, -this.far + 21); look.set(this.side, 2.5, -this.far); } else if (s && s.t > 0.25) { const [x, y, z] = s.last; eye.set(x * 0.9, Math.max(3, y + 2.4), z + 8); look.set(x, y * 0.85, z - 5); } else { eye.set(-Math.sin(a) * 11 + 1.6, 6.4, Math.cos(a) * 11); look.set(Math.sin(a) * 26, 1 + this.tip * 0.05, -Math.cos(a) * 26); }
    if (this.still) { eye.set(2.6, 5, 10.5); look.set(this.side * 0.3, 2, -26); }      // in a headset you stand still, and watch it fly
    this.eye.lerp(eye, this.still ? 1 : k); this.look.lerp(look, this.still ? 1 : k * 1.3); c.position.set(this.eye.x + j(), this.eye.y + j(), this.eye.z + j()); c.lookAt(this.look); c.aspect = wide; c.fov = wide < 0.8 ? 66 : 46; c.updateProjectionMatrix(); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.render(this.scene, c);
  }
  dispose() { this.fx.clear(); this.own.forEach(o => o.dispose()); }
}
