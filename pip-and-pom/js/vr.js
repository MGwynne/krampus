// ---------------------------------------------------------------------------
// vr.js: Pip & Pom in a VR headset (WebXR), for one player. Nobody without a headset ever downloads this file.
// The platform, the hands and the boards are in game/js/headset.js. The rules do not change: your head and the two
// controllers become the same actions as the keyboard. There are four ways to look:
//   title   you stand next to the elf, with the menu in front of you
//   first   you are the elf
//   film    you stand where the camera of the film is, and can look around. The sleigh and the catapult are films too
//   above   the games that are only played from above: the room is a dolls' house on a table
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { Headset, bar, box, slot, write, DIM, GOLD, INK } from '../../game/js/headset.js';
import { padWays } from '../../game/js/input.js';
import { ITEMS, SPELLS, xpFor } from './config.js';
import { tickMusic } from './audio.js';
import { busy } from './later.js';
import { put } from './store.js';

const $ = id => document.getElementById(id);
const NAMES = { attack: 'the right trigger', item: 'B', use: 'A', wardrobe: 'the left stick (push it in)', friend: 'the left squeeze button', jingle: 'X', spell: 'the left trigger', swap: 'the right squeeze button', up: '▲', down: '▼', left: '◀', right: '▶' };      // what the messages call the keys
const HELP = ['Left stick: walk   ·   Right stick: turn   ·   Y: pause or skip', 'Right trigger, or swing your arm: sword   ·   A: use, open', 'B: special item   ·   X: Jingle Boom   ·   Left trigger: magic', 'Squeeze left: snowman   ·   right: next spell   ·   Push left stick: wardrobe'];
// These need the page: forms, charts, a keyboard, or somebody next to you.
const PAGE = '#btn-vr,#btn-vr-back,#btn-1,#btn-2,#btn-workshop,#btn-progress,#btn-control,#btn-advent,.btn-album,.btn-words,.btn-controls,.btn-team';
// How each mini game is played in here. It is on the board before the game starts, and when you pause.
const POINT = 'Point with your right hand.', HOW = {
  sleigh: ['The sleigh flies to where you point with your right hand.', 'Trigger: throw a present. It finds the nearest baddie by itself.'], eve: ['The sleigh flies to where you point with your right hand.', 'Trigger: drop a present, when the golden ring is near.'],
  catapult: ['Point at the gate with your right hand. The catapult aims there.', 'Trigger: FIRE!'], castle: ['Point at a gold ring and pull the trigger to put a baddie there.', 'Left stick: walk. Trigger somewhere else: hit. B, A and X: big moves.'],
  baddie: [`${POINT} Trigger: hit that way.`, 'Left stick: walk, or squeeze right to walk to where you point.', 'B, A and X are your big moves.'], brothers: [`${POINT} Trigger: bonk that way.`, 'Left stick: walk, or squeeze right to walk to where you point.', 'B: your special pillow   ·   A: dodge   ·   X: the big one'],
  war: ['Point at a gold ring or a building and pull the trigger to use it.', 'Left stick: walk. The land is big: go and look for the other castle!', 'Left squeeze: home, follow me, find him, attack! B: presents.'],
  rocket: ['Point at the buttons to build, and pull the trigger.', 'In the air: point to where the rocket should lean. Trigger: drop an empty stage.'],
  casino: ['Walk to a table and press A to sit down.', 'Then point at the buttons, and pull the trigger.'],
  duel: ['Trigger, or swing your arm: throw a snowball.', 'B: a GIANT snowball   ·   A: slide out of the way'], hack: ['Walk to a computer and press A.', 'Then point at the buttons on the screen, and pull the trigger.'], mask: ['Trigger, or swing your arm: sword.', 'Is the cat wearing the mask? Walk up to it and press A to stroke it.'], tower: ['Trigger, or swing your arm: sword.', 'When a floor is empty: open the chest, walk to the arch, and press A.'], sack: ['Trigger, or swing your arm: sword.', 'Look for the present that is singing.'], house: ['Left stick: walk   ·   Right stick: turn   ·   A: look at things'],
};
const SETTLE = ['victory', 'fallen', 'ready', 'sure'], TABLE = 0.85;              // how far the table is below your eyes (metres)
const read = e => [...e.childNodes].map(n => n.textContent.trim()).filter(Boolean).join(' ');

