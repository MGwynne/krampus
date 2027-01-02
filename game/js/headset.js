// ---------------------------------------------------------------------------
// headset.js: what any of our games needs to be played in a VR headset (WebXR). Krampus (vr.js) and Pip & Pom
// (pip-and-pom/js/vr.js) both build on it. Nothing here runs until somebody with a headset presses 🥽.
//   the rig      a platform that carries you about. Your real head and hands move inside it.
//   Board        a little picture that floats in the room. A web page cannot be seen in VR, so the
//                health, the messages and the menus are copied from the page onto these.
// The game fills in the rest: player, title, free, act(), enter(), exit(), step(), paint() and what is on the boards.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { add } from './models.js';

export const EYE = 1.22, INK = '#1b1230', GOLD = '#ffc93c', DIM = '#cfc8e6';      // EYE: how high the elf's eyes are
const TURN = Math.PI / 6, FAST = 2.4, SLOW = 1.2;       // one turn, and how fast a hand must move to count as a swing (metres a second)

// ------------------------------------------------------------- pictures ---
const pictures = new Map(); let loaded = 0;                         // an icon from the page, as something a canvas can draw
export function picture(svg) {
  if (!pictures.has(svg)) { const i = new Image(); i.onload = () => { i.ok = true; loaded++; }; i.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" ')); pictures.set(svg, i); }
  const i = pictures.get(svg); return i.ok ? i : null;
}
export const box = (x, l, t, w, h, r, fill, edge, line = 5) => { x.beginPath(); x.roundRect(l, t, w, h, r); if (fill) { x.fillStyle = fill; x.fill(); } if (edge) { x.strokeStyle = edge; x.lineWidth = line; x.stroke(); } };
export const write = (x, s, l, t, size, color = '#fff', { align = 'center', font = 'Body', max } = {}) => { x.font = `700 ${size}px ${font}, system-ui, sans-serif`; x.textAlign = align; x.textBaseline = 'middle'; x.fillStyle = color; x.fillText(s, l, t, max); };
export function lines(x, s, size, wide) { x.font = `700 ${size}px Body, system-ui, sans-serif`; const out = []; let now = ''; for (const w of s.trim().split(/\s+/)) { const next = now ? `${now} ${w}` : w; if (now && x.measureText(next).width > wide) { out.push(now); now = w; } else now = next; } return now ? [...out, now] : out; }

// A piece of the page, drawn onto a board: boxes, words and simple drawings. Gives back where its buttons are.
export function copyPage(x, el, S) {
  const R = el.getBoundingClientRect(), high = Math.max(R.height, el.scrollHeight), k = Math.min(1.7, (S - 20) / R.width, (S - 20) / high), L = (S - R.width * k) / 2, U = (S - high * k) / 2, top = R.top - el.scrollTop, spots = [], at = r => [L + (r.left - R.left) * k, U + (r.top - top) * k, r.width * k, r.height * k];
  const visit = e => {
    const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (c.display === 'none' || !r.width) return; let [l, t, w, h] = at(r); if (e === el) { t = U; h = high * k; } const line = parseFloat(c.borderTopWidth) * k, rim = c.outlineStyle !== 'none' ? parseFloat(c.outlineWidth) * k : 0, clear = v => /, 0\)$|transparent/.test(v);
    if (e.tagName.toLowerCase() === 'svg') { for (const p of e.querySelectorAll('path')) { const q = getComputedStyle(p); x.save(); x.translate(l, t); x.scale(w / 100, h / 100); x.strokeStyle = q.stroke; x.lineWidth = parseFloat(q.strokeWidth); x.stroke(new Path2D(p.getAttribute('d'))); x.restore(); } return; }
    if (!clear(c.backgroundColor) || line) box(x, l + line / 2, t + line / 2, w - line, h - line, Math.min(h / 2, parseFloat(c.borderTopLeftRadius) * k || 0), clear(c.backgroundColor) ? null : c.backgroundColor, line && !clear(c.borderTopColor) ? c.borderTopColor : null, line); if (rim) box(x, l - rim / 2, t - rim / 2, w + rim, h + rim, parseFloat(c.borderTopLeftRadius) * k + rim / 2, null, c.outlineColor, rim);
    if (e.tagName === 'BUTTON') spots.push({ name: e.textContent.trim(), e, l, t, w, h, go: () => e.click() });
    for (const n of e.childNodes) if (n.nodeType === 1) visit(n); else if (n.data?.trim()) { const g = document.createRange(), chars = [...n.data]; let row = '', was = null, o = 0; const put = () => { if (row.trim() && was) { const [a, b, , d] = at(was); x.font = `${c.fontWeight} ${parseFloat(c.fontSize) * k}px ${c.fontFamily}`; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillStyle = c.color; x.fillText(row, a, b + d / 2 + 1); } row = ''; was = null; }; for (const ch of chars) { g.setStart(n, o); g.setEnd(n, o += ch.length); const q = g.getBoundingClientRect(); if (!q.width) { row += was ? ch : ''; continue; } if (was && Math.abs(q.top - was.top) > q.height / 2) put(); was ??= q; row += ch; } put(); }      // one line at a time
  }; visit(el); return spots;
}

