// ---------------------------------------------------------------------------
// advent.js: the Advent calendar. One door a day in December, with something tiny behind each: a toy, a joke, a visitor.
// Every door you open hangs a bauble on the tree, here and in your house. Missed a day? The door waits for you.
// The first one is in 2027 (see calendar() in extras.js). The order is different every year. Door 24 is always the star.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add } from '../../game/js/models.js';
import { calendar, isOpen, keepProgress, progress } from './extras.js';
import { HEROES } from './config.js';
import { heroModel, person, thing } from './models.js';
import { petDesign } from './makers.js';
import { CATS, wag } from './pet.js';
import { Effects, melt } from './build.js';
import { sfx, music } from './audio.js';

const $ = id => document.getElementById(id), BAUBLES = [0xe2273b, 0xffc93c, 0x3d9be8, 0xff8fc0, 0x9a6cff, 0xff8a1f];
// [the little picture on the open door, what comes out, a sound, what it says]
const SURPRISES = [
  ['⛄', 'person:snowman', 'friend', 'What do snowmen eat for breakfast? Snowflakes!'], ['🧦', 'thing:box2', 'item', 'It is socks. It is always socks. These ones have ducks on.'], ['🐱', 'cat:0', 'meow', 'Meow! (I was asleep in here. Shut the door, please.)'], ['🔔', 'thing:bell', 'bells', 'A bell! Run round the room once and say "jingle".'],
  ['🦌', 'person:reindeer', 'bells', 'What do you call a reindeer with no eyes? No idea!'], ['👹', 'person:krampus', 'growl', 'GRRR! ...Sorry. Wrong door. Happy Advent.'], ['🎩', 'thing:hat', 'outfit', 'A hat with nobody in it. Or IS there?'], ['🍬', 'thing:mint', 'good', 'A mint! It is made of numbers, so you cannot eat it. Sorry.'],
  ['🎁', 'thing:pushy', 'chest', 'A present, with a smaller present in it, with a smaller present in it...'], ['🎅', 'person:santaThrow', 'intro', 'This Santa is only here to say hello. HELLO!'], ['❄️', 'person:snowIce', 'ice', 'What falls in winter, but never gets hurt? Snow!'], ['🎄', 'person:treeSpin', 'spin', 'This tree has been dancing all night. Can you dance like a tree?'],
  ['💻', 'thing:computer', 'bzzt', 'Beep. Santa\'s computer says you are on the list. The good one.'], ['🧝', 'person:elfBow', 'friend', 'What do elves learn at school? The elf-abet!'], ['🌟', 'thing:dullstar', 'magic', 'This star is a bit tired. Give it a wave.'], ['🛏️', 'thing:pillow', 'pop', 'A pillow! Who will you throw it at? (Softly.)'],
  ['🪃', 'thing:boomerang', 'throw', 'You can give a boomerang to somebody again, and again, and again.'], ['💌', 'thing:envelope', 'item', 'A letter! It says: "You are brilliant. Love, the North Pole."'], ['🪨', 'thing:coal', 'thump', 'Coal?! Oh. It is for the snowman. He needs a new button.'], ['🎭', 'thing:mask', 'whisper', 'Boo! It is only a mask. Pull your scariest face back at it.'],
  ['🎁', 'person:giftHop', 'pop', 'This present does not want to be opened. It wants to HOP.'], ['🧊', 'thing:icicle', 'ice', 'An icicle! Nature made a sword, and then it got too warm.'], ['⛄', 'person:snowShield', 'block', 'Knock knock! Who\'s there? Snow. Snow who? Snow use asking me!'], ['🐈', 'cat:1', 'purr', 'Prrrr. (This is my box now.)'],
  ['🎶', 'person:elfBauble', 'bells', 'Sing one line of a Christmas song. Any song. LOUDLY.'], ['🌙', 'thing:nightcap', 'heal', 'A nightcap. Only a few more sleeps!'], ['🎄', 'person:treeStar', 'magic', 'What is a Christmas tree\'s favourite sweet? Orna-mints!'], ['🎅', 'person:miniSanta', 'level', 'A very small Santa. He says he is "big on the inside".'],
];
const LAST = ['⭐', 'elves', 'solve', 'The star! Tomorrow is Christmas. Sleep tight, and MERRY CHRISTMAS!'];
// The same year gives the same order, on every device.
export function behind(year, day) { if (day === 24) return LAST; let n = year * 7919 + 17; const L = [...SURPRISES], dice = () => { n = (n * 48271) % 2147483647; return n / 2147483647; }; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L[day - 1]; }
export const COUNT = SURPRISES.length;
// A tree with a bauble for every door, and the star when door 24 is open.
export function adventTree(days) {
  const g = new T.Group(); add(g, 'cyl', [0.2, 0.25, 0.5], 0x6a4326, [0, 0.25, 0]); for (let i = 0; i < 4; i++) add(g, 'cone', [1.15 - i * 0.24, 1.05, 14], i % 2 ? 0x2fa35e : 0x268a4e, [0, 0.95 + i * 0.58, 0]);
  [...days].filter(d => d < 24).forEach(d => { const k = d - 1, up = k / 23, y = 0.62 + up * 1.95, a = k * 2.4 + 0.5, tier = Math.min(3, Math.floor((y - 0.42) / 0.58)), r = (1.15 - tier * 0.24) * (1 - (y - 0.42 - tier * 0.58) / 1.05) + 0.05; add(g, 'sph', [0.1, 10], BAUBLES[k % 6], [Math.sin(a) * r, y, Math.cos(a) * r], { glow: 0.25 }); });
  if ([...days].includes(24)) { const s = thing('bigstar'); s.scale.multiplyScalar(0.55); s.position.set(0, 3.2, 0); g.add(s); } return g;
}
// The doors of the newest calendar you have opened, for the tree in the house.
export const newest = () => { const all = progress.found.advent || {}, y = Object.keys(all).sort().at(-1); return y && Array.isArray(all[y]) ? all[y] : []; };

