// ---------------------------------------------------------------------------
// friend.js: the snowman you can call for help. He hops after his elf and throws snowballs
// at the nearest baddy, then melts away. Nothing can hurt him.
// ---------------------------------------------------------------------------
import { FRIEND } from './config.js';
import { person } from './models.js';
import { angleTo, turnTo, dist } from '../../game/js/actor.js';
import { sfx } from './audio.js';

export function callFriend(game, player) {
  if (!player.s.friend) { sfx('no'); game.hud.toast(player.i, 'You have not learned a snowman friend yet.'); return; }
  if (player.friendWait > 0 || game.friends.some(f => f.owner === player)) { sfx('no'); return; }
  player.friendWait = player.friendTotal = FRIEND.wait * player.s.wait; game.friends.push(new Friend(game, player));
}
class Friend {
  constructor(game, owner) {
    this.game = game; this.owner = owner; this.radius = 0.34; this.t = 0; this.wait = 0.5; this.hop = 0; this.angle = owner.angle;
    const at = game.world.freeSpot(owner.x + 0.9, owner.z, 0.36); this.x = at.x; this.z = at.z; const { root, p } = person('pal' + owner.i); this.root = root; this.p = p; game.scene.add(root); root.scale.setScalar(0.01);
    sfx('friend'); game.fx.explosion(this.x, this.z, 0.9, [0xffffff, 0xbfe8ff, 0xffffff]); game.fx.text(this.x, 1.8, this.z, 'Hello!', 'ice');
  }
  get foe() { const r = this.game.world.roomAt(this.x, this.z); let best = null; for (const e of this.game.enemies) if (e.room === r && !['dying', 'sleep'].includes(e.state) && !e.invincible && dist(this, e) < FRIEND.range && (!best || dist(this, e) < dist(this, best))) best = e; return best; }
  update(dt) {
    const { game, owner: o, p, root } = this, foe = this.foe, far = dist(this, o); this.t += dt; this.wait -= dt; let moving = false;
    if (far > 9) { const at = game.world.freeSpot(o.x + 0.9, o.z, 0.36); this.x = at.x; this.z = at.z; }                    // left behind? He catches up.
    else if (far > (foe ? 4 : 1.7)) { const a = angleTo(this, o), v = FRIEND.speed * dt; game.world.move(this, Math.sin(a) * v, Math.cos(a) * v); if (!foe) this.angle = turnTo(this.angle, a, dt * 8); moving = true; }
    if (foe) { this.angle = turnTo(this.angle, angleTo(this, foe), dt * 10); if (this.wait <= 0) { this.wait = FRIEND.throwEvery; this.hop = 0.3; game.items.shoot({ from: this, angle: angleTo(this, foe), speed: 9, model: 'snowball', damage: (FRIEND.damage + FRIEND.better * (o.s.friend - 1)) * o.s.power, friendly: true }); sfx('throw'); } }
    this.hop = Math.max(0, this.hop - dt); const melt = Math.max(0, this.t - FRIEND.time), grow = Math.min(1, this.t * 4), left = 1 - melt / 0.8;
    root.position.set(this.x, moving ? Math.abs(Math.sin(this.t * 9)) * 0.16 : 0, this.z); root.rotation.set(-0.22, this.angle, 0); root.scale.set(grow * (1 + melt * 0.5), grow * Math.max(0.05, left), grow * (1 + melt * 0.5));
    p.armR.rotation.x = this.hop > 0 ? -2.6 + this.hop * 5 : -0.2; p.armL.rotation.x = Math.sin(this.t * 4) * 0.25; p.head.rotation.z = Math.sin(this.t * 3) * 0.06;
    if (left <= 0) { this.leave(); game.fx.burst(this.x, 0.2, this.z, { n: 16, colors: [0xffffff, 0xbfe8ff], speed: 3 }); sfx('splat'); }
  }
  leave() { this.gone = true; this.game.scene.remove(this.root); }
}