// Drawn again only when key changes: sending a picture to the headset takes time.
export class Board {
  constructor(w, h, metres, order = 1000) {
    this.canvas = document.createElement('canvas'); this.canvas.width = w; this.canvas.height = h; this.x = this.canvas.getContext('2d'); this.map = new T.CanvasTexture(this.canvas); this.map.colorSpace = T.SRGBColorSpace; this.map.anisotropy = 4;
    this.mesh = new T.Mesh(new T.PlaneGeometry(metres, metres * h / w), new T.MeshBasicMaterial({ map: this.map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })); this.mesh.renderOrder = order; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  draw(key, fn) { key += loaded; if (key === this.key) return; this.key = key; const { x, canvas: c } = this; x.clearRect(0, 0, c.width, c.height); fn(x, c.width, c.height); this.map.needsUpdate = true; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.map.dispose(); }
}

// A bar with something in it, and a square with a picture in it (and a shadow that goes round while you wait).
export function bar(x, l, t, wide, high, k, color, text, size) { box(x, l, t, wide, high, high / 2, 'rgba(10,6,24,.9)'); if (k > 0) { x.save(); x.beginPath(); x.roundRect(l, t, wide, high, high / 2); x.clip(); x.fillStyle = color; x.fillRect(l, t, wide * Math.min(1, k), high); x.restore(); } box(x, l, t, wide, high, high / 2, null, '#fff', 4); write(x, text, l + wide / 2, t + high / 2 + 2, size, '#fff', { max: wide - 20 }); }
export function slot(x, l, t, size, { ok, k = 0, secs, key }, art) {
  const h = size / 2; box(x, l, t, size, size, size / 5, 'rgba(10,6,24,.9)'); art(l + h, t + h); if (k > 0) { x.save(); x.beginPath(); x.roundRect(l, t, size, size, size / 5); x.clip(); x.beginPath(); x.moveTo(l + h, t + h); x.arc(l + h, t + h, size * 0.78, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); x.fillStyle = 'rgba(12,8,28,.78)'; x.fill(); x.restore(); write(x, String(secs), l + h, t + h + 2, size * 0.44); }
  box(x, l, t, size, size, size / 5, null, ok ? GOLD : '#8d86a8', 7); const w = Math.max(44, key.length * 19 + 14); box(x, l + size + 10 - w, t + size - 32, w, 42, 12, '#fff'); write(x, key, l + size + 10 - w / 2, t + size - 10, 28, INK);
}

export class Headset {
  constructor(game, buttons) {
    this.game = game; this.on = this.busy = false; this.buttons = buttons;
    for (const b of buttons) b.addEventListener('click', () => this.start());
    game.renderer.xr.addEventListener('sessionend', () => this.stop()); const look = () => navigator.xr?.isSessionSupported('immersive-vr').then(ok => { this.ready = ok; for (const b of buttons) b.hidden = !ok; }).catch(() => {}); look(); navigator.xr?.addEventListener?.('devicechange', look);
  }
  // ----------------------------------------- what each game says for itself ---
  get player() { return null; }                     // whose eyes you look through, or nobody
  get free() { return false; }                      // may a real step move the elf?
  get title() { return { x: 0, z: 4.7 }; }          // where you stand when there is nobody
  get menuOpen() { return false; }
  get pressFrom() { return 0; }                     // a menu can be pressed after this moment
  get sun() { return this.game.sun; }
  enter() {} exit() {} away() {} step() {} paint() {} act() {} move() {} less() {}

