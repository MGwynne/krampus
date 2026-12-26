// ---------------------------------------------------------------------------
// tower.js: the endless tower. One room on every floor, a bit harder each time, and a boss on every fifth.
// You start at level 1, but with your costumes and your pet. How high can you climb?
// ---------------------------------------------------------------------------
import { Extra, plainRoom, written, progress, keepProgress } from './extras.js';
import { MINIONS } from './config.js';
import { Boss } from './bosses.js';
import { thing } from './models.js';
import { pick } from '../../game/js/actor.js';
import { sfx } from './audio.js';

const LOOKS = ['workshop', 'barracks', 'snow', 'forest', 'fortress', 'tangle'], LAYOUTS = ['open', 'posts', 'ring', 'walls', 'ice', 'river'], BOSSES = ['megaElf', 'smallSanta', 'snowman', 'reindeer', 'gnarlwick', 'mamaBramble', 'masterSanta', 'nightwhisper', 'krampus'];
const WHO = [['santaSwing', 'santaThrow', 'giftHop'], ['elfSword', 'elfBow', 'elfBauble', 'crossCard'], ['splitSanta', 'snowThrow', 'snowIce', 'snowShield'], ['treeBauble', 'treeStar', 'treeSpin'], ['thornpup', 'sporecap', 'dreamling', 'thornhound']];
const GOAL = 10;                                                         // this high counts as finished, but it never ends

export class Tower extends Extra {
  wardrobe = true;
  level() { const m = super.level(), h = this.h - 1; return { ...m, hp: m.hp * (1 + h * 0.08), damage: m.damage * (1 + h * 0.05), xp: 1.3 + h * 0.05, extra: 0 }; }
  start() { this.h = 0; this.team = this.fresh(); this.up(); this.game.hud.banner('Endless tower', 'How high can you climb?'); }
  up() {
    const { game: g } = this, wait = this.h ? [...g.pending] : [0, 0], ups = g.getUps; this.h++; const h = this.h, big = h % 5 === 0, look = LOOKS[Math.floor((h - 1) / 2) % LOOKS.length], map = plainRoom(15, 11, { layout: big ? 'open' : pick(LAYOUTS), amount: big ? 2 : 3 + h % 4, boss: big }, h * 17 + Math.floor(Math.random() * 900)); map[8][2] = '@';
    this.floor({ name: `Floor ${h}`, theme: look, dark: look === 'tangle', bossLine: `Floor ${h}!`, rooms: { boss: { at: [0, 0], boss: big, map: written(map) } } }, this.team, { at: -h - 1, song: look === 'tangle' ? 'dark' : 'dungeon' }); g.pending = wait; if (h > 1) g.getUps = ups;
    const R = g.world.rooms.boss; if (big) g.boss = this.add(new Boss(g, BOSSES[(h / 5 - 1) % BOSSES.length], R.x, R.z - 1, R)); else { const top = Math.min(WHO.length, 1 + Math.floor(h / 3)), pool = WHO.slice(Math.max(0, top - 3), top).flat(); this.crowd(R, Array.from({ length: Math.min(9, 2 + Math.floor(h * 0.6) + (g.solo ? 0 : 1)) }, () => pick(pool)), (t, x, z, r) => this.minion(t, x, z, r, MINIONS[t]), h, 'w'); }
    g.hud.banner(`Floor ${h}`, big ? 'A boss!' : h - 1 === (progress.best.tower || 0) && h > 1 ? 'Higher than ever!' : ''); this.reached(h);
  }
  reached(h) { this.best(h); if (h >= GOAL && !progress.done.tower) { progress.done.tower = true; keepProgress(this.game); this.game.after(3.2, () => this.game.hud.toastAll(`🏆 Floor ${GOAL}! You did it! Now see how far you can go.`, 5)); } }
  stairs() {
    const { game: g, h } = this, R = g.world.rooms.boss, e = g.exit = { x: R.x, z: R.z0 + 1, room: R }, o = thing('arch'); R.cleared = true; o.position.set(e.x, 0, e.z); o.scale.setScalar(1.2); g.scene.add(o); g.extras.push(o); g.fx.explosion(e.x, e.z, 1.5, [0xffc93c, 0x4be07a, 0xffffff]);
    g.addChest({ x: R.x + 2.5, z: R.z + 1, room: R }, [h % 3 === 0 ? 'spell' : 'item', 'heart', 'heart', ...(h % 5 === 0 ? ['star'] : [])], true, h % 3 === 0); g.addThing({ ...e, range: 1.8, label: () => `Up to floor ${h + 1}`, use: () => { if (g.pending[0] || g.pending[1]) return; sfx('bells'); this.up(); } });
  }
  roomClear() { this.stairs(); }
  bossGone(b) { this.game.players.forEach(p => { p.gainXp(b.cfg.xp); p.heal(40); }); this.game.music = 'dungeon'; this.stairs(); }
  goal() { return this.game.exit ? '🗼 Open the chest, then go up!' : `🗼 Floor ${this.h}   ·   Best: ${progress.best.tower || 1}`; }
  fallen() { return `You climbed to floor ${this.h}! Your best is floor ${progress.best.tower || this.h}.`; }
}
