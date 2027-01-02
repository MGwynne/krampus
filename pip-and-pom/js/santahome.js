// ---------------------------------------------------------------------------
// santahome.js: when everything is found, all 100%, your house turns into Santa's castle.
//
//      [costumes] [ throne ] [treasure]        Santa is back on his throne, and the old baddies have jobs.
//                 [  ring  ] [ cosy   ]        In the boxing ring you can fight anybody in the whole game.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add, pivot } from '../../game/js/models.js';
import { growth } from '../../game/js/stronger.js';
import { pick, turnTo } from '../../game/js/actor.js';
import { House } from './house.js';
import { plainRoom, written, progress, keepProgress } from './extras.js';
import { BOSSES, COSTUMES, MINIONS, OUTFITS, SPELLS, USUAL } from './config.js';
import { GAME_BOSSES, GAME_MONSTERS, WEAPONS, asMonster } from './parts.js';
import { Enemy, KINDS } from './enemies.js';
import { Boss } from './bosses.js';
import { Monster, MyBoss } from './monsters.js';
import { heroModel, person, thing } from './models.js';
import { weaponModel } from './makers.js';
import { SCENERY } from './themes.js';
import { melt } from './build.js';
import { part } from './later.js';
import { Tub } from './tub.js';
import { gallery } from './drawn.js';
import { ROPES, drawRing } from './ring.js';
import { sfx, music } from './audio.js';

const SIZE = [17, 13], RED = 0xb81f3a, GOLD = 0xffc93c, PARTY = [0xff4b5c, 0xffc93c, 0x4be07a, 0x4da6ff, 0xffffff];
const KINDS_OF = { baddie: { icon: '🧌', name: 'Baddies', text: 'From the five floors', from: GAME_MONSTERS, is: o => !o.dark && !o.glitch && !o.spanish && !o.dinner && !o.dungeon && !o.maths }, spanish: { icon: '🪅', name: 'Spanish world', text: 'Churros and piñatas', from: GAME_MONSTERS, is: o => o.spanish }, dinner: { icon: '🥧', name: 'Christmas dinner', text: 'Roasties and sprouts', from: GAME_MONSTERS, is: o => o.dinner }, dungeon: { icon: '🎲', name: 'The dungeon', text: 'Goblins and jelly', from: GAME_MONSTERS, is: o => o.dungeon }, maths: { icon: '🔢', name: 'Number Kingdom', text: 'Signs, cards and pawns', from: GAME_MONSTERS, is: o => o.maths }, wood: { icon: '🌿', name: 'Tanglewood', text: 'The dark ones', from: GAME_MONSTERS, is: o => o.dark }, glitch: { icon: '👾', name: 'Glitch world', text: 'Robots, bugs and pop-ups', from: GAME_MONSTERS, is: o => o.glitch }, boss: { icon: '👑', name: 'Bosses', text: 'All of them!', from: GAME_BOSSES, is: () => true } };
const EVERYBODY = [...GAME_MONSTERS, ...GAME_BOSSES];