export class Advent {
  constructor(game, look = 0) {
    const c = look ? { year: calendar().year, day: look } : calendar(); Object.assign(this, { game, look, year: c.year, t: 0, open: new Set(look ? [] : progress.found.advent?.[c.year] || []), at: 0 });
    const s = this.scene = new T.Scene(); s.background = new T.Color(0x2c3f86); s.fog = new T.Fog(0x2c3f86, 14, 34); this.camera = new T.PerspectiveCamera(36, 1, 0.1, 80); this.fx = new Effects(s, [document.createElement('div')], () => []); s.add(new T.HemisphereLight(0xffffff, 0x8f86c8, 1.9)); const sun = new T.DirectionalLight(0xfff0d0, 2.2); sun.position.set(3, 7, 6); s.add(sun);
    const ground = new T.Mesh(new T.CircleGeometry(40, 40), new T.MeshLambertMaterial({ color: 0xe8efff })); ground.rotation.x = -Math.PI / 2; s.add(ground); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 160 }, () => [(Math.random() - 0.5) * 20, Math.random() * 9, (Math.random() - 0.5) * 12 - 2]).flat(), 3)); this.snow = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 0.07 })); s.add(this.snow);
    this.own = [ground.geometry, ground.material, g, this.snow.material]; this.grow(); $('advent-back').onclick = () => { sfx('menu'); game.title(); }; $('advent-ride').onclick = () => { sfx('menu'); game.startExtra('eve'); }; this.doors(); this.say(this.look ? 'Only looking! These doors are not kept.' : this.waiting() ? `${this.waiting() === 1 ? 'A door is' : `${this.waiting()} doors are`} waiting for you!` : 'All done for today. A new door opens tomorrow!');
  }
  get day() { if (this.look) return this.look; const c = calendar(); return c.year === this.year ? c.day : 24; }                                    // it may be midnight while you are looking
  waiting() { return Array.from({ length: this.day }, (_, i) => i + 1).filter(d => !this.open.has(d)).length; }
  grow() { if (this.tree) { this.scene.remove(this.tree); } this.tree = adventTree(this.open); this.tree.position.set(1.25, 0, -1.9); this.scene.add(this.tree); }
  say(t) { $('advent-say').textContent = t; }
  // The doors are never in order. Looking for the right number is half of the fun.
  doors() {
    const now = this.day; $('advent-doors').replaceChildren(...Array.from({ length: 24 }, (_, i) => (i * 7 + this.year * 5) % 24 + 1).map((d, i) => { const b = document.createElement('button'), on = this.open.has(d); b.className = `door c${i % 5}${on ? ' open' : d > now ? ' shut' : ' new'}${d === 24 ? ' last' : ''}`; b.dataset.day = d; b.setAttribute('aria-label', on ? `Door ${d}, open` : `Door ${d}`); b.append(Object.assign(document.createElement('i'), { textContent: on ? behind(this.year, d)[0] : '' }), Object.assign(document.createElement('b'), { textContent: d })); b.onclick = () => this.press(d); return b; })); $('advent-ride').hidden = !(this.open.has(24) && isOpen('eve'));
  }
  press(d) {
    const left = d - this.day; if (left > 0) { sfx('no'); this.say(left === 1 ? `Door ${d} opens tomorrow. One more sleep!` : `Door ${d}? Not yet! ${left} more sleeps.`); return; }
    if (!this.open.has(d)) { this.open.add(d); if (!this.look) { (progress.found.advent ??= {})[this.year] = [...this.open].sort((a, b) => a - b); keepProgress(this.game); } this.grow(); this.fx.burst(1.25, 1.8, -1.2, { n: 24, colors: BAUBLES, speed: 3, up: 3, grav: 3, life: 1.4, size: 0.1 }); const at = this.game.at; this.doors(); this.game.focus(Math.max(0, this.game.buttons().findIndex(b => Number(b.dataset.day) === d) || at)); }
    this.show(d);
  }
  show(d) {
    const [, what, sound, text] = behind(this.year, d), [kind, name] = what.split(':'), { game: g } = this; if (this.guest) this.scene.remove(this.guest); const o = this.guest = new T.Group(); this.cat = this.toy = null; this.shown = this.t;
    if (kind === 'thing') { const m = this.toy = thing(name), b = new T.Box3().setFromObject(m), size = b.getSize(new T.Vector3()), k = 1.3 / Math.max(size.x, size.y, size.z); m.scale.multiplyScalar(k); m.position.y = -b.min.y * k + 0.25; o.add(m); } else if (kind === 'cat') { const m = this.cat = petDesign(CATS[Number(name) % CATS.length]); m.root.scale.multiplyScalar(1.5); o.add(m.root); } else if (kind === 'elves') g.stats.forEach((s, i) => { const m = heroModel(i, HEROES[i].color, s.outfit); m.root.position.x = g.stats.length > 1 ? i * 1.1 - 0.55 : 0; m.p.armL.rotation.x = m.p.armR.rotation.x = -2.7; o.add(m.root); }); else { const m = person(name), b = new T.Box3().setFromObject(m.root), k = Math.min(1.4, 1.9 / b.getSize(new T.Vector3()).y); m.root.scale.multiplyScalar(k); o.add(m.root); }
    o.position.set(-0.75, 0, 0.5); this.scene.add(o); sfx(sound); this.say(text); this.fx.burst(-0.75, 1, 0.8, { n: 30, colors: [0xffc93c, 0xffffff, 0xff8fc0], speed: 3.4, up: 4, grav: 5, life: 1.1, size: 0.12 });
  }
  step(dt) {
    this.t += dt; const q = this.snow.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i) - dt * 0.6; q.setY(i, y < 0 ? y + 9 : y); } q.needsUpdate = true; this.tree.rotation.y = Math.sin(this.t * 0.3) * 0.35;
    if (this.guest) { const k = Math.min(1, (this.t - this.shown) * 2.6), t = this.t - this.shown; this.guest.scale.setScalar(Math.max(0.01, k < 1 ? Math.sin(k * 2.1) * 1.158 : 1)); this.guest.position.y = Math.abs(Math.sin(t * 3.2)) * 0.14 * Math.max(0.25, 1 - t / 6); this.guest.rotation.y = this.toy ? t * 0.9 : Math.sin(t * 1.3) * 0.35; if (this.cat) wag(this.cat.p, this.t, 0); } this.fx.update(dt);
  }
  // The picture fills the whole screen, with its middle in the empty place beside the doors.
  draw(r, w, h) { const c = this.camera, b = $('advent-view').getBoundingClientRect(), vw = Math.max(40, b.width), vh = Math.max(40, b.height); c.aspect = vw / vh; const wide = c.aspect; c.position.set(0, 2, wide < 1 ? 7.6 / Math.max(0.5, wide) : 7.6); c.lookAt(0.1, 1.45, 0); c.setViewOffset(vw, vh, -b.left, -b.top, w, h); r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); r.render(this.scene, c); }
  skip() { this.game.title(); }
  dispose() { this.fx.clear(); this.own.forEach(o => o.dispose()); }
}
export function start(game, look) { game.title(); game.ending = new Advent(game, look); game.state = 'advent'; music('title'); game.screen('advent'); }
Advent.start = start;
