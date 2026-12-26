// ---------------------------------------------------------------------------
// ghost.js: ghost mode. The same floors, but it is night, and everybody you beat has come back to haunt you.
//   haunt(game, e)   turns any baddie or boss into a ghost
//
// A ghost fades in and out. While it is faded a sword goes right through it, but it has to be solid to hit you.
// Everything else does something of its own:
//   magic and special items   always hit, and make a ghost solid for a while
//   the Jingle Boom           frightens ghosts: they run away
//   the cocoa heart           is so warm that ghosts nearby cannot stand it
//   the candy shield          whoever bumps into it gets a fright
//   the tree sword, a pet and the Ghost Suit can touch a faded ghost
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { MOVES } from './bosses.js';
import { dist, angleTo, pick } from '../../game/js/actor.js';
import { jingleReach } from '../../game/js/stronger.js';
import { sfx } from './audio.js';

const PALE = [0xbfd8ff, 0xffffff, 0x8fb4ff], NIGHT = 0x10143a, BYE = ['Boo-hoo!', 'Awww!', 'Byeee!', 'Not fair!', 'Boo... oh.', 'I will haunt a shed.'];
// A soft round light, drawn once: the wisps round a ghost, and the mist on the floor.
let soft; const glow = () => { if (soft) return soft; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (soft = new T.CanvasTexture(c)); };
// Where the feet were: a tail of smoke that gets thinner towards the floor.
const TAIL = new T.ConeGeometry(0.4, 1, 18, 8, true).rotateX(Math.PI); TAIL.setAttribute('color', new T.BufferAttribute(new Float32Array(TAIL.attributes.position.count * 3).fill(0.8), 3)); const SMOKE = new T.MeshStandardMaterial({ vertexColors: true });
export function wisps(root, paint, size = 1) {
  const tail = new T.Mesh(TAIL, SMOKE); tail.scale.setScalar(size); tail.position.y = 0.42 * size; root.add(tail); paint.list.push([tail, SMOKE]);
  const L = [0, 1, 2, 3].map(i => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow(), color: i % 2 ? 0x9fc4ff : 0xe6f2ff, transparent: true, opacity: 0.7, depthWrite: false, blending: T.AdditiveBlending })); s.scale.setScalar((0.34 - i * 0.05) * size); root.add(s); return s; });
  // They follow each other round, so together they look like a curl of light.
  return t => { L.forEach((s, i) => { const a = t * 1.9 - i * 0.34, r = (0.62 + Math.sin(t * 0.9) * 0.12) * size; s.position.set(Math.sin(a) * r, (0.75 + Math.sin(a * 0.63) * 0.5) * size, Math.cos(a) * r); }); tail.rotation.y = t; };
}
const FADE = { every: 4.6, gone: 1.5, bossEvery: 8, bossGone: 2.4, lit: 4, health: 0.85 };
export const TIPS = [
  'Ghosts! When one is faded, your sword goes right through. Wait until it is solid!',
  'Magic and special items always hit a ghost, and make it solid.',
  'Ghosts hate bells! The Jingle Boom makes them run away.',
  'Your cat can see every ghost. The cocoa heart is much too warm for them!',
  'Master Santa is haunting his own fortress. Be brave!',
];

// The boss is gone... it is behind you!
function* boo(b) {
  const who = b.target; if (!who) return; b.act2 = 'magic'; b.invincible = true; b.gone = 1.1; sfx('whisper'); b.game.fx.burst(b.x, 1.2, b.z, { n: 40, colors: PALE, speed: 4 }); yield 1;
  const t = b.target || who, at = b.game.world.freeSpot(t.x - Math.sin(t.angle) * 1.9, t.z - Math.cos(t.angle) * 1.9, 0.9); b.x = at.x; b.z = at.z; b.stayHome(); b.gone = 0; b.invincible = false; b.angle = angleTo(b, t); b.game.fx.burst(b.x, 1.2, b.z, { n: 40, colors: PALE, speed: 4 }); b.game.fx.text(b.x, 3, b.z, 'BOO!', 'hurt'); sfx('growl'); yield* b.hit({ x: b.x, z: b.z, r: 2.2 }, 1.15, b.cfg.damage * 0.9);
}

