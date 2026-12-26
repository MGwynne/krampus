// ---------------------------------------------------------------------------
// robots.js: Robot Wars. You build a robot in the Workshop and give it code, and then it fights in the ring by itself:
// against another robot, or against you.
//   Fighter   a monster from the Workshop, with gadgets, who can also fight another monster
//   Match     the ring, the bell, the two big bars, and who won
//   showCorners   the page where you choose who stands in the red corner and who in the blue one
// How strong a robot is, its gadgets and the points you can spend are in parts.js. Its extra blocks are in brain.js.
// ---------------------------------------------------------------------------
import { Extra } from './extras.js';
import { MODES } from './config.js';
import { GADGETS, asMonster } from './parts.js';
import { Monster } from './monsters.js';
import { heroStats } from './weapons.js';
import { ROPES, RED, BLUE, drawRing } from './ring.js';
import { person } from './models.js';
import { angleTo, dist } from '../../game/js/actor.js';
import { sfx, music } from './audio.js';

const TIME = 75, PARTY = [0xff4b5c, 0xffc93c, 0x4be07a, 0x4da6ff, 0xffffff], CROWD = ['elfSword', 'snowThrow', 'santaSwing', 'treeStar', 'elfBow', 'giftHop', 'snowIce', 'santaThrow'];
const make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });

// What each gadget does. It says no (false) if it would be a waste.
const USE = {
  shield: r => { r.shielded = 2; sfx('block'); r.game.fx.ring(r.x, r.z, 1.1, 0x4da6ff, 0.4); },
  boost: r => { r.boosted = 3; sfx('dash'); },
  repair: r => { if (r.hp >= r.maxHp) return false; const n = Math.min(r.maxHp - r.hp, Math.round(r.maxHp * 0.15)); r.hp += n; sfx('heal'); r.game.fx.text(r.x, 1.9, r.z, '+' + n, 'heal'); r.game.fx.ring(r.x, r.z, 1, 0x4be07a, 0.4); },
  dash: r => { const t = r.target, a = r.brain?.wayOut() ?? (t ? angleTo(t, r) : r.angle); r.pushX = Math.sin(a) * 25; r.pushZ = Math.cos(a) * 25; sfx('dash'); r.game.fx.burst(r.x, 0.4, r.z, { n: 12, colors: [0xffffff, 0xcfd6e6], speed: 2 }); },
  teleport: r => { const t = r.target; if (!t) return false; const a = t.angle + Math.PI, puff = () => r.game.fx.explosion(r.x, r.z, 0.8, [0x8a4fd1, 0xb48cff, 0xffffff]); puff(); Object.assign(r, r.match.inside({ x: t.x + Math.sin(a) * 1.6, z: t.z + Math.cos(a) * 1.6 }, r.radius)); r.angle = angleTo(r, t); puff(); sfx('pop'); },
  magnet: r => { const t = r.target; if (!t || dist(t, r) < 1.6) return false; const a = angleTo(t, r), v = (dist(t, r) - 1.2) / 0.104; if (t.struck) { t.pushX = Math.sin(a) * v; t.pushZ = Math.cos(a) * v; } else r.game.world.move(t, Math.sin(a) * (dist(t, r) - 1.4), Math.cos(a) * (dist(t, r) - 1.4)); sfx('magic'); r.game.fx.ring(t.x, t.z, 1, 0xe2273b, 0.4); },
  freeze: r => { const t = r.target; if (!t || dist(t, r) > 4) return false; if (t.struck) { if (!(t.shielded > 0)) t.freeze(1.5); } else t.hurt(2, r.x, r.z, { snow: true }); sfx('splat'); r.game.fx.ring(r.x, r.z, 4, 0x9fe0ff, 0.4); },
};