export class VR extends Headset {
  constructor(game) { super(game, [$('btn-vr'), $('btn-vr-back')]); this.pretend = { setViewport() {}, setScissor() {}, render: (scene, camera) => this.sit(scene, camera) }; }
  get view() { const { game: g } = this; if (g.state !== 'loading') this.seen = g.ending ? 'film' : g.state === 'title' ? 'title' : g.extra?.above ? 'above' : 'first'; return this.seen || 'title'; }
  get me() { return this.game.players[0]; }
  get player() { return this.view === 'first' ? this.me : null; }
  get free() { return this.view === 'first' && this.game.state === 'playing' && !this.me.down && !this.game.hud.menus[0]; }
  get title() { return { x: 9.3, z: 20.5 }; }
  get hacking() { return this.game.state === 'hack' && !this.game.open; }
  get menuOpen() { return !busy() && !!(this.game.open || this.game.hud.menus[0] || this.hacking); }
  get pressFrom() { return Math.max((this.since || 0) + 400, SETTLE.includes(this.game.open) ? this.game.settled : 0); }
  get canSwing() { const { game: g } = this; return this.view === 'film' ? !!g.extra?.ride : g.state === 'playing' && this.me.swingWait <= 0; }
  swing() { this.game.input.press(0, 'attack'); this.game.input.of(0).release('attack'); }
  move(p, x, z) { this.game.world.move(p, x, z); }
  step(dt) { if (this.view === 'film' && this.game.extra?.ride) dt *= 0.78; const n = dt > 1 / 40 ? 2 : 1; for (let i = 0; i < n; i++) this.game.step(dt / n); }
  away() { this.game.away(); }
  less(level) { const f = this.game.fine; if (f) { f.level = level; this.sun.castShadow = level < 2; } else this.sun.castShadow = level < 1; }

