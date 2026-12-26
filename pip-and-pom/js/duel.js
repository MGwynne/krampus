// ---------------------------------------------------------------------------
// duel.js: a snowball fight. Pip against Pom, just for laughs. Five hearts each, and nobody is really hurt.
// Playing alone? Then the other elf is moved by the Rival at the bottom.
// ---------------------------------------------------------------------------
import { Extra, plainRoom, written } from './extras.js';
import { newStats } from './player.js';
import { HEROES } from './config.js';
import { angleTo, dist, pick } from '../../game/js/actor.js';
import { sfx } from './audio.js';

const LIVES = 5;
const throwOne = (p, size = 1) => {
  const { game } = p, o = p.mate, to = angleTo(p, o), off = Math.atan2(Math.sin(to - p.angle), Math.cos(to - p.angle)), a = Math.abs(off) < 0.6 ? to : p.angle;      // nearly right is good enough
  p.angle = a; p.swing = 0.2; p.flip = !p.flip; game.items.shoot({ from: p, angle: a, speed: size > 1 ? 7 : 9, model: 'snowball', damage: 1, size, life: 1.6, by: p }); if (size > 1) sfx('dash');
};
const ROLE = {
  slot: { icon: '⚪', name: 'Giant snowball' }, lives: LIVES,
  attack(p) { p.swingWait = 0.55; throwOne(p); },
  item(p) { if (p.itemWait > 0) { sfx('no'); return; } p.itemWait = p.itemTotal = 5; throwOne(p, 2.6); },
  use(p) { if (p.dashWait <= 0) { p.startDash(); p.dashWait = 1.6; } },
  hurt(p) {
    const { game } = p; if (p.safe > 0 || game.state !== 'playing') return false; p.s.health--; p.safe = 1.1; p.paint.flash(); sfx('splat'); game.fx.text(p.x, 1.9, p.z, pick(['SPLAT!', 'Brrr!', 'Got you!', 'Snow face!']), 'ice'); game.fx.burst(p.x, 1, p.z, { n: 30, colors: [0xffffff, 0xcfeaff], speed: 4, up: 4 }); game.hud.flash(p.i); if (p.s.health <= 0) game.extra.won(p.mate); return true;
  },
};
export class Duel extends Extra {
  start() {
    const { game: g } = this; this.was = g.count; g.count = 2; g.setAlone(this.was === 1 ? 0 : null); const old = this.game.extraStats, map = plainRoom(15, 11, { layout: pick(['posts', 'walls', 'ring']), amount: 6 }, 1 + Math.floor(Math.random() * 500)); map[5][7] = '@';
    this.floor({ name: 'Snowball fight', theme: 'snow', rooms: { boss: { at: [0, 0], map: written(map) } } }, [0, 1].map(i => ({ ...newStats(), outfit: old[i]?.outfit || 'plain', health: LIVES, maxHealth: LIVES })), { song: 'title' }); this.settle();
    const R = g.world.rooms.boss; g.players.forEach((p, i) => { p.x = i ? R.x1 - 1 : R.x0 + 1; p.z = R.z; p.angle = i ? -Math.PI / 2 : Math.PI / 2; p.role = ROLE; g.looks[i].set(p.x, 0, p.z); }); if (this.was === 1) g.players[1].brain = new Rival(g.players[1]);
    g.hud.banner('Snowball fight!', 'First to splat five times wins'); g.players.forEach((p, i) => { const k = a => g.input.name(i, a); g.after(2.8, () => g.hud.toast(i, `${k('attack')} throws. ${k('item')} throws a GIANT one. ${k('use')} slides out of the way!`, 6)); });
  }
  won(p) { const { game: g } = this; this.winner = p.i; p.cheer = 3; this.game.after(1.1, () => { if (g.extra === this) this.finish(`${p.name} <span>wins!</span>`, pick(['Everybody has snow in their ears.', 'Hot chocolate for both of you!', 'Shake hands... and look out for one last snowball.']), g.players.map(q => `${q.name}: ${LIVES - q.mate.s.health} splats`).join('   ·   ')); }); }
  goal() { return this.game.players.map(p => `${p.name} ${'❄️'.repeat(LIVES - p.mate.s.health) || '–'}`).join('   ·   '); }
  leave() { this.game.count = this.was; this.game.setAlone(null); }
}
// It keeps its distance, steps aside when a snowball comes, and does not aim very well.
class Rival {
  constructor(p) { this.p = p; this.wait = 2.2; this.turn = 0; this.side = 1; this.want = [0, 0]; this.wins = 0; }
  step(dt) {
    const { p } = this, { game } = p, o = p.mate, d = dist(p, o), to = angleTo(p, o), easy = { easy: 1.6, normal: 1.15, hard: 0.85, extreme: 0.6 }[game.modeName]; this.wait -= dt; if ((this.turn -= dt) <= 0) { this.turn = 0.6 + Math.random(); this.side = Math.random() < 0.5 ? -1 : 1; }
    const near = game.items.shots.find(s => s.by === o && Math.hypot(s.x - p.x, s.z - p.z) < 2.6), a = to + (near ? this.side * 1.57 : d > 6 ? this.side * 0.5 : d < 3.4 ? Math.PI + this.side * 0.6 : this.side * 1.4); this.want = [Math.sin(a) * 0.8, Math.cos(a) * 0.8]; if (near && Math.random() < dt * (1.4 / easy)) ROLE.use(p);
    if (this.wait <= 0 && d < 8.5 && game.state === 'playing') { this.wait = (0.8 + Math.random() * 0.9) * easy; p.angle = to + (Math.random() - 0.5) * 0.35 * easy; this.want = null; if (Math.random() < 0.18 && p.itemWait <= 0) ROLE.item(p); else ROLE.attack(p); }
  }
}