export class SantaHome extends House {
  noStars = true;                                                         // no levelling up in the middle of a boxing match
  // The baddies are as strong as you are.
  level() { const m = super.level(), g = growth(Math.max(0, Math.min(...this.game.stats.map(s => s.level)) - USUAL[4])); return { ...m, hp: m.hp * g.health, damage: m.damage * g.damage, xp: 0, extra: 0 }; }
  start() {
    const { game: g } = this, room = (at, look, more = {}) => { const map = plainRoom(...SIZE, { layout: 'open', amount: 0 }, 4); for (const row of map) for (let c = 0; c < row.length; c++) row[c] = '.'; for (const [x, z] of more.big || []) map[z][x] = 'O'; for (const [x, z] of more.start || []) map[z][x] = '@'; return { at, look, things: more.things, map: written(map) }; };
    this.floor({ name: "Santa's castle", theme: 'fortress', size: SIZE, rooms: { boss: room([1, 0], 'fortress', { start: [[8, 8]], big: [[0, 0], [16, 0], [3, 0], [13, 0]], things: ['fir'] }), clothes: room([0, 0], 'barracks'), more: room([0, 1], 'barracks'), gold: room([2, 0], 'workshop'), ring: room([1, 1], 'barracks'), cosy: room([2, 1], 'workshop', { big: [[0, 0], [16, 0]], things: ['fir'] }) }, doors: [['boss', 'w', 'clothes'], ['boss', 'e', 'gold'], ['boss', 's', 'ring'], ['gold', 's', 'cosy'], ['clothes', 's', 'more']] }, this.mine(), { song: 'title' });
    this.settle(); const R = g.world.rooms; for (const d of g.world.doors) g.world.setDoor(d, true); this.gate = g.world.doors.find(d => [d.a, d.b].includes(R.ring)); this.folk = []; this.ring = R.ring; this.fight = null;
    this.throne(R.boss); this.costume('gold', R.boss.x - 5.4, R.boss.z0 + 1.3, 1); const all = ['plain', ...COSTUMES], FIRST = 24; this.costumes(R.clothes, 8, all.slice(0, FIRST)); this.costumes(R.more, 8, all.slice(FIRST), 2.4); this.treasure(R.gold); this.cosy(R.cosy); this.boxing(R.ring); this.tub = new Tub(this, R.boss); this.mat(R.boss.x0 + 2, R.boss.z1);
    this.npc('santa2', R.clothes.x0 + 2.4, R.clothes.z1, { size: 0.55, icon: '🎅', lines: ['I LOOK AFTER THE SOCKS NOW. THERE ARE 4,012.', 'THIS SOCK HAS LOST ITS FRIEND. SO I AM ITS FRIEND.', 'I HAVE NOT CRASHED FOR SIX DAYS.'] });
    g.hud.banner("Santa's castle", 'You found everything! 100%'); if (!progress.done.house) { progress.done.house = true; this.best(1); } g.after(2.6, () => g.hud.toastAll('🥊 There is a boxing ring behind the bottom door!', 5));
  }
  // Somebody who lives here. They look at you, and say something when you press USE.
  npc(type, x, z, { size = 0.6, lines = [], icon = '💬', y = 0, sit = false, face = 0, ghost = false, r = 0.45 } = {}) {
    const { game: g } = this, m = typeof type === 'string' ? person(type) : type, o = { ...m, x, z, y, sit, face, size, angle: face, t: Math.random() * 6, talk: 0, joy: 0, n: 0 }; m.root.scale.multiplyScalar(size); m.root.position.set(x, y, z); g.scene.add(m.root); g.extras.push(m.root); if (r) g.world.bumpers.push({ x, z, r });
    this.folk.push(o); if (lines.length) g.addThing({ x, z: z + 0.5, range: 1.6, label: () => '💬 Say hello', use: p => { o.talk = 1.6; o.joy = 0.6; sfx('good'); g.hud.toast(p.i, `${icon} ${lines[o.n++ % lines.length]}`, 4.5); } }); return o;
  }
  throne(R) {
    const { game: g } = this, c = new T.Group(); add(c, 'raw', [3, 0.3, 2.4], GOLD, [0, 0.15, 0]); add(c, 'raw', [2.4, 0.5, 1.7], RED, [0, 0.5, -0.1]); add(c, 'raw', [2.4, 2.7, 0.4], RED, [0, 1.6, -0.9]); for (const k of [-1, 1]) { add(c, 'raw', [0.35, 1.1, 1.7], GOLD, [k * 1.3, 0.8, -0.1]); add(c, 'sph', [0.26, 12], GOLD, [k * 1.1, 3.05, -0.9]); } add(c, 'gem', [0.3], 0xffe98a, [0, 3.25, -0.9], { glow: 0.8 }); this.put(c, R.x, R.z0 + 0.9, 1.35);
    this.npc('realSanta', R.x, R.z0 + 1.15, { y: 0.55, size: 0.8, sit: true, r: 0, icon: '🎅', lines: ['Ho ho ho! You found EVERYTHING. I had lost half of it myself!', 'My own chair at last. Would you like a mince pie?', `${g.players.map(p => p.name).join(' and ')}. Top of the nice list. In gold pen.`, 'Have you seen the boxing ring? I am much too old. The Snowman is not.', 'It is never too early for next Christmas.'] });
    const rug = new T.Group(); add(rug, 'raw', [2.6, 0.02, 9.4], RED, [0, 0.02, 0]); for (const k of [-1, 1]) add(rug, 'raw', [0.16, 0.03, 9.4], GOLD, [k * 1.3, 0.02, 0]); melt(rug); rug.position.set(R.x, 0, R.z + 1.6); g.scene.add(rug); g.extras.push(rug);
    for (const k of [-1, 1]) this.npc(heroModel(k < 0 ? 0 : 1, k < 0 ? 0xe2273b : 0x2f8bff, 'toy'), R.x + k * 3, R.z0 + 1.4, { size: 1.05, icon: '💂', lines: k < 0 ? ['Halt! Who goes there? Oh, it is you.', 'I have been standing here since breakfast. I LOVE it.'] : ['I am not allowed to laugh. Do not say "sprouts".', 'Pffft. You said sprouts.'] });
    this.npc('masterSanta', R.x + 3.2, R.z + 1.9, { size: 0.42, icon: '🧹', lines: ['I sweep the floors now. Until March.', 'Do not walk there. I have just done that bit.', 'The real Santa gave me a biscuit. I am NOT crying.'] }); this.npc('reindeer', R.x - 5.6, R.z + 1.6, { size: 0.5, icon: '🦌', lines: ['*munch* *munch*', '*burp*', '(It is eating the Christmas tree.)'] });
  }
  treasure(R) {
    const { game: g } = this, L = [...this.prizes(), [this.beaten.length >= EVERYBODY.length, 'bigstar', `Champion of the ring: ${this.beaten.length} of ${EVERYBODY.length} beaten`]]; L.forEach((q, i) => this.trophy(q, R.x0 + 0.9 + i % 8 * 2.17, R.z0 + 1 + Math.floor(i / 8) * 2.4));
    const arms = Object.keys(WEAPONS).filter(id => g.stats.some(s => s.weapons.includes(id))).filter(id => id !== 'sword'), all = [...arms.map(id => [weaponModel({ weapon: id, made: 'candy', power: 'none' }), `${WEAPONS[id].icon} ${WEAPONS[id].name}`]), ...Object.values(SPELLS).map(o => { const b = new T.Group(); add(b, 'sph', [0.3, 18], o.color, [0, 0.45, 0], { glow: 0.9 }); add(b, 'tor', [0.4, 0.04], GOLD, [0, 0.45, 0], { rot: [1.2, 0.3, 0] }); return [melt(b), `${o.icon} ${o.name}: ${o.text}`]; })];
    all.forEach(([m, words], i) => { const k = Math.floor(i / 2), x = i % 2 ? R.x1 - 0.8 - k * 1.35 : R.x0 + 0.8 + k * 1.35, z = R.z1 - 0.8; this.stand(x, z, m, 0.9, 0x8a5fd0, 0.15); g.addThing({ x, z: z - 0.4, range: 0.9, label: () => words, use: p => { p.cheer = 0.6; sfx('magic'); } }); });
  }
  cosy(R) {
    const { game: g } = this; this.bed(R.x - 4.6, R.z0 + 2); gallery(this, [-3.2, -0.8, 4, 6.4, -7.2, 1.6].map((x, i) => [R.x + x, R.z1 - (i === 5 ? 0.2 : 0.4)])); this.jukebox(R.x + 6, R.z - 1.4); this.tree(R.x - 6, R.z - 0.4);
    const fire = new T.Group(); add(fire, 'raw', [3.2, 2.3, 0.8], 0xa8443c, [0, 1.15, 0]); add(fire, 'raw', [3.6, 0.25, 1.1], 0xf6fbff, [0, 2.35, 0]); add(fire, 'raw', [1.8, 1.3, 0.3], 0x2a1614, [0, 0.7, 0.3]); for (const [x, h, c] of [[-0.35, 0.8, 0xff7a2c], [0.35, 0.75, 0xff7a2c], [0, 1, 0xffa02e], [0.05, 0.6, 0xffe98a]]) add(fire, 'cone', [0.28, h, 8], c, [x, 0.1 + h / 2, 0.5], { glow: 1 }); for (const [i, x] of [-1.1, -0.4, 0.4, 1.1].entries()) add(fire, 'box', [0.22, 0.45, 0.14, 0.05], [0xe2273b, 0x2a9d5a, 0x3d9be8, 0xffc93c][i], [x, 2, 0.55]); this.put(fire, R.x + 3, R.z0 + 0.3, 1.2); g.addThing({ x: R.x + 3, z: R.z0 + 1.3, range: 1.6, label: () => '🔥 Warm your hands', use: p => { p.cheer = 1; sfx('heal'); g.fx.burst(R.x + 3, 1, R.z0 + 1, { n: 24, colors: [0xff7a2c, 0xffc93c], speed: 1.5, up: 4 }); } });
    this.npc('krampus', R.x - 7, R.z0 + 2.2, { size: 0.42, icon: '🌙', lines: ['Shh. I am a night light now.', 'No monsters under the bed. I checked. I miss it, a bit.', 'Sweet dreams. BOO. Sorry. Old habit.'] }); this.npc('gameOver', R.x + 6, R.z0 + 1.6, { size: 0.5, icon: '👾', lines: ['HIGH SCORES: 1. YOU  2. CAT  3. CAT  4. CAT', 'WANT TO PLAY? YOU GO FIRST. I WILL ONLY CHEAT A LITTLE.', 'I LIKE IT HERE. SOMEBODY DUSTS ME.'] });
    const map = new T.Group(); add(map, 'box', [1.9, 0.12, 1.2, 0.04], 0x8a5a34, [0, 0.72, 0]); for (const x of [-0.8, 0.8]) for (const z of [-0.45, 0.45]) add(map, 'cyl', [0.07, 0.07, 0.7, 8], 0x6b4526, [x, 0.35, z]); add(map, 'raw', [1.6, 0.03, 0.95], 0xf3e6c0, [0, 0.8, 0]); add(map, 'raw', [0.12, 0.01, 0.95], 0x58b8ec, [0, 0.82, 0]); for (const [x, z, c] of [[-0.6, 0, 0xe2273b], [-0.35, 0.25, 0xe2273b], [-0.35, -0.25, 0xe2273b], [0.6, 0, 0x7a4fc0], [0.35, 0.2, 0x7a4fc0], [0.4, -0.28, 0x7a4fc0]]) { add(map, 'cone', [0.07, 0.2, 8], c, [x, 0.92, z]); add(map, 'sph', [0.05, 8], c, [x, 1.03, z]); } this.put(map, R.x - 2.6, R.z + 2.8, 0.9); g.addThing({ x: R.x - 2.6, z: R.z + 3, range: 1.8, label: () => '⚔️ Fight the fake Santa!', use: () => { sfx('intro'); g.startExtra('war'); } });      // the map table: the way to Santa's battle
    this.npc('snowman', R.x - 5.4, R.z + 3.6, { size: 0.45, icon: '⛄', lines: ['Not too near the fire, please.', 'I had a bath once. ONCE.', 'Does anybody want a carrot? It is only a bit used.'] }); const pies = new T.Group(); add(pies, 'cyl', [0.9, 0.9, 0.1, 24], 0x8a5a34, [0, 0.8, 0]); add(pies, 'cyl', [0.12, 0.3, 0.8, 12], 0x6b4526, [0, 0.4, 0]); for (let i = 0; i < 6; i++) { add(pies, 'cyl', [0.18, 0.13, 0.12, 12], 0xc98645, [Math.sin(i * 1.05) * 0.55, 0.9, Math.cos(i * 1.05) * 0.55]); add(pies, 'sph', [0.05, 8], 0xe2273b, [Math.sin(i * 1.05) * 0.55, 0.99, Math.cos(i * 1.05) * 0.55]); } this.put(pies, R.x + 1.6, R.z + 2.6, 0.8); g.addThing({ x: R.x + 1.6, z: R.z + 2.6, range: 1.7, label: () => '🥧 Eat a mince pie', use: p => { p.heal(999); p.cheer = 0.8; sfx('heal'); g.fx.text(p.x, 2, p.z, pick(['Yum!', 'Mmm!', 'Just one more...', 'Crumbs!']), 'heal'); } });
  }