  build() {
    super.build(this.game.hud.halves[0].map); const s = new T.Shape(); s.moveTo(0, 0.2); s.lineTo(0.15, -0.08); s.lineTo(0, -0.02); s.lineTo(-0.15, -0.08);
    this.arrow = new T.Mesh(new T.ShapeGeometry(s).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffc93c, side: T.DoubleSide, fog: false })); this.arrow.visible = false; this.words.add(this.arrow); this.aim = null; this.white = 0; this.spot = null;
    this.dot = new T.Mesh(new T.RingGeometry(0.34, 0.5, 28).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.85, depthTest: false, fog: false })); this.dot.renderOrder = 890; this.dot.visible = false; this.words.add(this.dot);      // where you point, in the mini games
    // on the floor, to the next thing to do
  }
  enter() {
    const { game: g } = this, h = g.input.of(0); this.entered = true; g.input.letGo(); if (g.count === 2) { g.saveNow(); g.setCount(1, g.mine && g.state !== 'title' ? () => g.again() : undefined); g.lent = true; put('pip-and-pom-players', '2'); }
    h.go = turn => (this.player || this.view === 'above' ? this.walk?.map(n => n * turn) || null : null); g.input.name = (i, a) => NAMES[a] || '–'; const fade = g.whiteOut; g.whiteOut = () => { this.white = 1; fade.call(g); };
  }
  exit() {
    if (!this.entered) return; this.entered = false; const { game: g } = this, { hand } = g.eyes[0]; g.input.of(0).go = null; delete g.input.name; delete g.whiteOut; g.input.letGo(); g.scene.add(hand); hand.visible = false; for (const m of [this.arrow, this.dot]) { m?.geometry.dispose(); m?.material.dispose(); } g.showKeys(); if (g.lent && g.state === 'title') g.title();
  }

  // ------------------------------------------------------------- controllers ---
  act({ menu, edge, press, L, R }) {
    const spots = !menu && this.where(), hack = this.hacking;
    const { game: g, view } = this, { input } = g, hand = input.of(0), to = (k, v, a) => { const d = press(k, v); if (d > 0 && !menu) { if (spots) this.turnTo(a); if (!(spots && this.build1(a))) input.press(0, a); } if (d < 0) hand.release(a); };
    to('attack', R(0), 'attack'); to('swap', R(1), 'swap'); to('use', R(4), 'use'); to('item', R(5), 'item'); to('spell', L(0), 'spell'); to('friend', L(1), 'friend'); to('wardrobe', L(3), 'wardrobe'); to('jingle', L(4), 'jingle'); if (edge('pause', L(5))) input.onKey('Escape');
    if (spots && R(1) && Math.hypot(...this.stick) < 0.2) { const p = this.me, x = spots.x - p.x, z = spots.z - p.z, d = Math.hypot(x, z); if (d > 0.35) this.walk = [x / d, z / d]; }
    // On a ride and in front of a computer, the stick is the four arrows.
    const [x, y] = this.stick, on = (hack || (!menu && view === 'film')) && Math.hypot(x, y) > 0.45 ? padWays(x, y, view === 'film') : []; for (const a of ['up', 'down', 'left', 'right']) { const d = press('go-' + a, on.includes(a)); if (d > 0) input.press(0, a); if (d < 0) hand.release(a); }
  }

  // ------------------------------------------------------------ pointing ---
  // The right hand, as a line in the world: where it starts, and which way it goes.
  get line() { const h = this.hand('right'); if (!h?.aim.visible) return null; h.aim.updateWorldMatrix(true, false); const at = new T.Vector3().setFromMatrixPosition(h.aim.matrixWorld), to = new T.Vector3(0, 0, -1).transformDirection(h.aim.matrixWorld); return { at, to, beam: h.beam }; }
  // In the games from above you point at the floor of the dolls' house, and the stick walks any way you like. On a ride you point at where you want to go.
  where() {
    const { game: g, view } = this, L = this.line; this.spot = null; if (view === 'above') { const [x, y] = this.stick, k = Math.hypot(x, y); this.walk = k > 0.18 ? [x / Math.max(1, k), y / Math.max(1, k)] : null; }
    if (!L || g.state !== (view === 'film' ? 'ending' : 'playing')) return null; if (view === 'film') { const { ending: e } = g; if (!g.extra?.ride || !e?.point) return null; e.still = true; e.point(L.to.z < -0.35 && Math.hypot(...this.stick) < 0.3 ? L : null); L.beam.visible = true; L.beam.scale.z = 12 / this.rig.scale.x; return null; }
    if (view !== 'above' || L.to.y > -0.08) return null; const d = -L.at.y / L.to.y, s = { x: L.at.x + L.to.x * d, z: L.at.z + L.to.z * d }, pad = g.extra.pads?.reduce((a, q) => { const k = Math.hypot(q.x - s.x, q.z - s.z); return k < (a?.k ?? 1.5) ? { k, q } : a; }, null)?.q || null;
    L.beam.visible = true; L.beam.scale.z = d / this.rig.scale.x; return this.spot = { ...s, pad };
  }
  turnTo(a) { const p = this.me, s = this.spot; if (s && ['attack', 'item', 'jingle'].includes(a) && Math.hypot(s.x - p.x, s.z - p.z) > 0.3) p.angle = Math.atan2(s.x - p.x, s.z - p.z); }
  // Krampus's Castle: pull the trigger on a ring, however far away you are.
  build1(a) { const { spot: s, me: p } = this; if (a !== 'attack' || !s?.pad) return false; s.pad.use(p); return true; }

  // ------------------------------------------------------ where you stand ---
  // In a film and at the table the platform does not follow your head, so you can lean and look about.
  face() {
    const v = this.view; if (v === 'first' || v === 'title') { super.face(); return; } const who = v === 'film' ? this.game.ending : this.game.extra; if (this.who === who) return;
    this.who = who; this.base = this.head.clone(); this.looked = this.local; this.yaw = Math.PI - this.local; this.last = null; this.aim = null;
  }
  // Puts your head (where it was at the start) at this place in the world.
  put(x, y, z, size) { const { base: b, rig, yaw } = this, c = Math.cos(yaw), n = Math.sin(yaw); rig.scale.setScalar(size); rig.position.set(x - size * (b.x * c + b.z * n), y - size * b.y, z - size * (b.z * c - b.x * n)); rig.rotation.y = yaw; rig.updateMatrixWorld(true); }
  stand() {
    const v = this.view; if (v === 'first' || v === 'title') { super.stand(); return; } if (v === 'film') return;          // the film says where, in sit()
    const { game: g, me: p } = this, w = g.extra.wide, size = w ? Math.max(8, w.w / 2.1) : g.extra.table || 8, a = this.aim ??= { x: w ? w.x : p.x, z: w ? w.z : p.z }; a.x += ((w ? w.x : p.x) - a.x) * 0.06; a.z += ((w ? w.z : p.z) - a.z) * 0.06; this.put(a.x, size * TABLE, a.z + size * 1.05, size);
  }
  // A film wants to draw: then you are its camera. Only the direction is used, so the floor stays flat.
  sit(scene, c) { const f = new T.Vector3(0, 0, -1).applyQuaternion(c.quaternion); this.yaw = Math.atan2(f.x, f.z) - this.looked; this.put(c.position.x, c.position.y, c.position.z, this.scale); this.render(scene); }

  // ------------------------------------------------------------- drawing ---
  paint(dt) {
    if (this.game.open === 'workshop') { this.leave(); return; }          // the Workshop is a page: back to the headset's browser
    const { game: g, view } = this, p = this.me, { hud } = g, play = view === 'first' || view === 'above', E = g.eyes[0]; g.applyView(); tickMusic(); if (play) hud.update(dt); const m = this.menuNow(), menu = !!m;
    const first = view === 'first'; this.grip(E, first && !p.down); this.chart.mesh.visible = first && !menu; if (first && this.n++ % 3 === 0) { g.drawChart(0); this.chart.map.needsUpdate = true; }
    this.stats.mesh.visible = play && !menu; if (this.stats.mesh.visible) this.drawStats(p); this.news1(view, p); this.drawMenu(m); this.drawHint(play && g.state === 'playing' && !menu ? this.hintNow(p) : null); this.drawTexts(play ? g.fx.texts : [], first ? p : null); this.drawArrow(first && g.state === 'playing' && !menu && !p.down ? g.goalOf[0] : null, p);
    if (view === 'above') for (const o of [this.hint, ...this.texts.values()]) { o.mesh.scale.setScalar(2.2); o.mesh.lookAt(this.eye); } else this.hint.mesh.scale.setScalar(1); const s = view === 'above' && !menu && this.spot; this.dot.visible = !!s; if (s) { const o = s.pad || s; this.dot.position.set(o.x, 0.07, o.z); this.dot.scale.setScalar(s.pad ? 1.7 + Math.sin(this.time * 6) * 0.1 : 0.8); }
    this.ouch(play ? p.s.health : null, this.health !== undefined, dt); this.white = Math.max(0, this.white - dt * 1.4); if (this.white > 0) this.tint(0xffffff, this.white); else this.tint(p.down && first ? 0x1b1230 : 0xb00018, Math.max(p.down && first ? 0.4 : 0, this.hurt * 0.3));
    if (view === 'film') { const f = g.ending; if (f.shake) f.shake = 0; f.draw(this.pretend, 1600, 900); return; }      // nobody wants a headset that shakes
    if (first) { g.through(0, dt, eyes => { const { back } = eyes, { position: at } = this.rig; this.grip(eyes, !p.down); at.x += back.x; at.z += back.z; this.render(g.scene); at.x -= back.x; at.z -= back.z; }); return; }
    const X = Math.round(view === 'title' ? 8 : p.x), Z = Math.round(view === 'title' ? 18 : p.z); this.sun.position.set(X - 7, 20, Z + 6); this.sun.target.position.set(X, 0, Z); this.sun.target.updateMatrixWorld();
    const flakes = view === 'above' && g.world.snow?.material, was = flakes?.size; if (flakes) flakes.size /= this.rig.scale.x; this.render(g.scene); if (flakes) flakes.size = was;
  }
  drawArrow(goal, p) { const a = this.arrow, far = goal ? Math.hypot(goal.x - p.x, goal.z - p.z) : 0; a.visible = far > 1.6; if (!a.visible) return; const to = Math.atan2(goal.x - p.x, goal.z - p.z); a.position.set(p.x + Math.sin(to) * 1.15, 0.14 + Math.sin(this.time * 4) * 0.03, p.z + Math.cos(to) * 1.15); a.rotation.y = to; }
  hintNow(p) { const { game: g } = this; if (p.down) return null; const pad = this.view === 'above' && this.spot?.pad; if (pad) { const label = pad.label(p); return label ? { label, x: pad.x, z: pad.z, key: 'RT' } : null; } if (p.near) { const label = p.near.label(p); return label ? { label: g.words(label)[0], x: p.near.x, z: p.near.z } : null; } return p.petNear ? { label: `Stroke ${p.petNear.name}`, x: p.petNear.x, z: p.petNear.z } : null; }
  drawStats(p) {
    const s = p.s, from = s.level > 1 ? xpFor(s.level - 1) : 0, next = xpFor(s.level), item = p.role ? p.role.slot : ITEMS[s.item], sp = SPELLS[s.spell], goal = this.game.words(this.game.goalText())[0], part = (w, all) => (w > 0 ? Math.round(w / all * 24) / 24 : 0), secs = w => Math.max(0, Math.ceil(w));
    const slots = [[item?.icon || '–', 'B', p.itemWait, p.itemTotal, !!item], sp && [sp.icon, 'LT', 0, 1, p.mana >= sp.mana], (s.jingle || p.role?.big) && ['🔔', 'X', p.jingleWait, p.jingleTotal, true], s.friend && ['⛄', 'LG', p.friendWait, p.friendTotal, true]].filter(Boolean);
    this.stats.draw([Math.ceil(s.health), p.maxHealth, s.level, s.xp, Math.floor(p.mana), goal, ...slots.flatMap(([a, , w, all, ok]) => [a, part(w, all), secs(w), ok])].join('|'), (x, w, h) => {
      box(x, 6, 6, w - 12, h - 12, 40, 'rgba(27,18,48,.82)', 'rgba(255,255,255,.35)'); x.beginPath(); x.arc(92, 96, 60, 0, 7); x.fillStyle = '#1f9d55'; x.fill(); x.lineWidth = 7; x.strokeStyle = GOLD; x.stroke(); write(x, 'LEVEL', 92, 66, 20); write(x, String(s.level), 92, 106, 58);
      bar(x, 172, 28, 330, 58, s.health / p.maxHealth, s.health < p.maxHealth * 0.3 ? '#ff3048' : '#e0405a', `❤ ${Math.ceil(s.health)} / ${p.maxHealth}`, 34); bar(x, 172, 94, 330, 36, (s.xp - from) / (next - from), '#3d7be0', `⭐ ${s.xp} / ${next}`, 24); if (sp) bar(x, 172, 138, 330, 36, p.mana / p.maxMana, '#8a4fd1', `${sp.icon} ${Math.floor(p.mana)} / ${p.maxMana}`, 24);
      slots.forEach(([icon, key, wait, all, ok], i) => slot(x, 528 + i * 122, 34, 104, { ok: ok && !(wait > 0), k: part(wait, all), secs: secs(wait), key }, (a, b) => write(x, icon, a, b + 4, 58))); write(x, goal, w / 2, 212, 30, DIM, { max: w - 70 });
    });
  }
  news1(view, p) {
    const { game: g } = this, { hud } = g, b = g.boss, film = view === 'film', { mesh } = this.news; mesh.position.y = film ? -0.5 : 0.3; mesh.rotation.x = film ? -0.3 : 0.2; mesh.scale.setScalar(film ? 1.35 : 1); if (busy()) { this.drawNews({ toast: '🎁 Unwrapping...' }); return; }
    if (film) { const ride = g.extra?.ride && $('ride').children.length ? [...$('ride').querySelectorAll('b, em, p')].map(e => e.textContent.trim()) : null; this.drawNews(ride && g.ending?.open ? { toast: ride.at(-1), foot: '' } : ride ? { toast: ride.at(-1) || ride[0], foot: ride.at(-1) ? ride.slice(0, -1).join('   ') : ride[1] || '' } : { toast: $('film-text').textContent.trim(), foot: 'Y: pause, or skip' }); return; }
    const play = view !== 'title', q = hud.halves[0], sorry = !$('sorry').classList.contains('hidden'); const E = play && !b && g.extra?.blue ? g.extra : null, part = e => `${e.name} ${Math.ceil(E.share(e) * 100)}%`;      // E: Robot Wars
    this.drawNews({ boss: E ? (E.red ? { name: `${part(E.red)}  –  ${part(E.blue)}`, hp: E.share(E.red) / Math.max(0.01, E.share(E.red) + E.share(E.blue)), parts: 1 } : { name: E.blue.name, hp: E.share(E.blue), parts: 1 }) : play && b && !['sleep', 'dying'].includes(b.state) ? { name: b.name, hp: Math.max(0, b.hp) / b.maxHp, parts: b.cfg.phases || 1 } : null, big: play && hud.bannerBox.classList.contains('on') ? [...hud.bannerBox.children].map(read) : null, toast: sorry ? read($('sorry')) : !play ? '' : p.down ? (p.napping ? 'Getting up...' : 'Oof!') : q.toast.classList.contains('on') ? read(q.toast) : '' });
  }
  // Whatever the page asks: a screen (the title, pause, are you sure?), or the cards of a level up, the wardrobe and so on.
  menuNow() {
    if (this.hacking && !busy()) { const copy = $('hack').firstChild; if (this.asked !== 'hack') { this.asked = 'hack'; this.since = performance.now(); } return copy ? { id: 'hack', at: this.since, copy } : null; }
    const { game: g } = this, { hud } = g, cards = !g.open && hud.menus[0], key = busy() ? null : g.open || cards; if (this.asked !== key) { this.asked = key; this.since = performance.now(); } if (!key) return null; const at = this.since;
    if (cards) {
      const q = hud.halves[0].panel, list = [...q.querySelectorAll('.card')].map((e, k) => { const [icon, name, small] = [...e.children].map(c => c.textContent); return { e, name, small, on: cards.slow && cards.at === k, go: () => e.click(), pic: (x, l, t, size) => write(x, icon, l + size / 2, t + size * 0.55, size * 0.78, INK) }; });
      if (cards.onClose) list.push({ leave: true, name: 'Close', small: '', go: () => hud.press(0, 'wardrobe'), pic: (x, l, t, size) => write(x, '✖', l + size / 2, t + size * 0.55, size * 0.7, INK) });
      return { id: 'cards', at, cards: true, list, heads: [...q.querySelectorAll('h2')].map(read), texts: [...q.querySelectorAll('p:not(.how),.why')].map(read).filter(Boolean), help: cards.slow ? ['Pull the trigger once to hear it, and again to choose it.'] : [] };
    }
    const all = [...$(g.open).querySelectorAll('h1,h2,p:not(.tip),button')].filter(e => e.offsetParent && !e.closest('.keylist,.rebind') && !e.matches(PAGE) && e.textContent.trim()), list = all.filter(e => e.tagName === 'BUTTON').map(e => { const small = e.querySelector('small')?.textContent.trim() || '', name = [...e.childNodes].filter(n => n.nodeName !== 'SMALL').map(n => n.textContent.trim()).filter(Boolean).join(' '); return { e, small, name: e.title ? `${name}. ${e.title}` : name, off: e.disabled || e.classList.contains('locked'), on: e.classList.contains('chosen') || e.classList.contains('on'), main: e.classList.contains('go'), go: () => e.click() }; });
    const help = g.open === 'ready' || (g.open === 'pause' && g.extra) ? [...(HOW[g.extra?.id] || []), 'Y: pause'] : ['title', 'pause'].includes(g.open) ? [...HELP, ...(g.open === 'title' ? ['The Workshop and My progress are on the normal page.', 'Your own level: start it there, pause, and press 🥽.'] : [])] : []; if (['title', 'pause', 'fallen', 'victory'].includes(g.open)) list.push({ leave: true, name: '🥽 Leave VR', small: '', go: () => this.leave() });
    return { id: g.open, at, list, help, heads: all.filter(e => /^H/.test(e.tagName)).map(e => e.textContent.replace(/\s+/g, ' ').trim()), texts: all.filter(e => e.tagName === 'P' && !e.querySelector('button')).map(read) };
  }
}