export class Fighter extends Monster {
  constructor(match, d, x, z, room) { super(match.game, asMonster(d), x, z, room); this.match = match; this.robot = d; this.waits = {}; this.shielded = this.boosted = this.dizzy = 0; this.name = d.name; this.rival = null; if (match.solo && !match.game.solo) this.hp = this.maxHp = Math.round(this.maxHp * 1.6); }
  // Who can it fight? The other robot, or the elves.
  get foes() { const { rival, game } = this; return rival ? (rival.state === 'dying' ? [] : [rival]) : game.players.filter(p => !p.down); }
  get target() { return this.foes.reduce((a, b) => (a && dist(a, this) <= dist(b, this) ? a : b), null); }
  act(who) { const { tape } = this.match, i = this.corner === 'red' ? 0 : 1; if (tape) { tape.goes[i]++; this.swung = false; } super.act(who); }
  ready(id) { return !(this.waits[id] > 0); }
  gadget(id) { const { gadgets } = this.robot, k = gadgets.includes(id) ? id : id === 'any' ? gadgets.find(q => this.ready(q)) : null; if (!k || !this.ready(k) || USE[k](this) === false) return false; this.waits[k] = GADGETS[k].wait; this.match.tape?.dots.push([Math.round(this.match.tape.t * 10) / 10, this.corner === 'red' ? 0 : 1, k]); this.game.fx.text(this.x, 2.3, this.z, `${GADGETS[k].icon} ${GADGETS[k].name}!`, 'xp'); return true; }
  update(dt) {
    for (const k in this.waits) this.waits[k] -= dt; for (const k of ['shielded', 'boosted', 'dizzy']) this[k] = Math.max(0, this[k] - dt);
    if (this.boosted > 0 && Math.random() < dt * 20) this.game.fx.burst(this.x, 0.3, this.z, { n: 2, colors: [0xff8a1f, 0xffc93c], speed: 1 }); if (this.shielded > 0 && Math.random() < dt * 8) this.game.fx.ring(this.x, this.z, 0.9, 0x4da6ff, 0.25); super.update(dt);
  }
  go(angle, speed, dt) { super.go(angle + (this.dizzy > 0 ? Math.PI : 0), speed * (this.boosted > 0 ? 1.9 : 1), dt); }
  // An elf hits it like any other baddie. When two robots fight, only the other robot can.
  hurt(damage, how, x, z, push, robot = false) { if ((this.rival && !robot) || this.state === 'sleep') return; if (this.shielded > 0) { sfx('block'); this.game.fx.text(this.x, 1.7, this.z, 'Clonk!', 'ice'); return; } super.hurt(damage, how, x, z, push); }
  struck(damage, x, z, { snow = false, dizzy = false } = {}) { if (this.state === 'dying') return; const safe = this.shielded > 0, { tape } = this.match, r = this.rival; if (tape && r && !r.swung) { r.swung = true; tape.hits[r.corner === 'red' ? 0 : 1]++; } this.hurt(damage, 'item', x, z, 5, true); if (safe) return; if (snow) this.slow = this.game.clock + 1.5; if (dizzy) this.dizzy = 1.5; }
  defeat() { super.defeat(); if (this.state === 'dying') this.match.beaten(this); }
}

