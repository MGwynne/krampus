// ---------------------------------------------------------------------------
// fx.js: things that look good but never change the rules: sparks, red
// warning shapes, floating numbers, rings and screen shake.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';

const MAX = 420;
const rnd = (a, b) => a + Math.random() * (b - a);

export class FX {
  constructor(scene, layer) {
    this.scene = scene; this.layer = layer;       // layer = the HTML element for floating text
    this.shake = 0; this.timed = []; this.texts = [];
    const geo = new T.IcosahedronGeometry(1, 0);
    this.mesh = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0.08 }), MAX);
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, new T.Color(1, 1, 1));
    this.parts = Array.from({ length: MAX }, () => ({ life: 0 }));
    this.next = 0;
    this.o = new T.Object3D(); this.c = new T.Color();
    scene.add(this.mesh);
  }

  // Throw n little pieces out from a point.
  burst(x, y, z, o = {}) {
    const { n = 12, colors = [0xffffff], speed = 3, up = 2.5, size = 0.08, life = 0.6, grav = 9, spread = 0.1 } = o;
    for (let i = 0; i < n; i++) {
      const q = this.parts[this.next], a = rnd(0, 6.283), s = speed * rnd(0.3, 1);
      q.x = x + rnd(-spread, spread); q.y = y + rnd(-spread, spread); q.z = z + rnd(-spread, spread);
      q.vx = Math.sin(a) * s; q.vz = Math.cos(a) * s; q.vy = up * rnd(0.4, 1.2);
      q.size = size * rnd(0.6, 1.3); q.life = q.max = life * rnd(0.7, 1.2); q.grav = grav; q.spin = rnd(-9, 9);
      this.c.set(colors[Math.floor(Math.random() * colors.length)]);
      this.mesh.setColorAt(this.next, this.c);
      this.next = (this.next + 1) % MAX;
    }
    this.mesh.instanceColor.needsUpdate = true;
  }

  text(x, y, z, msg, cls = '') {
    const el = document.createElement('div');
    el.className = 'float ' + cls; el.textContent = msg;
    this.layer.appendChild(el);
    this.texts.push({ el, x: x + rnd(-0.15, 0.15), y, z, t: 0 });
  }

  // Draw something for a while: tick(k) is called with k going 0 -> 1.
  play(obj, time, tick, done) {
    if (obj) this.scene.add(obj);
    const h = { obj, t: 0, time, tick, dead: false, remove: () => { h.dead = true; } };
    h.done = done;
    this.timed.push(h);
    return h;
  }

  flat(geo, color, opacity, y = 0.03) {
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: T.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 2;
    return m;
  }

  // The red "danger here soon" shape. It fills up; when it is full, the attack lands.
  //   circle: {x, z, r}   line: {x, z, angle, length, width}   arc: {x, z, angle, r, half}
  warn(s, time, color = 0xff2b2b) {
    const g = new T.Group(); g.position.set(s.x, 0, s.z); g.rotation.y = s.angle || 0;
    let fill, full;
    if (s.length) {
      const geo = () => new T.PlaneGeometry(s.width, s.length).translate(0, -s.length / 2, 0);
      g.add(this.flat(geo(), color, 0.32));
      fill = this.flat(geo(), color, 0.45, 0.04);
      for (const k of [-1, 1]) g.add(this.flat(new T.PlaneGeometry(0.06, s.length).translate(k * s.width / 2, -s.length / 2, 0), 0xffffff, 0.75, 0.045));
      full = k => fill.scale.set(1, Math.max(k, 0.01), 1);
    } else {
      const from = s.half ? -Math.PI / 2 - s.half : 0, len = s.half ? s.half * 2 : Math.PI * 2;
      g.add(this.flat(new T.CircleGeometry(s.r, 40, from, len), color, 0.32));
      g.add(this.flat(new T.RingGeometry(s.r - 0.07, s.r, 40, 1, from, len), 0xffffff, 0.8, 0.045));
      fill = this.flat(new T.CircleGeometry(s.r, 40, from, len), color, 0.45, 0.04);
      full = k => fill.scale.setScalar(Math.max(k, 0.01));
    }
    g.add(fill);
    const h = this.play(g, time, full); h.shape = s; return h;             // the little map draws the shape too
  }

  ring(x, z, r, color = 0xffffff, time = 0.35, y = 0.1) {
    const m = this.flat(new T.RingGeometry(0.8, 1, 36), color, 0.9, y); m.position.x = x; m.position.z = z;
    return this.play(m, time, k => { m.scale.setScalar(0.2 + r * k); m.material.opacity = 0.9 * (1 - k); });
  }

  explosion(x, z, r, colors = [0xffd76a, 0xff7a2a, 0xffffff]) {
    const m = new T.Mesh(new T.SphereGeometry(1, 16, 10), new T.MeshBasicMaterial({ color: colors[0], transparent: true, opacity: 0.8, depthWrite: false }));
    m.position.set(x, 0.2, z);
    this.play(m, 0.25, k => { m.scale.setScalar(r * (0.4 + 0.6 * k)); m.material.opacity = 0.8 * (1 - k); });
    this.ring(x, z, r * 1.1, colors[1]);
    this.burst(x, 0.3, z, { n: 18, colors, speed: r * 3, up: 4, size: 0.1 });
  }

  // The candy-cane swoosh in front of the elf.
  slash(x, z, angle, flip) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = angle;
    const a = this.flat(new T.RingGeometry(0.75, 1.5, 24, 1, -Math.PI / 2 - 0.95, 1.9), 0xffffff, 0.8, 0.55);
    const b = this.flat(new T.RingGeometry(0.95, 1.2, 24, 1, -Math.PI / 2 - 0.95, 1.9), 0xff3049, 0.9, 0.56);
    g.add(a, b);
    this.play(g, 0.16, k => { g.rotation.y = angle + (flip ? 1 : -1) * (0.7 - 1.4 * k); a.material.opacity = 0.75 * (1 - k); b.material.opacity = 0.9 * (1 - k); });
  }

  bump(amount) { this.shake = Math.max(this.shake, amount); }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 0.9);
    for (let i = 0; i < MAX; i++) {
      const q = this.parts[i];
      if (q.life > 0) {
        q.life -= dt; q.vy -= q.grav * dt;
        q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
        if (q.y < 0.05) { q.y = 0.05; q.vy *= -0.3; q.vx *= 0.7; q.vz *= 0.7; }
        this.o.position.set(q.x, q.y, q.z); this.o.rotation.set(q.life * q.spin, q.life * q.spin, 0);
        this.o.scale.setScalar(Math.max(0.0001, q.size * Math.min(1, q.life / q.max * 2)));
      } else { this.o.position.set(0, -50, 0); this.o.scale.setScalar(0.0001); }
      this.o.updateMatrix(); this.mesh.setMatrixAt(i, this.o.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    for (const h of [...this.timed]) {
      h.t += dt;
      if (!h.dead) h.tick?.(Math.min(1, h.t / h.time), dt);
      if (h.t >= h.time) { h.done?.(); h.dead = true; }
    }
    this.timed = this.timed.filter(h => { if (h.dead) this.drop(h.obj); return !h.dead; });
    for (const t of this.texts) t.t += dt;
    this.texts = this.texts.filter(t => { if (t.t > 0.9) t.el.remove(); return t.t <= 0.9; });
  }

  // Place floating text over the 3D scene (called once per drawn frame).
  placeText(toScreen) {
    for (const t of this.texts) {
      const s = toScreen(t.x, t.y + t.t * 0.9, t.z); t.el.style.display = s.behind ? 'none' : '';
      t.el.style.transform = `translate(${s.x}px,${s.y}px) translate(-50%,-50%) scale(${1 + 0.4 * Math.max(0, 0.2 - t.t) / 0.2})`;
      t.el.style.opacity = Math.min(1, (0.9 - t.t) * 3);
    }
  }

  // Only the flat warning/ring shapes own their geometry; models share theirs.
  drop(obj) {
    if (!obj) return;
    this.scene.remove(obj);
    obj.traverse(m => { if (m.isMesh && !m.userData.outline && m.material.isMeshBasicMaterial) { m.geometry.dispose(); m.material.dispose(); } });
  }
  clear() {
    this.timed.forEach(h => this.drop(h.obj)); this.timed = [];
    this.texts.forEach(t => t.el.remove()); this.texts = [];
    this.parts.forEach(q => { q.life = 0; }); this.shake = 0;
  }
}