  // ------------------------------------------------------- the boxing ring ---
  get beaten() { return progress.found.ring ??= []; }
  boxing(R) {
    const { game: g } = this; drawRing(g, R);
    [['elfSword', -7.4, -3.6], ['snowThrow', -7.4, -1.2], ['santaSwing', -7.4, 1.2], ['robotElf', -7.4, 3.6], ['treeStar', 7.4, -3.6], ['megaElf', 7.4, -1.2, 0.4], ['elfBow', 7.4, 1.2], ['giftHop', 7.4, 3.6], ['snowIce', -5, -5.4], ['santaThrow', 5, -5.4]].forEach(([t, x, z, size]) => { this.npc(t, R.x + x, R.z + z, { size: size || 0.8, face: Math.atan2(-x, -z), r: 0.35 }).crowd = true; });
    const bell = new T.Group(); add(bell, 'cyl', [0.3, 0.36, 0.7, 14], 0x8a5a34, [0, 0.35, 0]); add(bell, 'dome', [0.34, 1.5], GOLD, [0, 0.72, 0]); add(bell, 'sph', [0.08, 10], RED, [0, 1.1, 0]); this.put(bell, R.x + 2.8, R.z0 + 0.8, 0.4); this.bell = g.addThing({ x: R.x + 2.8, z: R.z0 + 1.1, range: 2, label: () => (this.fight ? '' : '🥊 Who will you fight?'), use: p => this.ask(p) });
  }
  menu(p, title, sub, cards, then) { const { game: g } = this, wipe = () => g.input.of(p.i).pressed.clear(); g.hud.choose(p.i, { title, sub, cards, onPick: c => { wipe(); if (!this.fight) then(c); }, onClose: wipe }); }
  ask(p) {
    const won = L => L.filter(o => this.beaten.includes(o.id)).length;
    const mine = this.workshop(); this.menu(p, 'Who will you fight?', `Beaten: ${won(EVERYBODY)} of ${EVERYBODY.length}`, [...Object.values(KINDS_OF).map(k => { const list = k.from.filter(k.is); return { ...k, list, text: `${k.text}. ${won(list)} of ${list.length}` }; }), { icon: '🛠️', name: 'Your own', text: 'From the Workshop', list: mine }, { icon: '🎲', name: 'Surprise me', text: 'Anybody at all!' }], k => {
      if (!k.list) { const o = pick(EVERYBODY); this.begin(o, pick(['one', 'strong', 'ghost'])); return; }
      this.menu(p, k.name, 'Pick somebody', k.list.map(o => ({ o, icon: this.beaten.includes(o.id) ? '🏆' : o.icon || k.icon, name: o.name, text: `❤️ ${o.health}  ⚔️ ${o.strength}` })), ({ o }) => this.menu(p, o.name, 'What kind of fight?', this.ways(o), w => this.begin(o, w.id)));
    });
  }
  // The bosses and robots you made yourself. They bring their own names, looks and code.
  workshop() { const { game: g } = this; if (!part('shop') || !part('robots')) return []; g.workshop ??= new (part('shop'))(g); const D = g.workshop.designs; return [...D.bosses.map(d => ({ d, icon: '👹' })), ...D.monsters.filter(d => d.drawing).map(d => ({ d, icon: '🖍️', drawn: true })), ...D.robots.map(d => ({ d, icon: '🤖', robot: true }))].map(o => ({ ...o, id: 'mine:' + o.d.id, own: true, name: o.d.name, health: o.robot ? asMonster(o.d).health : o.d.health, strength: o.robot ? asMonster(o.d).strength : o.d.strength })); }
  ways(o) { if (o.own) return [{ id: 'one', icon: '🥊', name: 'A fair fight', text: 'Just as you made it' }, { id: 'strong', icon: '💪', name: 'Extra strong', text: 'Twice the health' }]; return [{ id: 'one', icon: '🥊', name: 'A fair fight', text: 'Just like always' }, BOSSES[o.id] ? { id: 'strong', icon: '💪', name: 'Extra strong', text: 'Twice as tough, and faster' } : { id: 'three', icon: '👯', name: 'Three of them', text: 'All at once!' }, ...(BOSSES[o.id] ? [] : [{ id: 'strong', icon: '🦣', name: 'Giant', text: 'Oh dear' }]), { id: 'ghost', icon: '👻', name: 'As a ghost', text: 'Now you see it...' }]; }
  begin(o, how) {
    const { game: g, ring: R } = this, boss = !!BOSSES[o.id]; this.fight = { o, how }; for (const i of [0, 1]) g.hud.close(i); g.world.setDoor(this.gate, false); R.cleared = false; R.awake = true; g.getUps = 0; g.items.clear(); g.haunted = how === 'ghost'; g.friends.forEach(f => f.leave()); g.friends = [];
    g.players.forEach((q, i) => { if (q.down) q.getUp(1); q.x = R.x - 4; q.z = R.z + (g.solo ? 0 : i ? 1.3 : -1.3); q.vx = q.vz = 0; q.angle = Math.PI / 2; q.room = R; q.s.health = q.maxHealth; q.safe = 3.5; g.looks[i].set(q.x, 0, q.z); }); g.pets.forEach(q => q.beside(false));
    const put = (x, z) => { let e; if (o.own) { e = o.robot ? part('robots').guest(g, o.d, x, z, R, q => ({ x: Math.max(R.x - ROPES.x + 0.4, Math.min(R.x + ROPES.x - 0.4, q.x)), z: Math.max(R.z - ROPES.z + 0.4, Math.min(R.z + ROPES.z - 0.4, q.z)) })) : o.drawn ? new Monster(g, o.d, x, z, R) : (g.floor.helpers = g.workshop.designs.monsters, new MyBoss(g, o.d, x, z, R)); this.add(e); if (!o.robot && !o.drawn) g.boss = e; if (how === 'strong') e.hp = e.maxHp *= 2; e.angle = -Math.PI / 2; return e; } if (boss) { e = g.boss = this.add(new Boss(g, o.id, x, z, R)); if (how === 'strong') { e.hp = e.maxHp = Math.round(e.maxHp * 1.8); e.pace *= 1.2; e.speed = e.pace; } } else { const c = MINIONS[o.id], big = how === 'strong' ? { size: (c.size || 1) * 1.9, hp: c.hp * 4, damage: c.damage * 1.6 } : {}; e = this.add(new (KINDS[o.id] || Enemy)(g, o.id, x, z, R, { ...c, ...big, xp: 0 })); } if (how === 'ghost') part('ghost').haunt(g, e); e.angle = -Math.PI / 2; return e; };
    if (how === 'three') for (const z of [-2, 0, 2]) put(R.x + 3.6, R.z + z); else put(R.x + 3.4, R.z);
    music(''); g.hud.banner(o.name, `${g.players.map(p => p.name).join(' and ')} against ${how === 'three' ? 'three!' : how === 'ghost' ? 'its ghost!' : how === 'strong' ? 'a very big one!' : 'the champion!'}`, 1.4); const f = this.fight, on = fn => () => { if (g.extra === this && this.fight === f) fn(); }; ['3', '2', '1'].forEach((n, i) => g.after(1.5 + i * 0.6, on(() => { sfx('drum1'); g.hud.banner(n, '', 0.5); }))); g.after(3.3, on(() => { sfx('bells'); g.hud.banner('Ding ding!', 'Fight!', 1); g.wake(R); music('boss'); f.on = true; }));
  }
  roomClear(room) { if (this.fight && room === this.ring) this.over(true); }
  bossGone() { if (this.fight) this.over(true); }
  knockedOut() { const f = this.fight; if (!f) return false; if (!f.out) { f.out = true; sfx('thump'); this.game.after(1.6, () => { if (this.fight === f) this.over(false); }); } return true; }
  over(won) {
    const { game: g, ring: R, fight: f } = this; this.fight = null; g.haunted = false; g.setRetro(false); if (g.boss) { g.boss.cancel?.(); g.scene.remove(g.boss.root); if (g.boss.aura) g.scene.remove(g.boss.aura); } g.boss = null; for (const e of [...g.enemies]) { e.cancel(); g.scene.remove(e.root); } g.enemies = []; g.items.clear(); g.dangers = []; g.stopped = 0; R.cleared = true; g.world.setDoor(this.gate, true); music(g.music);
    g.players.forEach(p => { if (p.down) p.getUp(1); p.paint.veil(p.outfit === 'ghost' ? 'elf' : null); p.s.health = p.maxHealth; p.cheer = won ? 1.6 : 0; }); this.folk.forEach(q => { if (q.crowd) q.joy = won ? 4 : 0.8; });
    if (!won) { g.hud.banner('Knocked out!', `${f.o.name} wins this time. Have a mince pie, and try again!`, 3); sfx('down'); return; }
    const first = !f.o.own && !this.beaten.includes(f.o.id); if (first) { this.beaten.push(f.o.id); keepProgress(g); } sfx('level'); const n = this.beaten.length; g.hud.banner(`${g.players.map(p => p.name).join(' and ')} ${g.solo ? 'wins' : 'win'}!`, n >= EVERYBODY.length ? '🏆 CHAMPION OF EVERYTHING!' : first ? `${f.o.name} is beaten! ${n} of ${EVERYBODY.length}` : `${f.o.name} is beaten!`, 3); for (let i = 0; i < 5; i++) g.after(i * 0.3, () => { sfx('firework'); g.fx.burst(R.x - 4 + i * 2, 3, R.z, { n: 40, colors: PARTY, speed: 5, up: 3, grav: 4, life: 1.3 }); });
  }
  tick(dt) {
    const { game: g, ring: R, fight: f } = this;
    if (f) for (const e of [...g.players, ...g.enemies]) { const x = Math.max(R.x - ROPES.x, Math.min(R.x + ROPES.x, e.x)), z = Math.max(R.z - ROPES.z, Math.min(R.z + ROPES.z, e.z)); if (x !== e.x || z !== e.z) { e.x = x; e.z = z; } }                        // nobody leaves the ring
    this.tub.tick(dt);
    for (const o of this.folk) {
      o.t += dt; o.talk -= dt; o.joy -= dt; const { p, root } = o, near = !o.crowd && !o.sit && g.players.reduce((a, b) => (Math.hypot(b.x - o.x, b.z - o.z) < Math.hypot(a.x - o.x, a.z - o.z) ? b : a)), look = near && Math.hypot(near.x - o.x, near.z - o.z) < 4 ? Math.atan2(near.x - o.x, near.z - o.z) : o.face; o.angle = turnTo(o.angle, look, dt * 5); const s = Math.sin(o.t * 2.2), hop = o.joy > 0 || (o.crowd && f?.on) ? Math.abs(Math.sin(o.t * (o.joy > 0 ? 9 : 5))) * (o.joy > 0 ? 0.35 : 0.14) : 0;
      root.position.y = o.y + hop; root.rotation.set(-0.22, o.angle, 0); if (p.head) p.head.rotation.x = o.talk > 0 ? Math.sin(o.t * 13) * 0.1 - 0.05 : s * 0.03; if (o.sit && p.legL) p.legL.rotation.x = p.legR.rotation.x = -1.4; if (p.armL && p.armR) { const up = o.joy > 0 || (o.crowd && f?.on); p.armL.rotation.x = up ? -2.6 + Math.sin(o.t * 9) * 0.3 : s * 0.05; p.armR.rotation.x = up ? -2.6 - Math.sin(o.t * 9) * 0.3 : -0.2; }
    }
  }
  goal() { return this.fight ? `🥊 ${this.fight.o.name}` : `🏰 100%! Everything is found!   ·   🥊 ${this.beaten.length} of ${EVERYBODY.length}`; }
}
