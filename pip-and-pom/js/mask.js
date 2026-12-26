// ---------------------------------------------------------------------------
// mask.js: Krampus's broken mask has woken up. It lands on old bosses, one after another, and mixes up their moves.
// Then it lands on your cat! Nobody hits a cat: stroke it until it feels better. Last of all comes the Mask itself.
// ---------------------------------------------------------------------------
import { Extra, plainRoom, written } from './extras.js';
import { BOSSES, SOLO } from './config.js';
import { Boss, BOSS_MOVES as M } from './bosses.js';
import { thing } from './models.js';
import { angleTo, dist, turnTo } from '../../game/js/actor.js';
import { sfx, music } from './audio.js';

const WEARERS = [
  { type: 'megaElf', name: 'Masked Mega Elf', hp: 130, moves: [M.leap, M.presents, M.spin, M.smash], says: 'The mask landed on Mega Elf! He jumps like Krampus now!' },
  { type: 'snowman', name: 'Masked Snowman', hp: 160, moves: [M.charge, M.stars, M.snowballs, M.stomp], says: 'Now The Snowman has it! And he can do magic!' },
  { type: 'reindeer', name: 'Masked Reindeer', hp: 180, moves: [M.charge, M.magic, M.stomp, M.blink], says: 'It jumped onto The Reindeer!' },
  { cat: true },
  { type: 'mask', name: 'The Mask', hp: 330, moves: [M.blink, M.dizzy, M.smash, M.magic, M.blink, M.stars, M.charge], says: 'Nobody is left to wear it. Now it fights by itself!' },
];
const STROKES = 4;
export class Mask extends Extra {
  start() {
    const { game: g } = this, map = plainRoom(15, 11, { layout: 'open', amount: 2, boss: true }, 8); map[8][7] = '@'; const team = this.mine(); team.forEach(s => { s.pet = true; s.petAway = false; });
    this.floor({ name: 'The Mask', theme: 'fortress', bossLine: 'It is wearing the mask!', rooms: { boss: { at: [0, 0], boss: true, map: written(map) } } }, team, { song: 'boss' }); this.room = g.world.rooms.boss; this.room.awake = true; this.at = -1; this.where = { x: this.room.x, z: this.room.z0 + 2 }; g.getUps += 1; g.hud.banner('The Mask', "Krampus's mask has woken up"); g.after(3, () => this.jump());
    this.loose = thing('mask'); this.loose.position.set(this.where.x, 1.6, this.where.z); this.loose.scale.setScalar(1.6); g.scene.add(this.loose); g.extras.push(this.loose);
  }
  // The mask flies to the next one who has to wear it.
  jump() {
    const { game: g } = this; if (g.extra !== this) return; const o = WEARERS[++this.at]; if (!o) return; const R = this.room, cat = o.cat && g.pets[0], to = cat || { x: R.x, z: R.z - 1.5 }, from = { ...this.where }; sfx('scream'); this.loose.visible = true;
    g.fx.play(null, 1.1, k => { this.loose.position.set(from.x + (to.x - from.x) * k, 1.6 + Math.sin(k * 3.14) * 2.5, from.z + (to.z - from.z) * k); this.loose.rotation.y = k * 19; }, () => { if (g.extra !== this) return; this.loose.visible = false; sfx('boom'); g.fx.explosion(to.x, to.z, 1.6, [0xff7a2c, 0x8a1230, 0xffffff]); if (o.cat) this.catch(cat); else this.wear(o, to); });
  }
  wear(o, at) {
    const { game: g } = this, base = BOSSES[o.type] || { radius: 0.8, speed: 1.6, damage: 13 }, b = g.boss = this.add(new Boss(g, o.type, at.x, at.z, this.room, { ...base, phases: 1, name: o.name, hp: Math.round(o.hp * (g.solo ? SOLO.bossHealth : 1)), xp: 0, colors: [0x8a1230, 0xff7a2c], moves: [o.moves], snow: false })); const m = thing('mask'); if (b.p.head && o.type !== 'mask') { m.scale.setScalar(0.62); m.position.set(0, 0.06, o.type === 'reindeer' ? 0.34 : 0.3); b.p.head.add(m); b.worn = m; }
    b.start(); b.pause = 1.8; music('boss'); g.hud.toastAll(o.says, 4.5);
  }
  bossDown(b) {
    const { game: g } = this; this.where = { x: b.x, z: b.z }; if (this.at >= WEARERS.length - 1) return false; g.enemies = g.enemies.filter(e => e !== b); if (b.worn) b.worn.visible = false; this.loose.position.set(b.x, 2, b.z); this.loose.visible = true; g.items.clear(); g.dangers = []; g.players.forEach(p => { if (p.down) p.getUp(0.5); p.heal(35); }); g.after(2.3, () => this.jump()); return true;
  }
  // Your cat is wearing it, and is very big, and very cross.
  catch(q) {
    const { game: g } = this; g.boss = null; this.cat = q; this.strokes = 0; q.wasThink = q.think; const worn = this.worn = thing('mask'); worn.scale.setScalar(0.5); worn.position.set(0, 0.03, 0.19); q.p.head.add(worn); g.hud.toastAll(`Oh no! It landed on ${q.name}! Do NOT hit: walk up and stroke with ${g.input.name(0, 'use')}!`, 7); let wait = 2, leap = null; q.huge = 1e9; q.stomp = 1e9; q.sit = 0;
    q.think = dt => {
      const who = g.players.filter(p => !p.down).sort((a, b) => dist(a, q) - dist(b, q))[0]; if (!who) return; wait -= dt;
      if (leap) { leap.t += dt; const k = Math.min(1, leap.t / 1.15), j = Math.max(0, (k - 0.6) / 0.4); q.x = leap.from.x + (leap.to.x - leap.from.x) * j; q.z = leap.from.z + (leap.to.z - leap.from.z) * j; if (k === 1) { q.jump = 0; g.strike({ ...leap.to, r: 1.5 }, Math.round(9 * g.mode.damage), q); sfx('thump'); g.fx.ring(q.x, q.z, 1.5, 0xff8a1f); leap = null; wait = 3.2; } return; }
      if (wait <= 0) { const at = g.world.freeSpot(who.x, who.z, 0.4), s = { ...at, r: 1.5 }; g.fx.warn(s, 1.15); g.dangers.push({ s, end: g.clock + 1.15, by: q }); leap = { t: 0, from: { x: q.x, z: q.z }, to: at }; sfx('growl'); g.fx.text(q.x, 3, q.z, 'MRRROWW!', 'hurt'); } else if (wait < 1.2 && dist(q, who) > 2) q.go(angleTo(q, who), dt, 0.5); else q.angle = turnTo(q.angle, angleTo(q, who), dt * 5);
    };
    q.pat = p => { if (this.patWait > g.clock) return; this.patWait = g.clock + 0.7; this.strokes++; sfx('purr'); g.fx.text(q.x, 2.8, q.z, ['Grr?', 'Mrr...', 'Prrr...', 'PRRRR!'][this.strokes - 1] || 'Prrr!', 'xp'); g.fx.burst(q.x, 2, q.z, { n: 16, colors: [0xff5fa8, 0xff9fb6, 0xffffff], speed: 2, up: 4 }); wait = Math.max(wait, 1.6); if (this.strokes >= STROKES) this.free(q); };
  }
  free(q) { const { game: g } = this; q.p.head.remove(this.worn); delete q.think; delete q.pat; q.huge = 0.01; this.cat = null; this.where = { x: q.x, z: q.z }; this.loose.position.set(q.x, 2.4, q.z); this.loose.visible = true; sfx('meow'); g.hud.toastAll(`${q.name} is ${q.name} again! Good cat!`, 3.5); g.players.forEach(p => p.heal(60)); g.after(2.6, () => this.jump()); }
  bossGone() { this.finish('The Mask <span>is broken!</span>', 'It fell into a hundred tiny pieces, and somebody swept them up. Mittens would like everybody to know that it was all the mask\'s fault.'); }
  goal() { return this.cat ? `💖 Stroke ${this.cat.name}! ${this.strokes} of ${STROKES}` : ''; }
  fallen() { return 'The Mask is still flying about...'; }
}