// A robot in somebody else's ring: Santa's castle.
export const guest = (game, d, x, z, room, inside) => { const e = new Fighter({ game, solo: true, inside, beaten() {} }, d, x, z, room); e.base.xp = e.cfg.xp = 0; return e; };
export class Match extends Extra {
  level() { return { ...MODES.normal, getUps: 2, extra: 0 }; }
  start() {
    const { game: g } = this, D = g.mine.designs, { red, blue } = D.corners, pair = g.mine.pair, find = id => D.robots.find(r => r.id === id) || D.robots[0], solo = this.solo = !pair && red === 'you', stats = D.heroes.slice(0, g.count).map(d => heroStats(d));
    if (!solo) stats.forEach(s => { s.item = null; s.spells = []; s.spell = null; s.friend = 0; s.petAway = true; }); g.setAlone(!solo && g.count === 2 ? 0 : null);             // two robots: everybody watches on one big picture
    const map = Array.from({ length: 13 }, () => Array(17).fill('.')); map[11][8] = '@'; this.floor({ name: 'Robot Wars', theme: 'workshop', size: [17, 13], rooms: { boss: { at: [0, 0], map: map.map(r => r.join('')) } } }, stats, { song: '' });
    const R = this.room = g.world.rooms.boss; R.cleared = R.awake = true; g.began = g.clock; g.shared = {}; drawRing(g, R); this.wide = { x: R.x, z: R.z + 0.3, w: 15.5, h: 11.5 }; this.left = TIME; this.on = false; this.done = false; this.tape = { t: 0, lines: [[], []], dots: [], blocks: [{}, {}], goes: [0, 0], hits: [0, 0] };
    this.fans = CROWD.map((t, i) => { const { root, p } = person(t), side = i % 2 ? 1 : -1, k = i >> 1, x = R.x + side * 7.4, z = R.z - 3.6 + k * 2.4; root.position.set(x, 0, z); root.scale.setScalar(0.8); root.rotation.set(-0.22, Math.atan2(-side, 0.2), 0); g.scene.add(root); g.extras.push(root); g.world.bumpers.push({ x, z, r: 0.4 }); return { root, p, t: i }; });
    const put = (d, side) => { const e = this.add(new Fighter(this, d, R.x + side * 3.6, R.z, R)); e.angle = -side * Math.PI / 2; e.corner = side < 0 ? 'red' : 'blue'; return e; }; this.blue = put(pair?.[1] || find(blue), 1); this.red = solo ? null : put(pair?.[0] || find(red), -1); if (this.red) { this.red.rival = this.blue; this.blue.rival = this.red; }
    g.players.forEach((p, i) => { p.x = R.x + (solo ? -3.6 : i ? 1.5 : -1.5); p.z = solo ? R.z + (g.solo ? 0 : i ? 1.2 : -1.2) : R.z1 - 0.3; p.angle = solo ? Math.PI / 2 : Math.PI; g.looks[i].set(p.x, 0, p.z); }); g.live.reset(); g.coded = true; this.bars();
    const [a, b] = this.names = [solo ? g.players.map(p => p.name).join(' and ') : this.red.name, this.blue.name]; g.hud.banner(`${a} against ${b}`, 'Robot Wars', 1.6); ['3', '2', '1'].forEach((n, i) => g.after(1.8 + i * 0.6, () => { sfx('drum1'); g.hud.banner(n, '', 0.5); }));
    g.after(3.6, () => { this.on = true; sfx('bells'); music('boss'); g.hud.banner('Ding ding!', 'Fight!', 0.9); for (const e of g.enemies) e.set('walk'); });
  }
  // Nobody but the other robot is hit, when two robots fight.
  targets(by) { return this.solo ? null : [this.red, this.blue].filter(e => e !== by && e.state !== 'dying'); }
  inside(q, r = 0.4) { const { room: R } = this; return { x: Math.max(R.x - ROPES.x + r, Math.min(R.x + ROPES.x - r, q.x)), z: Math.max(R.z - ROPES.z + r, Math.min(R.z + ROPES.z - r, q.z)) }; }
  bars() {
    const box = this.box = make('div', 'robot-bars' + (this.solo ? ' alone' : '')); document.body.classList.toggle('watching', !this.solo); this.bar = [['red', this.names?.[0]], ['blue', '']].map(([c]) => { const e = make('div', c), name = make('b'), line = make('i'), fill = make('span'), extra = make('small'); line.append(fill); e.append(name, line, extra); box.append(e); return { name, fill, extra }; }); this.clock = make('strong'); box.insertBefore(this.clock, box.lastChild); document.getElementById('view').after(box);
  }
  share(e) { return Math.max(0, e.hp / e.maxHp); }
  get shares() { const { players } = this.game; return [this.red ? this.share(this.red) : players.reduce((t, p) => t + Math.max(0, p.s.health) / p.maxHealth, 0) / players.length, this.share(this.blue)]; }
  tick(dt) {
    const { game: g, room: R } = this, move = (e, to) => { if (to.x !== e.x || to.z !== e.z) { e.x = to.x; e.z = to.z; } };
    for (const e of g.enemies) move(e, this.inside(e, e.radius)); for (const p of g.players) { if (this.solo) { move(p, this.inside(p)); continue; }
      const x = p.x - R.x, z = p.z - R.z, X = ROPES.x + 0.9, Z = ROPES.z + 0.8; if (Math.abs(x) < X && Math.abs(z) < Z) { if (X - Math.abs(x) < Z - Math.abs(z)) p.x = R.x + Math.sign(x || 1) * X; else p.z = R.z + Math.sign(z || 1) * Z; } }               // the elves watch from outside the ropes
    for (const f of this.fans) { f.t += dt; const up = this.on; f.root.position.y = up ? Math.abs(Math.sin(f.t * 5)) * 0.14 : 0; if (f.p.armL && f.p.armR) { f.p.armL.rotation.x = up ? -2.6 + Math.sin(f.t * 9) * 0.3 : 0; f.p.armR.rotation.x = up ? -2.6 - Math.sin(f.t * 9) * 0.3 : -0.2; } }
    const S = this.shares; this.bar.forEach((b, i) => { const e = i ? this.blue : this.red, text = e ? e.robot.gadgets.map(k => `${GADGETS[k].icon}${e.ready(k) ? '✔' : Math.ceil(e.waits[k])}`).join('  ') : ''; b.name.textContent = this.names[i]; b.fill.style.width = `${S[i] * 100}%`; if (b.extra.textContent !== text) b.extra.textContent = text; });
    this.clock.textContent = this.solo ? '🥊' : Math.max(0, Math.ceil(this.left)); if (!this.on || this.done) return; this.write(dt, S); if (this.solo) return;
    if ((this.left -= dt) <= 0) { const [a, b] = S.map(q => Math.round(q * 100)); sfx('bells'); this.end(a === b ? null : a > b ? this.red : this.blue, a === b ? `Time is up, and it is a draw! Both have ${a}% left.` : `Time is up! ${Math.max(a, b)}% health left, against ${Math.min(a, b)}%.`); }
  }
  // For Mission Control: how much health both have, twice a second, and which block of code is running.
  write(dt, S) {
    const { tape: t } = this; t.t += dt; [this.red, this.blue].forEach((e, i) => { const b = e?.brain?.now?.b; if (b) t.blocks[i][b] = (t.blocks[i][b] || 0) + dt; }); if (t.lines[0].length <= t.t * 2 && t.lines[0].length < 400) S.forEach((n, i) => t.lines[i].push(Math.round(n * 100)));
  }
  beaten(e) { const won = e.rival; this.end(won || 'you', won ? `${won.name} still had ${Math.max(1, Math.round(this.share(won) * 100))}% of its health.` : `${e.name} is in bits. (It will be fine. It is only a screw.)`); }
  end(who, text) {
    if (this.done) return; const { game: g, room: R } = this, winner = !who ? 'draw' : who === 'you' || who === this.red ? 'red' : 'blue'; this.done = true; this.shares.forEach((n, i) => this.tape.lines[i].push(Math.round(n * 100))); g.tally.robots(this, winner); if (g.trial) { g.trial.over(winner); return; } this.on = false; g.dangers = []; g.items.clear(); for (const e of g.enemies) { e.cancel(); e.set('sleep'); } music('');
    if (who?.robot) this.score(who.robot.id); if (who) for (let i = 0; i < 4; i++) g.after(i * 0.3, () => { sfx('firework'); g.fx.burst(R.x - 3 + i * 2, 3, R.z, { n: 36, colors: PARTY, speed: 5, up: 3, grav: 4, life: 1.3 }); }); g.players.forEach(p => { p.cheer = 1.6; });
    const name = who === 'you' ? this.names[0] : who?.name, t = Math.round(TIME - this.left), span = make('span', '', who ? (who === 'you' && !g.solo ? 'win!' : 'wins!') : 'draw!'), H = make('p'); H.append(who ? `${name} ` : 'It is a ', span); g.after(1.8, () => g.winExtra(H.innerHTML, text, this.solo ? '' : `⏱️ ${t} seconds   ·   🏆 ${this.names.map((n, i) => `${n}: ${(i ? this.blue : this.red).robot.wins || 0}`).join('   ·   ')}`));
  }
  // How often a robot has won is kept with the robot, so it is in the saved game and in the file too.
  score(id) { const { game: g } = this, L = [g.workshop.designs.robots.find(r => r.id === id), g.mine.designs.robots.find(r => r.id === id)]; for (const r of new Set(L)) if (r) r.wins = (r.wins || 0) + 1; g.workshop.save(); g.workshop.store(); }
  fallen() { const { id } = this.blue.robot; if (!this.done) { this.done = true; this.game.tally.robots(this, 'blue'); this.score(id); } return `${this.blue.name} wins this time. Have a look at its code: what is it bad at?`; }
  goal() { return ''; }
  leave() { this.box?.remove(); document.body.classList.remove('watching'); this.game.setAlone(null); }
}

