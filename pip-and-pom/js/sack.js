// ---------------------------------------------------------------------------
// sack.js: where has the real Santa been all this time? Inside Krampus's sack! A jumble of stolen toys, a room that is
// upside down, and presents as big as houses. Let Santa out, and he helps you in the last battle.
// ---------------------------------------------------------------------------
import { Extra, plainRoom, written } from './extras.js';
import { BOSSES, SOLO, OUTFITS } from './config.js';
import { MINIONS } from './config.js';
import { Boss, BOSS_MOVES as M } from './bosses.js';
import { person, thing } from './models.js';
import { angleTo, dist, pick, turnTo } from '../../game/js/actor.js';
import { sfx } from './audio.js';

export class Sack extends Extra {
  wardrobe = true;
  start() {
    const { game: g } = this, room = (at, seed, o) => ({ at, map: written(plainRoom(15, 11, { layout: 'open', amount: 5, ...o }, seed)), boss: o.boss, look: o.look }), start = room([0, 0], 21, { amount: 3 }), santa = room([2, 1], 25, { amount: 2, look: 'sack' }); start.map[5] = start.map[5].slice(0, 3) + '@' + start.map[5].slice(4);
    this.floor({ name: "Inside Krampus's Sack", theme: 'sack', bossLine: 'He wants his sack back!', rooms: { start, toys: room([1, 0], 22, { layout: 'posts' }), flip: room([2, 0], 23, { look: 'flip', amount: 8 }), santa, boss: room([1, 1], 26, { boss: true, amount: 2, look: 'sack' }) }, doors: [['start', 'e', 'toys'], ['toys', 'e', 'flip'], ['flip', 's', 'santa'], ['santa', 'w', 'boss', 'lock']] }, this.mine(), { intro: 'Everything he ever stole is in here. Listen... is somebody singing?' });
    const R = g.world.rooms, add = (t, x, z, r) => this.minion(t, x, z, r), more = g.solo ? 0 : 1; this.crowd(R.toys, ['giftHop', 'giftHop', 'elfSword', 'elfBauble', ...Array(more).fill('giftHop')], add, 1, 'w'); this.crowd(R.flip, ['crossCard', 'crossCard', 'splitSanta', 'snowIce', ...Array(more).fill('crossCard')], add, 2, 'w');
    g.boss = this.add(new Boss(g, 'krampus', R.boss.x, R.boss.z, R.boss, { ...BOSSES.krampus, hp: Math.round(620 * (g.solo ? SOLO.bossHealth : 1)), xp: 0, moves: [[M.smash, M.leap, M.coals, M.spin, M.presents], [M.leap, M.leap, M.roots, M.charge, M.spin, M.coals]], change: ['Krampus is really cross!', '"That is MY Santa!"'] })); this.settle(); g.world.setDoor(g.world.doors.find(d => d.lock), false);
    const box = this.box = thing('giant'); box.position.set(R.santa.x, 0, R.santa.z); box.scale.setScalar(2.2); g.scene.add(box); g.extras.push(box); g.world.bumpers.push(this.bump = { x: R.santa.x, z: R.santa.z, r: 1.1 }); this.box.thing = g.addThing({ x: R.santa.x, z: R.santa.z, range: 2.3, label: () => '🎅 Let him out!', use: () => this.free() }); g.hud.banner("Inside Krampus's Sack", 'It is a lot bigger inside'); this.song = 2;
  }
  free() {
    const { game: g } = this, R = g.world.rooms.santa; if (this.santa) return; this.box.thing.gone = true; this.box.visible = false; g.world.bumpers = g.world.bumpers.filter(b => b !== this.bump); sfx('chest'); sfx('bells'); g.fx.explosion(R.x, R.z, 2.4, [0xe2273b, 0xffffff, 0xffc93c]); this.santa = new Helper(g, R.x, R.z); g.friends.push(this.santa); g.players.forEach(p => { p.cheer = 1.5; p.heal(999); });
    g.hud.banner('It is the real Santa!', '"Ho ho HO! What year is it?"'); g.after(3, () => g.hud.toastAll('🎅 "Is Krampus here? I would like a word with him. After you!"', 5)); g.after(1.2, () => { g.world.setDoor(g.world.doors.find(d => d.lock), true); sfx('door'); });
  }
  tick(dt) { const { game: g } = this; if (this.santa || (this.song -= dt) > 0) return; this.song = 3.4; const b = this.box.position; if (g.players.some(p => dist(p, b) < 26)) { sfx('bells'); g.fx.text(b.x, 3.4, b.z, pick(['♪ Jingle mmmf! ♪', '♪ Fa la la mmf! ♪', 'Hello? Anybody?', '♪ Silent mmmf ♪']), 'xp'); } this.box.rotation.y += 0.12; }
  goal() { const { game: g } = this, R = g.world.rooms; return R.boss.awake ? '' : this.santa ? '🎅 Find Krampus, all of you!' : R.flip.cleared ? '🎁 That present is singing!' : '🎅 Find the real Santa'; }
  bossGone() { const { game: g } = this; g.patchSave(s => { if (!s.outfits.includes('santa')) s.outfits.push('santa'); }); this.finish('You found <span>Santa!</span>', '"Thank you, little elves. Now I must go: I am about four hundred Christmases behind."', `${OUTFITS.santa.icon} New costume in your wardrobe: ${OUTFITS.santa.name}!`); }
  fallen() { return '"Up you get!" says Santa. "We nearly had him."'; }
}
// The real Santa, on your side.
class Helper {
  constructor(game, x, z) { Object.assign(this, { game, x, z, angle: 0, t: 0, wait: 1, act: 0, radius: 0.45 }); const { root, p } = person('realSanta'); this.root = root; this.p = p; game.scene.add(root); }
  update(dt) {
    const { game: g, p, root } = this, o = g.players.find(q => !q.down) || g.players[0], r = g.world.roomAt(this.x, this.z), e = g.enemies.filter(q => q.room === r && !['dying', 'sleep'].includes(q.state) && !q.invincible).sort((a, b) => dist(a, this) - dist(b, this))[0]; this.t += dt; this.wait -= dt; this.act = Math.max(0, this.act - dt); let go = false;
    if (dist(this, o) > 9 || (o.room !== r && (this.lost = (this.lost || 0) + dt) > 2)) { const at = g.world.freeSpot(o.x + 1, o.z + 0.6, 0.45); this.x = at.x; this.z = at.z; this.lost = 0; } else if (dist(this, o) > (e ? 4.5 : 2)) { const a = angleTo(this, o); g.world.move(this, Math.sin(a) * 3.8 * dt, Math.cos(a) * 3.8 * dt); if (!e) this.angle = turnTo(this.angle, a, dt * 8); go = true; } if (o.room === r) this.lost = 0;
    if (e) { this.angle = turnTo(this.angle, angleTo(this, e), dt * 9); if (this.wait <= 0) { this.wait = 1.7; this.act = 0.3; const power = Math.max(9, g.players[0].s.sword * 0.8); g.items.lob({ from: this, to: { x: e.x, z: e.z }, model: 'giant', r: 1.3, damage: power, friendly: true, time: 0.6, y: 2 }); if (Math.random() < 0.3) g.fx.text(this.x, 3, this.z, pick(['Ho ho HO!', 'Special delivery!', 'Naughty list!', 'Catch!']), 'xp'); } }
    const s = Math.sin(this.t * (go ? 11 : 3)); root.position.set(this.x, go ? Math.abs(s) * 0.08 : 0, this.z); root.rotation.set(-0.22, this.angle, 0); root.scale.setScalar(0.72); p.legL.rotation.x = go ? s * 0.6 : 0; p.legR.rotation.x = go ? -s * 0.6 : 0; p.armR.rotation.x = this.act > 0 ? -2.6 : -0.2; p.armL.rotation.x = go ? -s * 0.4 : 0;
  }
  leave() { this.gone = true; this.game.scene.remove(this.root); }
}