  // ------------------------------------------------------- in and out of VR ---
  async start() {
    if (this.on || this.busy) return; const { renderer } = this.game, { xr } = renderer; this.busy = true; let session;
    try {
      session = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['layers'] });
      this.build(); xr.enabled = true; xr.setReferenceSpaceType('local-floor'); xr.setFoveation(1);
      await xr.setSession(session); if (this.ended) return;
      session.addEventListener('visibilitychange', () => { if (session.visibilityState !== 'visible') this.away(); else { this.calm = performance.now() + 500; this.menuAt = null; } });      // back from the headset's own menu: ours comes in front of you, and the press that closed theirs does not count
      xr.getReferenceSpace().addEventListener('reset', () => { this.fit = 0; });
      this.session = session; this.on = true; this.enter(); this.shadow = this.sun.shadow.mapSize.x; this.shadows(1024); this.easy(0);
      renderer.setAnimationLoop((now, frame) => { if (frame) this.frame(now, frame); });
    } catch (e) { console.warn('VR did not start:', e); await session?.end().catch(() => {}); this.stop(); const b = this.buttons.find(b => b.offsetParent && b.textContent.length > 3) || this.buttons.at(-1), old = b.textContent; b.textContent = 'VR did not start. Try again?'; setTimeout(() => { b.textContent = old; }, 4000); }
    this.busy = false;
  }
  leave() { const s = this.session; setTimeout(() => s?.end().catch(() => {}), 0); }      // not in the middle of drawing a picture
  stop() {                                          // put everything back exactly as it was
    const { renderer } = this.game, was = this.on; this.ended = true; this.on = false; this.session = null; renderer.setAnimationLoop(null); renderer.xr.enabled = false; this.exit(was);
    if (this.rig) { this.rig.removeFromParent(); this.words.removeFromParent(); for (const b of this.boards) b.dispose(); this.texts.forEach(s => this.drop(s)); this.rig.traverse(m => { if (m.userData.own) { m.geometry.dispose(); m.material.dispose(); } }); this.rig = null; }
    if (was) { renderer.shadowMap.autoUpdate = true; this.easy(0); this.shadows(this.shadow); this.away(); this.game.resize(); this.game.applyView(); }
  }
  shadows(size) { const s = this.sun.shadow; s.mapSize.set(size, size); s.map?.dispose(); s.map = null; }

  // Can the headset not keep up? Then draw less: less() says what goes first.
  easy(level) { this.level = level; this.late = 0; this.less(level); }
  watch(dt) { this.late = Math.max(0, this.late + (dt > 1 / 55 ? dt : -dt * 2)); if (this.late > 2.5 && this.level < 2) this.easy(this.level + 1); }

  build(chart) {
    const { game } = this, { xr } = game.renderer, rig = this.rig = new T.Group(), own = m => { m.userData.own = true; m.frustumCulled = false; return m; }; this.words = new T.Group(); game.scene.add(rig, this.words);
    Object.assign(this, { ended: false, yaw: 0, fit: 0, scale: 1, lift: 0, height: 0, head: new T.Vector3(), last: null, turn: new T.Quaternion(), local: Math.PI, gave: null, who: null, walk: null, menuAt: null, spots: [], hurt: 0, health: null, texts: new Map(), held: {}, calm: 0, armed: true, swinging: null, n: 0, time: 0, pictures: 0, follow: null, page: 0, serial: 0, first: null });
    this.camera = new T.PerspectiveCamera(70, 1, 0.05, 200); rig.add(this.camera);
    this.stats = new Board(1024, 250, 0.74); this.news = new Board(1024, 420, 1.15, 1001); this.menu = new Board(1024, 1024, 1.5, 1010); this.hint = new Board(512, 110, 0.95, 1002); this.chart = new Board(8, 8, 0.15, 900); this.chart.map.dispose(); this.chart.map = this.chart.mesh.material.map = new T.CanvasTexture(chart); this.chart.map.colorSpace = T.SRGBColorSpace;
    this.boards = [this.stats, this.news, this.menu, this.hint, this.chart]; this.near = new T.Group(); rig.add(this.near, this.menu.mesh); this.words.add(this.hint.mesh); this.near.add(this.stats.mesh, this.news.mesh);
    this.stats.mesh.position.set(0, -0.44, -1.05); this.stats.mesh.rotation.x = -0.4; this.news.mesh.position.set(0, 0.3, -1.35); this.news.mesh.rotation.x = 0.2;
    this.shade = own(new T.Mesh(new T.SphereGeometry(0.25, 16, 12), new T.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, side: T.BackSide, depthTest: false, depthWrite: false, fog: false, toneMapped: false }))); this.shade.renderOrder = 1005; rig.add(this.shade);      // black for a door, red for an ouch
    this.hands = ['left', 'right'].map(side => {
      const aim = new T.Group(), grip = new T.Group(), hand = { aim, grip, side, source: null }; aim.visible = grip.visible = false; rig.add(aim, grip);
      hand.beam = own(new T.Mesh(new T.CylinderGeometry(0.002, 0.004, 1, 8).translate(0, 0.5, 0).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.8, depthTest: false, fog: false, toneMapped: false }))); hand.beam.renderOrder = 1011; hand.beam.visible = false; aim.add(hand.beam); return hand;
    });
    const m = this.mitten = new T.Group(); add(m, 'sph', [0.055, 14], 0x2f9d55, [0, 0, 0]); add(m, 'tor', [0.04, 0.014], 0xffffff, [0, -0.005, 0.045]); add(m, 'cyl', [0.045, 0.036, 0.2, 14], 0x2f9d55, [0, -0.02, 0.15], { rot: [Math.PI / 2 - 0.15, 0, 0] }); this.chart.mesh.position.set(0, 0.11, -0.03); this.chart.mesh.rotation.x = -0.9; m.add(this.chart.mesh);
  }

  // ---------------------------------------------------------- every picture ---
  frame(now, frame) {
    const { game } = this, pose = frame.getViewerPose(game.renderer.xr.getReferenceSpace()), dt = this.was ? Math.min(0.05, Math.max(0, (now - this.was) / 1000)) : 0; this.was = now; if (!pose) return; this.track(frame, game.renderer.xr.getReferenceSpace());
    const { position: a, orientation: q } = pose.transform; this.head.set(a.x, a.y, a.z); this.turn.set(q.x, q.y, q.z, q.w); this.time += dt; this.watch(dt); const { shadowMap } = game.renderer; shadowMap.autoUpdate = false; if (this.pictures++ % 3 === 0) shadowMap.needsUpdate = true;
    const f = new T.Vector3(0, 0, -1).applyQuaternion(this.turn); if (Math.abs(f.y) < 0.95) this.local = Math.atan2(f.x, f.z);       // straight up or down is no direction
    if (this.fit++ < 1 || this.fit === 30) this.fitHeight();          // at once, and again when you have stood up
    this.face(); this.buttonsNow(dt); this.face(); if (!game.manual) this.step(dt); this.face(); this.stand(); this.draw(dt);
  }
  // Your own height should be the elf's height, so the world grows or shrinks until your eyes and your feet both fit.
  fitHeight() { const h = Math.max(0.5, this.head.y); this.scale = Math.max(0.62, Math.min(1.15, EYE / h)); this.lift = EYE - this.scale * h; }
  // Where are the controllers, and what do they press? We ask again for every picture, because the headset takes them away
  // and gives us new ones whenever it likes: for its own menu, when one falls asleep, or when it sees bare hands.
  track(frame, space) {
    const all = [...this.session.inputSources].filter(s => s.gamepad && !s.hand); for (const h of this.hands) {
      const s = h.source = all.find(s => s.handedness === h.side) || null; for (const [o, at] of [[h.aim, s?.targetRaySpace], [h.grip, s?.gripSpace]]) { const t = at && frame.getPose(at, space)?.transform; o.visible = !!t; if (t) { const { position: a, orientation: q } = t; o.position.set(a.x, a.y, a.z); o.quaternion.set(q.x, q.y, q.z, q.w); } }
    }
  }
  // You look where the elf looks. If the game turns the elf (a new room), then the whole platform turns.
  face() {
    const p = this.player; if (!p) { if (this.who !== 'title') { this.who = 'title'; this.yaw = Math.PI - this.local; this.last = null; } return; }
    if (p !== this.who || p.angle !== this.gave) { this.who = p; this.yaw = p.angle - this.local; this.last = null; } p.angle = this.gave = this.local + this.yaw; p.turning = 0; p.backwards = false;
  }
  // Put the platform so that your head is where the elf is. A real step moves the elf too, and walls stop him.
  stand() {
    const { head: h, scale: s, rig, free, player: p } = this, c = Math.cos(this.yaw), n = Math.sin(this.yaw), out = (x, z) => [s * (x * c + z * n), s * (z * c - x * n)]; rig.scale.setScalar(s);
    if (free && this.last) { const [x, z] = out(h.x - this.last.x, h.z - this.last.z); if (Math.hypot(x, z) < 0.6) this.move(p, x, z); }
    if (free || !this.last) { const [x, z] = out(h.x, h.z), at = p || this.title; rig.position.set(at.x - x, this.lift, at.z - z); (this.last ??= new T.Vector3()).copy(h); } else if (this.moving) this.last = null;     // in a menu you can lean about freely
    rig.position.y = this.lift; rig.rotation.y = this.yaw; rig.updateMatrixWorld(true);
  }

  // ------------------------------------------------------------- controllers ---
  hand(side) { return this.hands.find(h => h.side === side); }
  buzz(side, much, ms) { const g = this.hand(side)?.source?.gamepad; try { (g?.hapticActuators?.[0]?.pulse?.(much, ms) ?? g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: much, weakMagnitude: much }))?.catch?.(() => {}); } catch { /* no motor */ } }
  buttonsNow(dt) {
    const { player: p, menuOpen: menu } = this, L = this.hand('left')?.source?.gamepad, R = this.hand('right')?.source?.gamepad, down = (g, i) => !!g?.buttons[i]?.pressed, edge = (k, v) => { const was = this.held[k]; this.held[k] = v; return v && !was; }, stick = g => { const a = g?.axes || [], x = a[2] ?? a[0] ?? 0, y = a[3] ?? a[1] ?? 0; return [x, y]; };
    // Walk where you look: forwards, backwards and sideways, as fast as you push.
    const [sx, sy] = this.stick = stick(L), push = Math.min(1, Math.hypot(sx, sy)); this.walk = null;
    if (p && push > 0.18) { const k = (push - 0.18) / 0.82 / Math.hypot(sx, sy), a = p.angle, f = -sy * k, s = sx * k; this.walk = [Math.sin(a) * f - Math.cos(a) * s, Math.cos(a) * f + Math.sin(a) * s]; }
    const [tx] = stick(R); if (edge('turn', Math.abs(tx) > (this.held.turn ? 0.4 : 0.7)) && this.free && p) { this.yaw -= Math.sign(tx) * TURN; p.angle = this.gave = this.local + this.yaw; }
    if (edge('fit', down(R, 3))) this.fitHeight();
    const fired = down(R, 0) && !this.held.fire, fired2 = down(L, 0) && !this.held.fire2, chose = down(R, 4) && !this.held.chose; this.held.fire = down(R, 0); this.held.fire2 = down(L, 0); this.held.chose = down(R, 4);
    for (const h of this.hands) h.beam.visible = false;
    // Right: trigger 0, squeeze 1, A 4, B 5. Left: trigger 0, squeeze 1, stick 3, X 4, Y 5.
    this.act({ menu, edge, press: (k, v) => { const was = this.held[k]; this.held[k] = v; return v === !!was ? 0 : v ? 1 : -1; }, R: i => down(R, i), L: i => down(L, i) });
    if (menu) this.point(fired || chose ? 'right' : fired2 ? 'left' : null);
    // A real swing: the end of the sword moves fast. It must slow down before the next one counts.
    const grip = this.hand('right')?.grip; if (grip?.visible && dt > 0) { const tip = new T.Vector3(0, 0, -0.45).applyQuaternion(grip.quaternion).add(grip.position), v = this.swinging ? tip.distanceTo(this.swinging) / dt : 0; this.swinging = tip; if (v < SLOW) this.armed = true; else if (v > FAST && v < 30 && this.armed && !menu && this.canSwing) { this.armed = false; this.swing(); } } else this.swinging = null;
  }
  // Point at a menu. Which button does each beam touch? pressed = the hand that wants to press it.
  point(pressed) {
    this.over = null; const ray = this.ray ??= new T.Raycaster(); this.menu.mesh.updateWorldMatrix(true, false);
    for (const h of this.hands) {
      h.beam.visible = h.aim.visible; if (!h.beam.visible) continue; h.aim.updateWorldMatrix(true, false); ray.ray.origin.setFromMatrixPosition(h.aim.matrixWorld); ray.ray.direction.set(0, 0, -1).transformDirection(h.aim.matrixWorld);
      const hit = this.menu.mesh.visible && ray.intersectObject(this.menu.mesh)[0]; h.beam.scale.z = hit ? hit.distance / this.rig.scale.x : 2.5; if (!hit) continue;
      const x = hit.uv.x * 1024, y = (1 - hit.uv.y) * 1024, s = this.spots.find(s => x > s.l && x < s.l + s.w && y > s.t && y < s.t + s.h); if (!s) continue; if (!this.over || h.side === pressed) this.over = s;
      if (h.side === pressed && performance.now() > Math.max(this.pressFrom, this.calm)) { this.buzz(pressed, 0.4, 30); s.go(); return; }
    }
  }

  // ------------------------------------------------------------- drawing ---
  draw(dt) {
    if (!this.on) return; const l = this.hand('left')?.grip; if (l && this.mitten.parent !== l) l.add(this.mitten);
    // The boards follow your head, but a little late, so that they do not feel glued to your nose.
    const want = this.local + Math.PI, d = Math.atan2(Math.sin(want - (this.follow ?? want)), Math.cos(want - (this.follow ?? want))); this.follow = want - d * Math.max(0, 1 - dt * 7); this.near.position.copy(this.head); this.near.rotation.y = this.follow; this.shade.position.copy(this.head);
    this.paint(dt);
  }
  // The sword is in your right hand, and points away from you.
  grip(eyes, on) { const g = this.hand('right')?.grip, { hand, arm } = eyes; if (g && hand.parent !== g) g.add(hand); hand.visible = !!g && on; if (!arm) return; hand.position.set(0, 0, 0); hand.rotation.set(0, 0, 0); hand.scale.setScalar(0.62); arm.position.set(0, 0, 0); arm.rotation.set(-0.35, Math.PI, 0, 'YXZ'); }
  // A colour over everything: [colour, how much].
  tint(color, k) { const m = this.shade.material; m.color.set(color); m.opacity = k; this.shade.visible = k > 0; }
  ouch(health, same, dt) { if (health !== null && this.health !== null && health < this.health && same) { this.hurt = 1; for (const s of ['left', 'right']) this.buzz(s, 0.8, 120); } this.health = health; this.hurt = Math.max(0, this.hurt - dt * 2.5); }
  // Fog counts in your metres, not in the game's.
  render(scene) { if (this.rig.parent !== scene) scene.add(this.rig, this.words); const { fog } = scene, far = fog && [fog.near, fog.far], k = this.rig.scale.x; if (fog) { fog.near /= k; fog.far /= k; } this.game.renderer.render(scene, this.camera); if (fog) [fog.near, fog.far] = far; }

  // The board above: the boss's health, big news and small news.
  drawNews({ boss = null, big = null, toast = '', foot = '' }) {
    this.news.mesh.visible = !!(boss || big || toast) && !this.menuOpen; if (!this.news.mesh.visible) return;
    this.news.draw([boss && boss.name + Math.round(boss.hp * 300), toast, big, foot].join('|'), (x, w) => {
      if (boss) { box(x, 120, 4, w - 240, 112, 30, 'rgba(27,18,48,.8)'); write(x, boss.name, w / 2, 36, 36, GOLD, { font: 'Title', max: w - 300 }); box(x, 160, 64, w - 320, 38, 19, 'rgba(10,6,24,.9)'); if (boss.hp > 0) box(x, 160, 64, Math.max(38, (w - 320) * boss.hp), 38, 19, '#f0603c'); box(x, 160, 64, w - 320, 38, 19, null, '#fff', 4); for (let i = 1; i < boss.parts; i++) { x.fillStyle = '#fff'; x.fillRect(160 + (w - 320) * i / boss.parts - 2, 64, 5, 38); } }
      if (big) { box(x, 60, 128, w - 120, 142, 40, 'rgba(27,18,48,.82)'); write(x, big[0], w / 2, 178, 66, GOLD, { font: 'Title', max: w - 180 }); write(x, big[1] || '', w / 2, 240, 34, '#fff', { max: w - 180 }); }
      if (toast) { const list = lines(x, toast, 34, w - 150).slice(0, 3), high = list.length * 42 + 20, t = big ? 282 : 140; box(x, 40, t, w - 80, high + (foot ? 40 : 0), 26, 'rgba(27,18,48,.9)', GOLD, 4); list.forEach((s, i) => write(x, s, w / 2, t + 32 + i * 42, 34)); if (foot) write(x, foot, w / 2, t + high + 10, 28, DIM, { max: w - 130 }); }
    });
  }
  // A menu. heads and texts are words. leave: the way out, which is on every page. list: { name, small, go, e, off, main, on, leave, pic(x, left, top, size) }. With cards, they stand side by side.
  // Pressing one here presses the real one on the page.
  drawMenu(m) {
    const { mesh } = this.menu; mesh.visible = !!m; if (!m) { this.menuAt = null; this.spots = []; this.over = null; return; } const { id, heads = [], texts = [], cards, help = [], copy } = m; let { list = [] } = m;
    if (this.menuAt !== m.at) { this.menuAt = m.at; this.page = 0; this.over = null; const a = this.local; mesh.position.set(this.head.x + Math.sin(a) * 1.55, this.head.y - 0.06, this.head.z + Math.cos(a) * 1.55); mesh.rotation.set(0, a + Math.PI, 0); }
    if (copy) { this.menu.draw(`${id}|${copy.outerHTML}|${this.over?.name}`, (x, w) => { this.spots = copyPage(x, copy, w); const o = this.over && this.spots.find(s => s.name === this.over.name && Math.abs(s.l - this.over.l) + Math.abs(s.t - this.over.t) < 40); if (o) box(x, o.l - 5, o.t - 5, o.w + 10, o.h + 10, 16, null, GOLD, 6); }); return; }
    const last = list.filter(s => s.leave), most = 15 - last.length, mine = list.filter(s => !s.leave); if (mine.length > most) { const n = most - 1, pages = Math.ceil(mine.length / n); this.page %= pages; list = [...mine.slice(this.page * n, (this.page + 1) * n), { name: `More ▶ (${this.page + 1} of ${pages})`, small: '', go: () => { this.page++; } }, ...last]; }
    if (list[0]?.e !== this.first) { this.first = list[0]?.e; this.serial++; }          // the same words, but new buttons
    const at = this.over ? list.findIndex(s => this.over.name === s.name) : -1; this.menu.draw([id, this.serial, ...heads, ...texts, ...list.map(s => s.name + s.small + s.off + s.on), at].join('|'), (x, w) => {
      const n = list.length, rows = texts.flatMap(s => lines(x, s, 30, w - 130)), across = !cards ? (n > 4 ? 2 : 1) : n <= 3 ? n : n <= 8 ? Math.min(4, n) : 5, big = cards && n <= 3, wide = cards ? [0, 300, 300, 300, 226, 178][across] : across > 1 ? 460 : 640, high = big ? 430 : cards ? (across > 4 ? 232 : 300) : 92, gap = 14, deep = Math.ceil(n / across), total = heads.length * 84 + rows.length * 40 + deep * (high + gap) + help.length * 38 + 84;
      const k = Math.min(1, 1020 / total), side = w * (1 - k) / 2; x.save(); x.translate(side, Math.max(0, (1024 - total * k) / 2)); x.scale(k, k); let t = 34; this.spots = [];      // too much for one board? Then everything gets a bit smaller
      box(x, 8, 4, w - 16, total - 8, 50, 'rgba(27,18,48,.95)', GOLD, 7); const y0 = Math.max(0, (1024 - total * k) / 2); for (const e of heads) { write(x, e, w / 2, t + 36, 62, GOLD, { font: 'Title', max: w - 90 }); t += 84; } for (const r of rows) { write(x, r, w / 2, t + 18, 30); t += 40; } t += 6;
      list.forEach((s, i) => {
        const row = Math.floor(i / across), here = row === deep - 1 ? n - row * across : across, l = (w - here * wide - (here - 1) * gap) / 2 + i % across * (wide + gap), y = t + row * (high + gap), lit = i === at && !s.off; Object.assign(s, { l: side + l * k, t: y0 + y * k, w: wide * k, h: high * k }); if (!s.off) this.spots.push(s);
        box(x, l, y, wide, high, 26, s.off ? '#3a3350' : lit ? GOLD : cards ? '#fff8ec' : s.main ? '#1f9d55' : s.leave ? '#5a4d86' : '#d8283f', lit ? '#fff' : s.on ? GOLD : null, 7); const c = lit || cards ? INK : s.off ? '#a79fc4' : '#fff', mid = l + wide / 2;
        if (cards) { const a = big ? 130 : across > 4 ? 76 : 96, f = big ? 36 : across > 4 ? 23 : 28, g = big ? 28 : across > 4 ? 18 : 22, step = f * 1.12, name = lines(x, s.name, f, wide - 20), top = y + (big ? 190 : a + 40); s.pic?.(x, mid - a / 2, y + (big ? 24 : 14), a); name.forEach((r, j) => write(x, r, mid, top + j * step, f, c, { max: wide - 16 })); lines(x, s.small, g, wide - (big ? 40 : 20)).slice(0, big ? 5 : 3).forEach((r, j) => write(x, r, mid, top + (big ? 10 : 4) + name.length * step + j * g * 1.2, g, c, { max: wide - 16 })); }
        else { const more = s.small ? lines(x, s.small, 21, wide - 30).slice(0, 2) : []; write(x, s.name, mid, y + (more.length > 1 ? 24 : more.length ? 32 : high / 2), 33, c, { max: wide - 30 }); more.forEach((r, j) => write(x, r, mid, y + (more.length > 1 ? 52 : 66) + j * 24, 21, c)); }
      });
      t += deep * (high + gap) + 6; help.forEach((s, i) => write(x, s, w / 2, t + 18 + i * 38, 27, DIM, { max: w - 80 })); x.restore();
    });
  }
  get eye() { return this.rig.localToWorld(this.head.clone()); }
  label(board, x, y, z) { const { eye } = this; board.mesh.position.set(x, y, z); board.mesh.rotation.set(0, Math.atan2(eye.x - x, eye.z - z), 0); }
  drawHint(n) { const { mesh } = this.hint; mesh.visible = !!n; if (!n) return; this.hint.draw(n.label + n.key, (x, w, h) => { box(x, 5, 5, w - 10, h - 10, 34, 'rgba(27,18,48,.92)', GOLD, 6); x.beginPath(); x.arc(62, h / 2, 32, 0, 7); x.fillStyle = '#1f9d55'; x.fill(); write(x, n.key || 'A', 62, h / 2 + 2, n.key ? 30 : 42); write(x, n.label, w / 2 + 38, h / 2 + 2, 42, '#fff', { max: w - 140 }); }); this.label(this.hint, n.x, 1.3, n.z); }
  // The numbers that float up when somebody is hit.
  drawTexts(texts, p) {
    const now = new Set(texts); for (const [t, s] of this.texts) if (!now.has(t)) { this.drop(s); this.texts.delete(t); }
    for (const t of texts) {
      const el = t.els?.[0] || t.el, words = el.textContent; let s = this.texts.get(t); if (!s) { const long = words.length > 7; s = new Board(long ? 640 : 256, 80, long ? 1.25 : 0.5, 1003); const color = { dmg: '#ffe27a', hurt: '#ff5060', heal: '#7dffb0', xp: '#9fe0ff', ice: '#c4f0ff' }[el.className.split(' ')[1]] || '#fff'; s.draw(words, (x, w) => { x.font = '700 54px Body, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = INK; x.strokeText(words, w / 2, 42, w - 16); x.fillStyle = color; x.fillText(words, w / 2, 42, w - 16); }); s.mesh.visible = true; this.words.add(s.mesh); this.texts.set(t, s); }
      const mine = p && Math.hypot(t.x - p.x, t.z - p.z) < 0.6, x = mine ? p.x + Math.sin(p.angle) * 1.3 : t.x, z = mine ? p.z + Math.cos(p.angle) * 1.3 : t.z; this.label(s, x, (mine ? 1.1 : Math.min(t.y, 1.7)) + t.t * 0.6, z); s.mesh.material.opacity = Math.min(1, Math.max(0, (0.9 - t.t) * 3));      // your own are in front of you, not inside your head
    }
  }
  drop(s) { s.mesh.removeFromParent(); s.dispose(); }
}