function haunt(game, e) {
  const { paint, p } = e, was = { update: e.update, hurt: e.hurt, think: e.think, pose: e.pose, defeat: e.defeat }, every = e.isBoss ? FADE.bossEvery : FADE.every, off = e.isBoss ? FADE.bossGone : FADE.gone; let look = '', clock = Math.random() * every, said = 0;
  e.ghost = true; e.faded = false; e.lit = e.fright = e.gone = 0; e.hp = e.maxHp = Math.max(1, Math.round(e.maxHp * FADE.health));
  if (e.isBoss) { e.name = `The Ghost of ${e.name.replace(/^The /, '')}`; const L = e.cfg.moves || MOVES[e.type]; if (L) e.cfg.moves = L.map(m => [...m, boo]); }
  for (const l of [p.legL, p.legR]) if (l) l.visible = false;                          // ghosts float
  const curl = wisps(e.root, paint, Math.max(0.8, e.isBoss ? e.radius * 1.5 : e.radius * 2.3 / (e.size || 1)));
  e.update = dt => {
    was.update.call(e, dt); clock += dt; e.lit -= dt; e.fright -= dt; e.gone -= dt; said -= dt;
    const busy = e.lit > 0 || e.cold > 0 || e.nap > 0 || ['sleep', 'windup', 'leap', 'change', 'dying'].includes(e.state) || (e.isBoss && e.wind > 0); e.faded = !busy && clock % every < off; e.root.visible = !(e.gone > 0);
    const now = e.faded ? 'faded' : 'solid'; if (now !== look) { look = now; paint.veil(now); } if (e.state !== 'sleep' && Math.random() < dt * 2) game.fx.burst(e.x, 0.3, e.z, { n: 1, colors: PALE, speed: 0.4, up: 1.4, grav: 0, life: 0.8, size: 0.08 });
  };
  e.hurt = (damage, how, x, z, ...more) => {
    const touch = game.players.some(q => (q.outfit === 'ghost' || q.tree > 0) && q.x === x && q.z === z);
    if (how === 'sword' && e.faded && !touch && !(game.stopped > 0)) { if (said <= 0) { said = 0.5; game.fx.text(e.x, e.tall || 1.7, e.z, pick(['Whoosh!', 'Missed me!', 'Hee hee!']), 'ice'); sfx('swing'); } return undefined; }
    if (how !== 'sword') e.lit = FADE.lit; return was.hurt.call(e, damage, how, x, z, ...more);
  };
  e.think = (dt, who) => { if (e.fright > 0 && !e.isBoss && who && ['walk', 'rest'].includes(e.state)) { e.go(angleTo(who, e), e.cfg.speed * 1.5, dt); return; } was.think.call(e, dt, who); };
  e.pose = dt => { was.pose.call(e, dt); curl(clock); if (e.state !== 'dying') e.root.position.y += 0.2 + Math.sin(clock * 2.6) * 0.1; };
  e.defeat = () => { paint.veil('faded'); game.fx.text(e.x, (e.tall || 1.7) + 0.4, e.z, pick(BYE), 'ice'); was.defeat.call(e); };
  paint.veil('solid'); e.pose(0);
}
// Eek! Everybody near this elf runs away, and forgets to be see-through.
function scare(p, far = jingleReach(p.s.level)) { for (const e of p.game.enemies) if (e.ghost && !['sleep', 'dying'].includes(e.state) && dist(e, p) < far + e.radius) { e.lit = 6; if (e.isBoss || e.fright > 0) continue; e.fright = 2.6; e.cancel(); p.game.fx.text(e.x, 1.9, e.z, pick(['Eek!', 'Bells!', 'Help!']), 'ice'); } }
function warm(p) { const { game } = p; let n = 0; for (const e of [...game.enemies]) if (e.ghost && !['sleep', 'dying'].includes(e.state) && dist(e, p) < 3.4 + e.radius) { n++; e.hurt(p.s.sword * 3 * p.power, 'item', p.x, p.z, 7); game.fx.text(e.x, 2.1, e.z, 'Too warm!', 'hurt'); } game.fx.ring(p.x, p.z, 3.4, 0xffb060, 0.5); return n; }

// Moonlight, and somewhere in the room something little is floating about.
function night(game) {
  const { scene, sky, sun } = game; scene.background = new T.Color(NIGHT); scene.fog = new T.Fog(NIGHT, 26, 50); sky.color.set(0xa9bcff); sky.groundColor.set(0x3a3f86); sky.intensity = Math.min(sky.intensity, 1.35); sun.color.set(0xbccbff); sun.intensity = Math.min(sun.intensity, 1.35);
  const rooms = Object.values(game.world.rooms), floaters = rooms.flatMap((r, i) => [0, 1, 2].map(k => {
    const g = new T.Group(), body = new T.Mesh(new T.SphereGeometry(0.17, 12, 8), new T.MeshBasicMaterial({ color: 0xdfeaff, transparent: true, opacity: 0.6, depthWrite: false })), tail = new T.Mesh(new T.ConeGeometry(0.17, 0.34, 10), body.material); tail.position.y = -0.17; tail.rotation.x = Math.PI; g.add(body, tail);
    for (const s of [-1, 1]) { const eye = new T.Mesh(new T.SphereGeometry(0.03, 6, 5), new T.MeshBasicMaterial({ color: 0x1a1f4a })); eye.position.set(s * 0.06, 0.02, 0.15); g.add(eye); } scene.add(g); game.extras.push(g); return { g, r, a: i + k * 2.1, m: body.material };
  }));
  // Mist creeps over the floor.
  const mist = rooms.flatMap((r, i) => [0, 1, 2, 3].map(k => { const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: glow(), color: 0xa9c0ff, transparent: true, opacity: 0.2, depthWrite: false })); m.renderOrder = 1; scene.add(m); game.extras.push(m); return { m, r, a: i * 1.3 + k * 1.57, k }; }));
  const tick = dt => { for (const q of mist) { q.a += dt * 0.09; const { r, a, k, m } = q; m.position.set(r.x + Math.sin(a) * (r.x1 - r.x0) * 0.3, 0.1 + k * 0.02, r.z + Math.cos(a * 1.4) * (r.z1 - r.z0) * 0.3); m.scale.set(7 + k, 1, 3.6 + Math.sin(a * 3) * 0.6); m.material.opacity = 0.17 + 0.08 * Math.sin(a * 5 + k); } for (const w of floaters) { w.a += dt * 0.35; const { r, a } = w; w.g.position.set(r.x + Math.sin(a) * (r.x1 - r.x0) * 0.42, 1.7 + Math.sin(a * 5) * 0.25, r.z + Math.sin(a * 1.7 + 1) * (r.z1 - r.z0) * 0.4); w.g.rotation.y = Math.sin(a * 2) * 0.8; w.m.opacity = 0.35 + 0.3 * Math.sin(a * 3) ** 2; } };
  tick(0); game.addThing({ x: 1e4, z: 1e4, label: () => '', tick });
}
export const Ghost = { haunt, scare, warm, night, wisps, TIPS };
