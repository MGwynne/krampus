// ---------------------------------------------------------------------------
// gates.js: three ways in. A big silver dish on floor 1 (it smells of gravy), a very big die on floor 5, and a blackboard on floor 4. They open once
// Christmas is saved. The older ways in are in dark.js.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add } from '../../game/js/models.js';
import { melt } from './build.js';
import { areaBy } from './areas.js';
import { sfx } from './audio.js';

const near = (game, m) => Math.min(...game.players.map(p => Math.hypot(p.x - m.x, p.z - m.z)));
// What both have in common: a thing to press, and when it is open, to go through.
function gate(game, m, id, { range, label, closed, press, open, go }) {
  const A = areaBy(id), t = { x: m.x, z: m.z, room: m.room, open: false, secret: true, gate: id, range };
  t.label = () => (!m.room.cleared ? '' : t.open ? go : label());
  t.use = () => { if (t.open) { game.enterArea(id); return; } if (!game.isOpen(A)) { closed(); return; } if (press && !press()) return; t.open = true; game[A.found] = true; game.save(); sfx('solve'); game.fx.bump(0.2, m); open(); };
  return game.addThing(t);
}
// The dish: a silver lid on a table. When you lift it there are stairs under it, and a warm light.
export function addOven(game, m) {
  const g = new T.Group(), lid = new T.Group(), S = 0xd8dee8, z = -0.1, hole = new T.Group(); add(g, 'cyl', [0.78, 0.78, 0.1, 28], 0xffffff, [0, 0.3, z]); add(g, 'cyl', [0.84, 0.66, 0.24, 28], 0xe2273b, [0, 0.13, z]); add(g, 'cyl', [0.72, 0.72, 0.06, 28], 0xb9c2d0, [0, 0.37, z]); melt(g);
  add(lid, 'dome', [0.64, Math.PI / 2], S, [0, 0, 0]); add(lid, 'tor', [0.64, 0.045], 0xffffff, [0, 0.02, 0], { rot: [Math.PI / 2, 0, 0] }); add(lid, 'sph', [0.1], 0xffc93c, [0, 0.7, 0]); melt(lid); lid.position.set(0, 0.4, z); for (let i = 0; i < 4; i++) add(hole, 'cyl', [0.56 - i * 0.11, 0.56 - i * 0.11, 0.02, 24], [0x5a2e14, 0x8a4a1e, 0xe09a3c, 0xfff1b0][i], [0, 0.405 + i * 0.004, z], { glow: i > 1 ? 1 : 0.3 }); hole.visible = false;
  g.add(lid, hole); g.position.set(m.x, 0, m.z); game.scene.add(g); game.extras.push(g); let t = 0, up = 0;
  const gate1 = gate(game, m, 'dinner', { range: 1.6, label: () => 'Lift the lid', go: 'Down the stairs, into the gravy!', closed: () => { sfx('no'); game.hud.toastAll('"Not yet! It is still cooking," says the dish. (Save Christmas first.)', 5); }, open: () => { hole.visible = true; sfx('pop'); game.fx.explosion(m.x, m.z, 1.5, [0xffffff, 0xffe0a0, 0x9a5a30]); game.hud.banner('Dinner is ready!', 'There are stairs under the lid. They smell of gravy...', 4); } });
  gate1.tick = dt => { t += dt; up = Math.min(1, up + (gate1.open ? dt * 2 : 0)); const close = near(game, m) < 4; lid.position.set(up * 0.75, 0.4 + Math.sin(up * 3.14) * 0.7 + up * 0.1, z - up * 0.25); lid.rotation.z = -up * 1.3 + (!gate1.open && close ? Math.sin(t * 24) * 0.04 * Math.max(0, Math.sin(t * 2)) : 0); if (Math.random() < dt * (gate1.open ? 10 : 2.5)) game.fx.burst(m.x + (Math.random() - 0.5) * 0.7, 0.9, m.z, { n: 1, colors: [0xffffff, 0xfff1d8], speed: 0.3, up: 2, grav: -0.4, life: 1.3, size: 0.12 }); };
  return gate1;
}
// The die: twice as high as an elf's knee. The first roll is never enough. The second one is a 20.
export function addDie(game, m) {
  const g = new T.Group(), die = new T.Group(), hole = new T.Group(); add(die, 'gem', [0.56], 0xc8253f, [0, 0, 0]); add(die, 'gem', [0.575], 0xffc93c, [0, 0, 0], { scale: [1, 1, 0.2] }); melt(die);
  const face = document.createElement('canvas'), x = face.getContext('2d'), map = new T.CanvasTexture(face); face.width = face.height = 128; map.colorSpace = T.SRGBColorSpace; const write = n => { x.clearRect(0, 0, 128, 128); x.fillStyle = '#fff'; x.strokeStyle = '#3a0f1a'; x.lineWidth = 12; x.font = '900 84px Body, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText(n, 64, 68); x.fillText(n, 64, 68); map.needsUpdate = true; }; write('?');
  const sign = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false })); sign.scale.set(0.62, 0.62, 1); for (let i = 0; i < 4; i++) add(hole, 'cyl', [0.7 - i * 0.15, 0.7 - i * 0.15, 0.02, 24], [0x3a2a5a, 0x5a2f8a, 0x8a4fd1, 0xffc93c][i], [0, 0.02 + i * 0.006, 0.1], { glow: i > 1 ? 1 : 0.3 }); hole.visible = false;
  g.add(die, hole); sign.position.set(0, 0.62, 0.6); g.add(sign); g.position.set(m.x, 0, m.z - 0.1); game.scene.add(g); game.extras.push(g); let t = 0, spin = 0, rolls = 0, away = 0;
  const gate2 = gate(game, m, 'dungeon', { range: 1.6, label: () => (spin > 0 ? '' : rolls ? 'Roll again' : 'Roll the die'), go: 'Jump into the dungeon!', closed: () => { spin = 0.8; write(1); sfx('no'); game.hud.toastAll('A 1! Oh dear. "Come back when Christmas is saved," says the die.', 5); },
    press: () => { if (spin > 0) return false; spin = 0.8; rolls++; sfx('drum2'); game.after(0.2, () => sfx('drum3')); if (rolls > 1) { write(20); return true; } const n = 15 + Math.floor(Math.random() * 4); write(n); game.hud.toastAll(`🎲 ${n}! Nearly. You need a 20. Roll again!`, 4); return false; },
    open: () => { hole.visible = true; game.fx.explosion(m.x, m.z, 1.6, [0xffc93c, 0x8a4fd1, 0xffffff]); game.hud.banner('A natural twenty!', 'There is a hole under the die. Somebody down there says: "Your turn..."', 4); } });
  gate2.tick = dt => { t += dt; spin = Math.max(0, spin - dt); away = Math.min(1, away + (gate2.open ? dt * 1.5 : 0)); die.position.set(-away * 0.55, 0.56 + Math.sin(spin / 0.8 * 3.14) * 0.8 + away * 0.15, -away * 0.3); die.rotation.set(0.3 + spin * 16, t * 0.25 + spin * 12, spin * 6); sign.position.set(-away * 0.55, die.position.y + 0.06, 0.62 - away * 0.3); sign.visible = spin <= 0; if (Math.random() < dt * (gate2.open ? 9 : near(game, m) < 4 ? 3 : 1)) game.fx.burst(m.x + (Math.random() - 0.5), 0.3, m.z, { n: 1, colors: [0xffc93c, 0x8a4fd1, 0xffffff], speed: 0.6, up: 3, grav: 0.6, life: 1.2 }); };
  return gate2;
}
// The blackboard: a sum that is not finished. Each time you use it, x gets one bigger, until it is right.
export function addBoard(game, m) {
  const g = new T.Group(), W = 0xa8683a, c = document.createElement('canvas'), x = c.getContext('2d'), map = new T.CanvasTexture(c); c.width = 256; c.height = 176; map.colorSpace = T.SRGBColorSpace; const a = 2 + Math.floor(Math.random() * 3), right = 3 + Math.floor(Math.random() * 3); let n = 0, open = 0, t = 0;
  const draw = () => { x.fillStyle = '#24503f'; x.fillRect(0, 0, 256, 176); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = '700 50px Body, sans-serif'; x.fillText(`x + ${a} = ${right + a}`, 128, 58); x.font = '700 40px Body, sans-serif'; x.fillStyle = gate3?.open ? '#8dffb8' : '#ffe27a'; x.fillText(n ? `x = ${n}${gate3?.open ? ' !' : ''}` : 'x = ?', 128, 124); map.needsUpdate = true; };
  for (const s of [-1, 1]) add(g, 'cyl', [0.045, 0.055, 1.6], W, [s * 0.62, 0.8, -0.1], { rot: [0.08, 0, -s * 0.05] }); add(g, 'box', [1.6, 1.1, 0.1, 0.03], W, [0, 1.05, 0]); add(g, 'raw', [0.7, 0.05, 0.14], W, [0, 0.52, 0.08]); add(g, 'raw', [0.14, 0.04, 0.04], 0xffffff, [-0.1, 0.56, 0.1]); melt(g); const face = new T.Mesh(new T.PlaneGeometry(1.44, 0.95), new T.MeshBasicMaterial({ map })), hole = new T.Group(); face.position.set(0, 1.05, 0.06); g.add(face);
  for (let i = 0; i < 4; i++) add(hole, 'raw', [1.2 - i * 0.24, 0.9 - i * 0.18, 0.02], [0x1a1040, 0x5a2f9a, 0x9a5fe0, 0xffe27a][i], [0, 1.05, 0.07 + i * 0.006], { glow: i > 1 ? 1 : 0.3 }); hole.visible = false; g.add(hole); g.position.set(m.x, 0, m.z - 0.1); game.scene.add(g); game.extras.push(g);
  const gate3 = gate(game, m, 'maths', { range: 1.7, label: () => 'x is 1 bigger', go: 'Climb into the blackboard!', closed: () => { sfx('no'); game.hud.toastAll('"First things first," says the blackboard. (Save Christmas first.)', 5); },
    press: () => { n = n >= 9 ? 1 : n + 1; sfx('tick'); draw(); if (n === right) return true; game.hud.toastAll(`✏️ If x is ${n}, then x + ${a} is ${n + a}. It should be ${right + a}.`, 3.5); return false; },
    open: () => { hole.visible = true; draw(); game.after(0.9, () => { face.visible = false; }); game.fx.explosion(m.x, m.z, 1.5, [0xffffff, 0xffe27a, 0x9a5fe0]); game.hud.banner(`x is ${right}!`, 'The blackboard is opening. Somebody in there is counting...', 4); } });
  draw(); document.fonts?.ready.then(draw); gate3.tick = dt => { t += dt; open = Math.min(1, open + (gate3.open ? dt : 0)); hole.scale.set(1, Math.max(0.01, open), 1); hole.position.y = 1.05 * (1 - Math.max(0.01, open)); if (Math.random() < dt * (gate3.open ? 8 : near(game, m) < 4 ? 3 : 1)) game.fx.burst(m.x + (Math.random() - 0.5) * 1.2, 0.9, m.z + 0.1, { n: 1, colors: [0xffffff, 0xffe27a, 0xb0a0ff], speed: 0.3, up: 1.6, grav: -0.2, life: 1.2 }); };
  return gate3;
}
