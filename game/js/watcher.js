// ---------------------------------------------------------------------------
// watcher.js: on Extreme, Krampus sits on the back wall of floor 3 to watch you fight.
// He never joins in. But when the floor's boss is beaten he throws one dark bolt, then he is gone.
//   watch -> gone                       (ordinary rooms)
//   watch -> sulk -> aim -> gone        (the boss room)
// ---------------------------------------------------------------------------
import { BUILD, add } from './models.js';
import { drawnAngle, turnTo, lean, view } from './actor.js';
import { darkBolt } from './bosses.js';
import { sfx } from './audio.js';

export class Watcher {
  constructor(game, room) {
    this.game = game; this.room = room; const { root, p } = BUILD.krampus(); this.root = root; this.p = p;
    this.x = room.doors.n ? 3 : 0; this.z = -room.H / 2 + 1.15; this.angle = 0; this.laughWait = 3; this.laugh = 0; this.set('watch');
    root.scale.setScalar(0.62); room.group.add(root); this.shelf = add(room.group, 'box', [1.5, 0.16, 0.7, 0.05], 0x3a2a30, [this.x, 1.3, this.z + 0.2]); this.pose(0);
  }
  set(state) { this.state = state; this.t = 0; }
  say(text) { this.game.fx.text(this.x, 2.2, this.z + 1.2, text, 'xp'); }
  update(dt) {
    if (this.state === 'gone') return;
    const { game, room } = this, p = game.player; this.t += dt; this.laughWait -= dt; this.laugh -= dt;
    if (this.state === 'watch') {
      if (p.hurtWait > 0 && this.laughWait <= 0 && !room.cleared && game.boss?.state !== 'dying') { this.laughWait = 7; this.laugh = 1; this.say('Ha ha ha!'); }
      if (room.cleared) { if (room.def.boss) { this.set('sulk'); this.say('My pudding!'); } else if (this.t > 0.8) this.vanish(); }
    } else if (this.state === 'sulk') {
      if (this.t > 1.6) {                                   // the usual rule: a warning first, and only what is inside it gets hurt
        const from = { x: this.x, z: -room.H / 2 + 1.3 }; this.from = from; this.aim = Math.atan2(p.x - from.x, p.z - from.z); sfx('roar');
        this.time = 1.3 * game.diff.warning; game.fx.warn({ ...from, angle: this.aim, length: room.reach(from.x, from.z, this.aim, 0.2), width: 1 }, this.time); this.set('aim');
      }
    } else if (this.state === 'aim' && this.t >= this.time) {
      const s = game.stats, most = Math.floor((s.health - 1) / game.diff.damage);          // a nasty surprise, but never the end of you
      game.items.shoot({ ...this.from, vx: Math.sin(this.aim) * 11, vz: Math.cos(this.aim) * 11, r: 0.26, damage: Math.min(12, most), harmless: most < 1, obj: darkBolt(), trail: [0xff2b45, 0x6b0f5e], tumble: true });
      sfx('magic'); this.vanish(); game.hud.toast('Krampus: "I will be waiting for you... downstairs."', 4);
    }
    this.pose(dt);
  }
  vanish() { this.set('gone'); this.root.visible = false; this.game.fx.burst(this.x, 2.2, this.z, { n: 40, colors: [0x120a10, 0x6b0f5e, 0xff2b45], speed: 3, up: 4, size: 0.14, life: 0.9 }); }
  pose(dt) {
    const { root, p, t } = this, pl = this.game.player, up = this.state === 'aim' ? 1 : 0, shake = this.laugh > 0 ? Math.sin(t * 34) * 0.05 : 0;
    this.angle = turnTo(this.angle, Math.atan2(pl.x - this.x, pl.z - this.z), dt * 5);
    root.position.set(this.x, 0.95 + shake + Math.sin(t * 1.6) * 0.03 + (view.first ? 0.38 : 0), this.z + (view.first ? 0.25 : 0)); this.shelf.visible = view.first;        // from above he sits on the wall. The high wall has a shelf for him.
    root.rotation.set(lean(), drawnAngle(this.angle), 0);
    p.legL.rotation.x = -1.1 + Math.sin(t * 2) * 0.2; p.legR.rotation.x = -1.1 - Math.sin(t * 2) * 0.2;      // swinging his legs
    p.armL.rotation.x = -0.9; p.armR.rotation.x = up ? -2.7 : -0.9; p.head.rotation.z = Math.sin(t * 1.1) * 0.08;
  }
}