// ---------------------------------------------------- who stands where? ---
export function showCorners(shop) {
  const D = shop.designs, { game } = shop, at = game.at, set = (c, id) => { D.corners[c] = id; shop.save(); showCorners(shop); };
  const pic = d => { const m = make('img'); m.alt = ''; m.src = shop.face(d, false); return m; };
  document.getElementById('team-form').replaceChildren(...['red', 'blue'].map(c => {
    const box = make('div', 'one ' + c), id = D.corners[c], now = D.robots.find(r => r.id === id), row = make('div', 'opts'), head = make('h3', '', `${c === 'red' ? '🔴 Red corner' : '🔵 Blue corner'}: ${now ? now.name : game.count === 1 ? 'you!' : 'you two!'}`); if (now) head.prepend(pic(now));
    if (c === 'red') row.append(shop.option({ icon: '🎮', name: game.count === 1 ? 'Me!' : 'Both of us!', text: 'Fight it yourself' }, id === 'you', () => set(c, 'you')));
    row.append(...D.robots.map(r => { const b = shop.button('', 'who' + (r.id === id ? ' chosen' : ''), () => set(c, r.id)); b.append(pic(r), make('span', '', r.name + (r.wins ? ` 🏆 ${r.wins}` : ''))); return b; })); box.append(head, row); return box;
  })); if (game.open === 'team') game.focus(Math.min(at ?? 0, game.buttons().length - 1));
}
export const Robots = { Match, showCorners, guest };
