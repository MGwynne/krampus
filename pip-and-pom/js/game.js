// ---------------------------------------------------------------------------
// game.js: the main loop, and the rules that join everything together.
//
// There is ONE world with ONE list of enemies, chests and doors. Two cameras look at it,
// one for each elf (or one camera, when playing alone). game.state is always one of:
//   title, playing, cards (level-up), paused, fallen (everybody is down),
//   ending (a film, see ending.js, darkfilm.js and finalfilm.js), victory, workshop (see workshop.js)
//
// Floors 1 to 5 are the story. Floors 6 to 8 are the Tanglewood, behind the dark door (dark.js).
//
// step() runs the rules, draw() draws the picture.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { MODES, MODE_ORDER, FRIEND, HEROES, ITEMS, OUTFITS, COSTUMES, OUTFIT_ORDER, AGAIN_ORDER, AGAIN_GIFTS, DARK_ORDER, GLITCH_ORDER, GHOST_ORDER, SPAIN_ORDER, MINIONS, SPELLS, UPGRADES, ROOM_CHEST_CHANCE, HEART_DROP, ROOM_CLEAR_HEAL, STAR_XP, USUAL, SPARE, xpFor } from './config.js';
import { growth, JINGLE } from '../../game/js/stronger.js';
import { TWISTS, newTwist, tell } from '../../game/js/twists.js';
import { clock } from '../../game/js/progress.js';
import { cast, showTeam } from './team.js';
import { FLOORS, MAIN, GLITCH, SPAIN } from './floors.js';
import { World } from './world.js';
import { Player, newStats } from './player.js';
import { Enemy, KINDS } from './enemies.js';
import { Boss } from './bosses.js';
import { Items } from './items.js';
import { makePuzzle } from './puzzles.js';
import { Effects } from './build.js';
import { chest, thing, person } from './models.js';
import { HUD } from './hud.js';
import { addDoor, addTile, addFlag, addLanterns, Hazards } from './dark.js';
import { ANIMALS, LOOT, WEAPONS } from './parts.js';
import { petDesign, weaponModel } from './makers.js';
import { detail } from '../../game/js/models.js';
import { CATS, Pet, WANTS } from './pet.js';
import { Eyes, drawMap } from '../../game/js/eyes.js';
import { Monster, MyBoss, isDesign } from './monsters.js';
import { makeFloor, spots, noPuzzle } from './custom.js';
import { heroStats, keepStats } from './weapons.js';
import { Input, ACTIONS, LABELS } from './input.js';
import { calendar, GAMES, progress, isOpen, keepProgress, loadProgress, showGames, takeOf, winStep } from './extras.js';
import { Tally } from './stats.js';
import { ALL, busy, early, need, part, quietly, whenReady } from './later.js';
import { countFound, dailyCopy, ICONS, keepCopy, percent, rescue, showCheats, showProgress, spare } from './safe.js';
import { get, json, put } from './store.js';
import { goldenOnes } from './golden.js';
import { give, LASTING, loadSave, mark, newElves, newRun, readBeaten, refresh, REWARDS, TIMES, writeBeaten, writeSave } from './keep.js';
import { inside, pick } from '../../game/js/actor.js';
import { sfx, music, tickMusic, unlock, toggleMute, muted, loadVoices, say, VOICES } from './audio.js';

const $ = id => document.getElementById(id), COUNT = 'pip-and-pom-players', MODE = 'pip-and-pom-mode', VIEW = 'pip-and-pom-view-', GHOST = 'pip-and-pom-ghost', FINE = 'pip-and-pom-fine', LAST = GLITCH - 1, END = SPAIN - 1, OLE = FLOORS.length - 1, SCREENS = ['title', 'controls', 'pause', 'fallen', 'victory', 'workshop', 'team', 'games', 'album', 'progress', 'cheat', 'control', 'words', 'ready', 'sure', 'advent'];
// One player and two players each have their own saved game.
const recall = (key, or) => get(key) ?? or, keep = put;
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);

export class Game {
  constructor() {
    const r = this.renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.12;
    this.scene = new T.Scene(); this.cameras = [0, 1].map(() => new T.PerspectiveCamera(32, 1, 1, 90)); this.looks = [new T.Vector3(), new T.Vector3()];
    this.sky = new T.HemisphereLight(0xffffff, 0x888888, 1.9); this.sun = new T.DirectionalLight(0xffffff, 2.3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.04; Object.assign(this.sun.shadow.camera, { left: -13, right: 13, top: 14, bottom: -14, near: 1, far: 50 }); this.scene.add(this.sky, this.sun, this.sun.target);
    this.eyes = [0, 1].map(() => new Eyes(this.scene)); this.eyesOn = [0, 1].map(i => recall(VIEW + i, '') === 'eyes'); this.players = []; this.enemies = []; this.things = []; this.pickups = []; this.timers = []; this.extras = []; this.dangers = []; this.friends = []; this.pets = []; this.lanterns = []; this.goalOf = [null, null]; this.clock = 0; this.stage = ''; this.beaten = readBeaten(); this.ghosts = recall(GHOST, '') === 'on'; this.modeName = recall(MODE, 'normal'); if (!this.canPlay(this.modeName)) this.modeName = 'normal'; this.state = 'title'; this.size = { w: 1, h: 1 }; this.quality = Math.min(devicePixelRatio || 1, 2);
    this.count = 2; if (get(COUNT) === '1') this.count = 1;
    this.tally = new Tally(this); this.alone = null; this.input = new Input(); this.hud = new HUD(this); this.items = new Items(this); this.fx = new Effects(this.scene, this.hud.halves.map(q => q.floats), () => this.players);
    this.live = this.workshop = null; this.bindMenus(); addEventListener('resize', () => this.resize()); this.input.solo = this.solo; document.body.classList.toggle('solo', this.solo); this.resize(); this.title();
  }
  // A level from the Workshop is as hard as you make it, so the modes do nothing there.
  get twist() { return TWISTS[this.twistName]; }
  get mode() { const m = this.level, t = this.twist; return t ? { ...m, hp: m.hp * (t.hp || 1), damage: m.damage * (t.damage || 1), speed: m.speed * (t.speed || 1), xp: (m.xp || 1) * (t.xp || 1), extra: Math.min(4, m.extra + (t.extra || 0)) } : m; }
  get level() { return this.extra ? this.extra.level() : this.mine ? { ...MODES.normal, getUps: this.mine.level.getUps } : this.over ? this.stronger() : MODES[this.modeName]; }
  // Play again with the levels you have, and the baddies have been training as well: more of them, tougher, and worth more stars.
  stronger() { const m = MODES[this.modeName], g = growth(this.over); return { ...m, hp: m.hp * g.health, damage: m.damage * g.damage, xp: g.xp, boss: m.boss * g.pace, extra: Math.min(4, m.extra + g.extra) }; }
  overFor(i) { const again = i < MAIN ? this.won || i < (this.best || 0) : i >= SPAIN ? this.spainWon || i - SPAIN + 1 < (this.spainBest || 0) : i >= GLITCH ? this.glitchWon || i - GLITCH + 1 < (this.glitchBest || 0) : this.darkWon || i - MAIN + 1 < (this.darkBest || 0); return Math.max(0, Math.min(...this.stats.map(s => s.level)) - USUAL[i] - (again ? 0 : SPARE)); }
  canPlay(m) { return !!MODES[m] && (m !== 'extreme' || this.beaten.includes('hard') || this.beaten.includes('extreme')); }       // extreme opens after finishing on hard
  setMode(m) { if (!this.canPlay(m)) { sfx('no'); $('mode-text').textContent = 'Finish the game on Hard to open Extreme!'; return; } this.modeName = m; keep(MODE, m); this.showModes(); }
  showModes() { $('modes').replaceChildren(...MODE_ORDER.map(m => { const b = document.createElement('button'), ok = this.canPlay(m); b.dataset.mode = m; b.innerHTML = `<b>${ok ? MODES[m].icon : '🔒'}</b>${MODES[m].name}`; b.classList.toggle('chosen', m === this.modeName); b.classList.toggle('locked', !ok); b.onclick = () => { unlock(); sfx('menu'); this.setMode(m); }; return b; })); $('mode-text').textContent = this.mode.text; }
  get solo() { return this.count === 1; }
  fresh() { return this.sandbox ? Array.from({ length: this.count }, newStats) : newElves(this.count); }
  // Two elves, and one of them runs on code? Then the other one gets the whole screen and all the keys.
  setAlone(i) { this.alone = i; this.input.only = i ?? (this.solo ? 0 : null); document.body.classList.toggle('solo', this.solo || i !== null); document.body.classList.toggle('alone1', i === 1); }
  setCount(n, then = () => this.title()) { this.count = n; this.input.solo = n === 1; keep(COUNT, n); document.body.classList.toggle('solo', n === 1); then(); }
  // A line on the floor, drawn by somebody's pen. The oldest dots go first.
  trail(x, z, color) {
    const MOST = 900; let d = this.dots; if (!d || !this.extras.includes(d)) { d = this.dots = new T.InstancedMesh(new T.CircleGeometry(0.11, 10).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false }), MOST); d.count = 0; d.next = 0; d.frustumCulled = false; this.extras.push(d); this.scene.add(d); }
    d.setMatrixAt(d.next, new T.Matrix4().makeTranslation(x, 0.035, z)); d.setColorAt(d.next, new T.Color(color)); d.next = (d.next + 1) % MOST; d.count = Math.max(d.count, d.next || MOST); d.instanceMatrix.needsUpdate = true; d.instanceColor.needsUpdate = true;
  }
  after(seconds, fn) { const { src } = this.tally; this.timers.push({ t: seconds, fn: src ? () => this.tally.as(src, fn) : fn }); }

  // -------------------------------------------------------------- the rules ---
  step(dt) {
    this.clock += dt;
    if (this.state === 'title') { this.world.update(dt); this.fx.update(dt); this.players.forEach(p => { p.moving = false; p.animate(dt); }); if (Math.random() < dt * 0.25) pick(this.players).cheer = 1; return; }
    if (this.ending && ['ending', 'victory', 'fallen', 'advent'].includes(this.state)) { this.ending.step(dt); return; } if (this.state === 'hack') { this.extra.think(dt); this.fx.update(dt); return; }
    if (!['playing', 'fallen', 'victory'].includes(this.state)) return;          // paused, or choosing a card: nothing moves
    this.dangers = this.dangers.filter(d => d.end > this.clock - 0.05);
    this.players.forEach((p, i) => { p.room = this.world.roomAt(p.x, p.z) || p.room; p.near = p.down ? null : this.nearest(p); p.petNear = this.petFor(p); if (this.state === 'playing' && !this.hud.menus[i]) p.update(dt); else { p.moving = false; if (this.state === 'victory') p.cheer = Math.max(p.cheer, 0.5); p.animate(dt); } });
    if (this.state !== 'victory') { this.stopped = Math.max(0, (this.stopped || 0) - dt); for (const e of [...this.enemies]) if (this.stopped > 0) { e.paint.update(dt); e.slide(dt); } else { this.tally.foe = e; e.update(dt); } this.tally.foe = null; for (const f of this.friends) f.update(dt); this.friends = this.friends.filter(f => !f.gone); this.keepPets(dt); if (this.state === 'playing' && !(this.stopped > 0)) this.hazards.update(dt); }
    else if (Math.random() < dt * 3) { const r = this.world.rooms.boss, c = pick([0xff4b5c, 0xffc93c, 0x4be07a, 0x4da6ff, 0xc05cff]); this.fx.burst(r.x + (Math.random() - 0.5) * 11, 3.5, r.z + (Math.random() - 0.5) * 7, { n: 26, colors: [c, 0xffffff], speed: 5, up: 3, grav: 4, life: 1.4 }); if (Math.random() < 0.3) sfx('firework'); }
    this.lanterns.forEach((l, i) => { const p = this.players[i]; l.position.set(p.x, 1.9, p.z + 0.5); const big = OUTFITS[p.outfit].light; l.distance = big || 9; l.intensity = (p.down ? 7 : big ? 32 : 15) + Math.sin(this.clock * 9 + i * 2) * 0.7; });
    this.spread(); this.items.update(dt); this.puzzle.update(dt); this.world.update(dt); this.fx.update(dt); this.stepPickups(dt);
    for (const t of this.things) t.tick?.(dt); this.things = this.things.filter(t => !t.gone);
    for (const t of [...this.timers]) if ((t.t -= dt) <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.fn(); }
    if (this.state !== 'playing') return; this.floorTime += dt; this.tally.step(dt);
    for (const p of this.players) { const r = p.room; if (!p.down && !r.awake && !r.cleared && p.x > r.x0 - 0.2 && p.x < r.x1 + 0.2 && p.z > r.z0 - 0.2 && p.z < r.z1 + 0.2) this.wake(r); }
    if ((this.goalWait = (this.goalWait || 0) - dt) <= 0) { this.goalWait = 0.25; this.goalOf = this.players.map(p => this.findGoal(p)); }
    this.levelCards(); this.extra?.tick(dt);
  }
  spread() {                                       // minions do not stand on top of each other
    const rooms = new Map(); for (const e of this.enemies) if (rooms.has(e.room)) rooms.get(e.room).push(e); else rooms.set(e.room, [e]);
    for (const L of rooms.values()) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], d = Math.hypot(a.x - b.x, a.z - b.z) || 0.01, over = a.radius + b.radius - d; if (over > 0) { const x = (a.x - b.x) / d * over / 2, z = (a.z - b.z) / d * over / 2; if (!a.isBoss) this.world.move(a, x, z); if (!b.isBoss) this.world.move(b, -x, -z); } }
  }
  stopTime(seconds) { this.stopped = seconds; this.hud.toastAll('⏳ Time stands still! Quick!', seconds); }
  // Who is hit by what the baddies do? The elves. Only when two robots fight, it is the other robot.
  targets(by) { return this.extra?.targets?.(by) || this.players; }
  strike(shape, damage, by) { if (this.stopped > 0) return; const was = this.tally.foe; this.tally.foe = [by.owner, by].find(q => q?.type) || null; for (const p of this.targets(by.owner || by)) if (!p.down && inside(shape, p.x, p.z)) (p.struck || p.hurt).call(p, damage, by.x, by.z, { snow: by.cfg?.snow }); this.tally.foe = was; }
  nearest(p) { let best = null, far = 99; for (const t of this.things) { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < (t.range || 1.5) && d < far && t.label(p)) { best = t; far = d; } } return best; }
  // Everybody who has a pet gets it at their side, on every floor.
  petOf(p) { return this.mine ? this.mine.designs.pets?.find(q => q.id === p.s.design.pet) : p.s.pet && CATS[p.i]; }
  // Tired of it? The wardrobe puts it away, and brings it back.
  callPet(p) { p.s.petAway = !p.s.petAway; const q = this.pets.find(q => q.owner === p); if (q) { this.pets = this.pets.filter(o => o !== q); q.leave(); this.fx.burst(q.x, 0.4, q.z, { n: 14, colors: [0xffffff, 0xffc93c], speed: 2 }); } sfx(p.s.petAway ? 'pop' : 'friend'); this.hud.toast(p.i, p.s.petAway ? `${this.petOf(p).name} is having a nap at home.` : `${this.petOf(p).name} is back!`, 3); }
  keepPets(dt) {
    for (const p of this.players) { const d = !p.s.petAway && this.petOf(p); if (d && !this.pets.some(q => q.owner === p)) this.pets.push(new Pet(this, p, d)); }
    for (const q of this.pets) q.update(dt);
  }
  // Can you stroke one? You have to look at it, and nobody may be fighting.
  petFor(p) { const m = p.mate; if (p.down || p.near || (m?.down && Math.hypot(m.x - p.x, m.z - p.z) < 1.8) || this.enemies.some(e => e.room === p.room && !['sleep', 'dying'].includes(e.state))) return null; return this.pets.find(q => { const a = Math.atan2(q.x - p.x, q.z - p.z) - p.angle; return Math.hypot(q.x - p.x, q.z - p.z) < 1.1 + q.size * 0.3 && Math.cos(a) > 0.45; }) || null; }
  addThing(t) { this.things.push(t); return t; }

  // ------------------------------------------------------- floors and rooms ---
  build(i, floor = FLOORS[i]) {
    this.clear(); this.floorIndex = i; this.floor = floor; this.haunted = this.ghosts && !this.extra && !this.mine && !!part('ghost'); document.body.classList.toggle('haunted', this.haunted); this.world = new World(floor, Math.abs(i) * 10 + 1); const t = this.world.theme; this.scene.add(this.world.group); this.scene.background = new T.Color(t.bg); this.scene.fog = new T.Fog(t.bg, 34, 62); this.sky.intensity = 1.9 * (t.light || 1); this.sun.intensity = 2.3 * (t.light || 1); this.sky.color.set(t.sky); this.sky.groundColor.set(t.earth); this.sun.color.set(t.sun);
    this.renderer.toneMappingExposure = 1.12; const at = this.world.mark('@'); this.players = this.stats.map((s, k) => { const p = new Player(this, k, s); p.x = at.x; p.z = at.z + (this.solo ? 0 : k ? 0.75 : -0.75); p.room = at.room; const way = Object.values(at.room.doors)[0]; if (this.eyesOn[k] && way) p.angle = Math.atan2(way.x - p.x, way.z - p.z); this.scene.add(p.root); p.animate(0); return p; }); this.players.forEach((p, k) => this.looks[k].set(p.x, 0, p.z)); if (t.dark) this.lanterns = addLanterns(this); if (this.haunted) part('ghost').night(this); this.hud.names();
  }
  clear() {
    this.setRetro(false); this.ending?.dispose(); this.ending = null; document.body.classList.remove('film');
    this.friends.forEach(f => f.leave()); this.friends = []; this.pets.forEach(q => q.leave()); this.pets = []; this.lanterns = []; this.fx.clear(); this.items.clear(); if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); } this.boss?.aura && this.scene.remove(this.boss.aura); this.boss?.ride && this.scene.remove(this.boss.ride);
    for (const o of [...this.players.map(p => p.root), ...this.enemies.map(e => e.root), ...this.pickups.map(p => p.obj), ...this.extras]) this.scene.remove(o);
    this.enemies = []; this.things = []; this.pickups = []; this.timers = []; this.extras = []; this.dangers = []; this.stopped = 0; document.body.classList.remove('stopped'); this.boss = null; this.exit = null; this.goalOf = [null, null]; this.hud.close(0); this.hud.close(1); this.hud.clear();
  }
  // Play again, and the cat is waiting on floor 2. A weapon or a spell to find on floors 1, 3 and 5: the next three every time you play again.
  treat(i) { if (this.won && i === 1 && this.stats.some(s => !s.pet)) return ['pet']; if (this.won && i === 3 && this.stats.some(s => !s.spells.includes('giant'))) return this.stats.every(s => s.pet) ? ['spell:giant'] : ['pet']; return this.won && i < MAIN && i % 2 === 0 ? [`gift:${Math.min(AGAIN_GIFTS.length - 1, (Math.max(1, this.round || 1) - 1) * 3 + i / 2)}`] : []; }
  // Play again, and every floor has a surprise.
  surprise(i) { return this.manual || this.ghosts || i >= SPAIN ? null : (i < MAIN ? this.won : i < GLITCH ? this.darkWon : this.glitchWon) ? newTwist(this.twistName) : null; }
  startFloor(i, stage = '', over = this.overFor(i), twist = this.surprise(i)) {
    const miss = [i >= SPAIN ? 'spain' : i >= GLITCH && 'glitch', this.ghosts && 'ghost'].filter(id => id && !part(id)); if (miss.length) { this.state = 'loading'; whenReady(miss, () => this.startFloor(i, stage, over, twist), () => { this.sorry(); this.title(); }); return; }
    this.endExtra();    this.over = over; this.twistName = TWISTS[twist] ? twist : null; this.floorTime = 0;     this.stage = i === LAST ? stage : ''; const rank = MODE_ORDER.indexOf(this.modeName); this.easiest = i === 0 ? rank : Math.min(this.easiest ?? rank, rank);         // the easiest mode used since floor 1 is the one you finish on
    this.stats.forEach(s => { s.health = s.maxHealth + (s.outfit === 'ginger' ? OUTFITS.ginger.health : 0); }); this.pending = [0, 0]; this.getUps = this.mode.getUps; this.build(i); this.save(); this.state = 'playing'; this.tally.begin('floor', i); this.screen(null); document.body.classList.add('in-game'); this.input.letGo();
    this.hazards = new Hazards(this); this.music = this.haunted ? 'ghost' : this.floor.spanish ? 'spain' : this.floor.glitch ? 'glitch' : this.floor.dark ? 'dark' : 'dungeon'; if (this.floor.theme === 'arcade') { this.setRetro(true); this.after(2.6, () => { this.setRetro(false); sfx('coin'); }); }
    if (!this.stage) for (const room of Object.values(this.world.rooms)) for (const m of room.marks) { if (this.floor.minions[m.ch]) this.addEnemy(this.floor.minions[m.ch], m.x, m.z, room); if (m.ch === 'X') { this.boss = this.spook(new Boss(this, this.floor.boss, m.x, m.z, room)); this.enemies.push(this.boss); this.scene.add(this.boss.root); } if (m.ch === 'G') this.addChest(m, [`item:${this.floor.gift}`, ...this.treat(i)]); if (m.ch === 'Y') addDoor(this, m); if (m.ch === 'Z' && this.glitchOpen) addTile(this, m); if (m.ch === 'F' && !this.floor.spanish) addFlag(this, m); }
    if (!this.stage && this.mode.extra) for (const room of Object.values(this.world.rooms)) if (!room.boss && this.enemies.some(e => e.room === room)) for (let k = 0; k < this.mode.extra; k++) { const [a, c] = [[-3, 2.5], [3, -2.5], [3, 2.5], [-3, -2.5]][k], at = this.world.freeSpot(room.x + a, room.z + c, 0.45); this.addEnemy(pick(Object.values(this.floor.minions)), at.x, at.z, room); }
    if (i === MAIN - 1) { early(['ending']); loadVoices(['santa-5']); } if (i === LAST) { early(['dark', 'final']); loadVoices(['krampus-7']); } if (i >= SPAIN || (this.spainOpen && this.world.mark('F'))) early(['spain', 'skit']); else if (i >= GLITCH || (this.glitchOpen && this.world.mark('Z'))) early(['glitch', 'skit']); this.puzzle = makePuzzle(this); if (this.stage) { this.puzzle.solved = true; for (const d of this.world.doors) this.world.setDoor(d, true); for (const r of Object.values(this.world.rooms)) r.cleared = true; this.startKrampus(); return; } for (const r of Object.values(this.world.rooms)) if (!this.enemies.some(e => e.room === r)) this.clearRoom(r, true);
    music(this.music); this.hud.banner(i < MAIN ? `Floor ${i + 1}` : this.floor.name, i < MAIN ? this.floor.name : i >= SPAIN ? `Piso ${i - SPAIN + 1} de ${FLOORS.length - SPAIN}|Floor ${i - SPAIN + 1} of ${FLOORS.length - SPAIN}` : i >= GLITCH ? `Glitch floor ${i - GLITCH + 1} of ${SPAIN - GLITCH}` : `Dark floor ${i - MAIN + 1} of ${GLITCH - MAIN}`); if (this.world.mark('Z') && this.glitchOpen && !this.glitchFound) this.after(this.over ? 13 : 8.5, () => { sfx('bzzt'); this.hud.toastAll('Bzzt! ...Is the floor broken?', 4.5); }); this.after(2.8, () => this.hud.toastAll(this.twist ? tell(this.twist) : this.haunted ? part('ghost').TIPS[i % 5] : this.floor.intro, this.haunted ? 6 : 4.5)); if (this.over) this.after(7.6, () => { sfx('drum1'); this.hud.toastAll('💪 You are strong now, so the baddies have been training too! They give you more stars.', 5); }); if (this.world.mark('F') && this.spainOpen && !this.spainFound) this.after(this.over ? 13 : 8.5, () => { sfx('drum1'); this.after(0.2, () => sfx('drum2')); this.hud.toastAll('🎵 ...Is that a guitar?', 4.5); }); if (this.world.mark('Y') && !this.found) this.after(this.over ? 13 : 8.5, () => { sfx('whisper'); this.hud.toastAll('Brrr... did you hear whispering?', 4.5); }); $('fade').classList.remove('go'); void $('fade').offsetWidth; $('fade').classList.add('go');
  }
  // A level from the Workshop. It never touches the saved game.
  // When you play all the levels, the elves take what they won into the next one (mine.stats).
  playMine(mine) {
    this.endExtra(); this.mine = mine; this.twistName = null; this.shared = {}; this.stage = ''; this.stats = mine.designs.heroes.slice(0, this.count).map((d, i) => (mine.stats?.length === this.count ? keepStats(d, mine.stats[i]) : heroStats(d))); this.stats.forEach(s => { s.health = s.maxHealth; }); const bots = this.stats.map(s => !!s.design.code?.on); this.setAlone(this.count === 2 && bots[0] !== bots[1] ? bots.indexOf(false) : null); this.live.reset(); this.coded = [...this.stats.map(s => s.design), ...mine.designs.monsters.filter(m => mine.level.rooms.some(r => r.monsters[m.id] > 0)), mine.designs.bosses.find(b => b.id === mine.level.boss), ...this.stats.map(s => mine.designs.pets?.find(q => q.id === s.design.pet))].some(d => d?.code?.on); this.pending = [...(mine.pending || [0, 0])]; this.getUps = mine.level.getUps; this.build(-1, makeFloor(mine.level, mine.designs)); this.state = 'playing'; this.screen(null); document.body.classList.add('in-game'); this.input.letGo();
    this.hazards = new Hazards(this); this.puzzle = noPuzzle; this.music = this.floor.dark ? 'dark' : 'dungeon'; const { rooms } = this.world, X = this.world.mark('X'); this.boss = this.floor.boss.ready ? new Boss(this, this.floor.boss.ready, X.x, X.z, X.room) : new MyBoss(this, this.floor.boss, X.x, X.z, X.room); this.enemies.push(this.boss); this.scene.add(this.boss.root);
    for (const [id, def] of Object.entries(this.floor.rooms)) { const room = rooms[id]; spots(this.world, room, def.monsters.length, def).forEach((s, k) => this.addEnemy(def.monsters[k], s.x, s.z, room)); room.prize = def.prize; const h = room.marks.find(m => m.ch === 'h'); if (def.chest === 'trick') this.addChest(h, [], false, false, () => { this.after(0.3, () => { const e = this.addEnemy('giftHop', h.x, h.z + 0.6, room); e.set('walk'); sfx('bark'); this.hud.toastAll('It was a trick! Look out!'); }); }); else if (LOOT[def.chest]) this.addChest(h, LOOT[def.chest]); }
    for (const r of Object.values(rooms)) if (!this.enemies.some(e => e.room === r)) { this.clearRoom(r, true); this.givePrize(r); }
    this.began = this.clock; this.tally.begin('game', 'workshop', this.floor.name); music(this.music); this.hud.banner(mine.run ? `${mine.run.at + 1}. ${this.floor.name}` : this.floor.name, `with ${this.players.map(p => p.name).join(' and ')}`); this.after(2.8, () => this.hud.toastAll(this.floor.intro, 4.5)); if (this.alone !== null) this.after(7.5, () => this.hud.toast(this.alone, `You are ${this.players[this.alone].name}. 🤖 ${this.players[1 - this.alone].name} runs on code!`, 4)); this.whiteOut();
  }
  givePrize(r) { const what = LOOT[r.prize], k = r.marks.find(m => m.ch === 'k'); if (what && k) this.after(0.5, () => this.addChest(k, what, true)); }
  // One of the games from extras.js. The saved game stays as it is.
  // First its little film (unless you only try again), then the game.
  // Everything is found, all 100%? Then the house is a castle: see santahome.js.
  get hundred() { return this.everything || !!progress.found.castle ||          // once it is a castle, it stays one, whatever is new in the game
    percent(this.counted || [['', '', 0, 1]]) === 100; }
  startExtra(id, at, film = true) { const siege = film && id === 'castle' && !this.quick; const big = id === 'house' && this.hundred; whenReady([id, ...(film ? ['skit'] : []), ...(id === 'brothers' ? ['glitch', 'spain'] : []), ...(big ? ['home', 'glitch', 'spain', 'ghost', 'shop', 'robots'] : []), ...(siege || id === 'catapult' ? ['catapult', 'skit', 'castle'] : [])], () => { const go = () => { this.openExtra(siege ? 'catapult' : id, at); if (film) this.getReady(siege ? 'catapult' : id); }; if (film && (id !== 'house' || this.newHouse())) this.skit(big ? 'santa-home' : id, go); else go(); }, () => this.sorry()); }
  // After a film the game waits for you: whoever is still tapping to skip the film does not miss the start.
  getReady(id) {
    if (this.quick || id === 'house' || !['playing', 'ending'].includes(this.state) || (id !== 'brothers' && this.hud.menus.some(Boolean))) return; const o = id === 'catapult' ? { icon: '🎯', name: 'Open the gate!', text: 'Aim the catapult, and hit the gate' } : GAMES[id];
    $('ready-icon').textContent = o.icon; $('ready-name').textContent = o.name; $('ready-text').textContent = o.text; this.before = this.state; this.state = 'paused'; this.screen('ready');
  }
  newHouse() { const n = this.round || 0, first = (progress.seen[this.hundred ? 'santa-home' : 'house'] || 0) <= n; return first || this.take !== undefined; }          // the house has a new film after every win
  // Small hands skip films by mistake. So everything stops, and we ask. Going on is the button that is easy to press.
  askSkip() {
    if (!document.body.classList.contains('film')) { this.ending?.skip(); return; }           // the sleigh and the catapult: this is a pause
    if (this.state !== 'ending') return; this.before = 'ending'; this.state = 'paused'; this.areYouSure("There's new content in this film!", '▶ Keep watching', 'Skip it', () => { this.pause(false); this.ending?.skip(); });
  }
  areYouSure(text, no, yes, fn) { $('sure-text').textContent = text; $('btn-no').textContent = no; $('btn-yes').textContent = yes; this.ifSure = fn; this.screen('sure'); }
  skit(id, then, more) {
    if (this.quick) { then(); return; } whenReady(['skit', ...(id.startsWith('ghost') ? ['ghost'] : [])], () => { this.hud.close(0); this.hud.close(1); this.hud.clear(); this.input.letGo(); this.screen(null); this.ending?.dispose(); document.body.classList.remove('riding'); this.filming = true; this.ending = new (part('skit'))(this, id, takeOf(this, id), then, more); this.filming = false; this.state = 'ending'; document.body.classList.add('film'); this.whiteOut(); }, then);
  }
  // The glitch world: open once Krampus is beaten.
  get glitchOpen() { return !!this.darkWon; }
  enterGlitch() { this.glitchFound = true; this.save(GLITCH); whenReady(['glitch', 'skit'], () => this.skit('glitch-in', () => this.startFloor(GLITCH)), () => this.sorry()); }
  // The Spanish world: open once Christmas is saved. Behind the flag on floor 3.
  get spainOpen() { return !!this.won; }
  enterSpain() { this.spainFound = true; this.save(SPAIN); whenReady(['spain', 'skit'], () => this.skit('es-in', () => this.startFloor(SPAIN)), () => this.sorry()); }
  // Doña Medianoche is beaten, and it is the new year. Everybody gets a sombrero.
  finishSpain() { if (this.award('spain')) this.gotSombrero = true; this.spainWon = true; this.stage = ''; this.finished(); this.save(this.won ? 0 : this.homeFloor()); this.skit('es-end', () => this.win()); }
  // What a message is in Spanish, and in small letters in English while it is still new. See words.js.
  get spanish() { return !!this.floor?.spanish && !this.mine && !this.extra; }
  words(t) { t = String(t ?? ''); const S = this.spanish && part('spain'); if (S) t = S.es(t); if (!t.includes('|')) return [t]; const [es, en] = t.split('|'); return [es, !S || S.fresh(en) ? en : '']; }
  openWords() { const from = this.open; whenReady(['spain'], () => { this.wordsFrom = from; this.screen('words'); part('spain').showWords(this); this.focus(0); }, () => this.sorry()); }
  // Everything in big square pixels, like a very old game.
  setRetro(on) { if (!!this.retro === on) return; this.retro = on; document.body.classList.toggle('retro', on); this.resize(); }
  // Something won in an extra game goes into the saved game.
  patchSave(fn) { this.extraStats?.forEach(fn); if (this.sandbox) return; const s = loadSave(this.count); if (!s) return; s.stats.forEach(fn); writeSave(this.count, s); }
  // Something was won. It is written down as a milestone, and what it is worth goes to everybody (or per: a list for each elf).
  // Everything that is won for good comes through here, or out of a chest (promise). True if somebody got something new.
  award(id, per = this.stats.map(() => REWARDS[id] || [])) {
    let fresh = false; const hand = L => L.forEach((s, i) => per[i].forEach(g => { if (give(s, g)) fresh = true; })); hand(this.stats); if (this.extra) hand(this.extraStats); if (this.sandbox || this.mine) return fresh;
    mark(this.count, this.run, id, per); if (this.extra) { const s = loadSave(this.count) || { floor: 0, stage: '', run: this.run, stats: this.extraStats }; hand(s.stats); writeSave(this.count, s); } return fresh;
  }
  // It came out of a chest and lies on the floor. It is yours already, even if the game is closed before you pick it up.
  promise(i, gift) { if (!this.extra && !this.mine && !this.sandbox && LASTING.includes(gift.split(':')[0])) mark(this.count, this.run, `chest:${this.floorIndex + 1}:${gift}`, [0, 1].map(k => (k === i ? [gift] : []))); }
  openExtra(id, at) {
    const from = this.extra ? this.extraStats : this.stats; this.endExtra(); this.setAlone(null); this.mine = null; this.twistName = null; this.over = 0; this.stage = ''; this.stats = this.extraStats = from; this.extra = new (part(id === 'house' && this.hundred && part('home') ? 'home' : id))(this, id); document.body.classList.add('extra'); this.extra.start(at); this.tally.begin('game', id, at ?? this.extra.at ?? '');
  }
  endExtra() { const x = this.extra; if (!x) return; if (!x.tape) this.tally.stop(); this.extra = null; x.leave(); this.stats = this.extraStats; document.body.classList.remove('extra'); }
  // The camera: see photos.js. It comes out of the chest of the first boss you beat, and it stays on this device.
  get camera() { return !!progress.found.camera; }
  findCamera() { if (this.camera) return; progress.found.camera = true; keepProgress(this); early(['photos']); sfx('outfit'); this.after(1.2, () => this.hud.toastAll(`📷 You found a CAMERA! Press ${this.solo ? this.input.name(0, 'photo') : `${this.input.name(0, 'photo')} or ${this.input.name(1, 'photo')}`} (or tap 📷) and take pictures of the baddies!`, 8)); }
  photo(p) {
    if (!this.camera) return; if (!this.eyesOn[p.i]) { this.switchView(p.i); this.applyView(); if (p.first) this.hud.toast(p.i, '📷 Turn to face somebody, then press the camera again!', 4); } else if (part('photos')) part('photos').snap(this, p.i); else need(['photos']).catch(() => this.sorry());
  }
  openBook() { const from = this.open; whenReady(['photos', 'glitch', 'spain'], () => { this.bookFrom = from; this.screen('album'); part('photos').showBook(this); this.focus(0); }, () => this.sorry()); }
  openGames() { this.title(); showGames(this); this.screen('games'); }
  winExtra(title, story, text) { if (this.state === 'victory') return; this.tally.end('won'); this.state = 'victory'; this.hud.close(0); this.hud.close(1); music('victory'); $('btn-next').hidden = true; $('win-title').innerHTML = title; $('win-story').textContent = story; $('win-text').textContent = text; $('win-secret').hidden = true; this.screen('victory'); }
  // Robot Wars: see robots.js. It is an extra game that belongs to the Workshop.
  playRobots(pair = null) { const { workshop: W } = this; if (!pair) { W.save(); W.store(); } const from = this.extra ? this.extraStats : this.stats; this.endExtra(); this.twistName = null; this.over = 0; this.stage = ''; this.mine = { robots: true, pair, designs: W.ready(), level: { cards: 'no', getUps: 2 } }; this.stats = this.extraStats = from; this.extra = new (part('robots').Match)(this, 'robots'); this.extra.start(); }
  get outside() { return this.extra && !this.mine; }                                    // one of the games from "More games"
  again() { if (this.mine?.robots) this.playRobots(); else if (this.extra) this.startExtra(this.extra.id, this.extra.at, false); else if (this.mine) this.playMine(this.mine); else this.startFloor(this.floorIndex, this.stage, this.over, this.twistName); }
  // Other heroes, costumes or code, without going back to the Workshop.
  openTeam() { this.teamFrom = this.open; const next = this.state === 'victory' && this.mine?.run && !$('btn-next').hidden; $('team-next').hidden = !next; $('team-next').textContent = $('btn-next').textContent; const bots = this.mine ? this.mine.robots : this.workshop.tab === 'robots'; $('team-title').textContent = bots ? 'Who fights?' : 'Who plays?'; $('team-play').textContent = bots ? '🥊 Fight!' : this.mine ? '▶ Start again' : '▶ Play!'; if (bots) part('robots').showCorners(this.workshop); else showTeam(this.workshop); this.screen('team'); this.focus(this.buttons().findIndex(b => b.id === 'team-play')); }
  teamDone(next) { const { workshop: W } = this; if (!this.mine) { if (W.tab === 'robots') this.playRobots(); else W.play(); return; } if (this.mine.robots) { this.playRobots(); return; } this.mine = { ...this.mine, designs: { ...this.mine.designs, heroes: cast(W.designs) } }; if (next) this.nextMine(); else this.again(); }
  teamBack() { this.screen(this.teamFrom || 'workshop'); if (this.open === 'workshop') this.workshop.show(); }
  // The Workshop is not downloaded before somebody wants it.
  openWorkshop() { this.withShop(() => this.showWorkshop()); }
  withShop(go, more = []) { whenReady(['shop', 'live', 'glitch', 'spain', 'robots', ...more], () => { this.live ??= new (part('live'))(this); this.workshop ??= new (part('shop'))(this); go(); }, () => this.sorry()); }
  // All your numbers as charts: see control.js. The robot lab in there needs the Workshop too.
  openControl(from = 'title', tab = '') { this.withShop(() => { this.tally.save(); if (from === 'workshop') this.workshop.save(); part('control').showControl(this, from, tab); this.focus(0); }, ['control']); }
  sorry() { sfx('no'); $('sorry').classList.remove('hidden'); setTimeout(() => $('sorry').classList.add('hidden'), 5000); }
  showWorkshop() { this.endExtra(); this.setAlone(null); if (this.mine?.run) this.workshop.tab = 'games'; this.mine = null; this.clear(); this.world = null; this.players = []; this.state = 'workshop'; document.body.classList.remove('in-game'); music('title'); this.workshop.open(); }
  // Save in the middle of a floor: when you get something important, and when the page is closed or reloaded.
  saveNow() { this.tally.save(); if (['playing', 'paused', 'cards', 'fallen'].includes(this.state) && !this.ending) this.save(); }
  save(floor = this.floorIndex) { if (this.mine || this.extra) return; this.best = Math.max(this.best || 0, Math.min(MAIN - 1, floor < MAIN ? floor : 0)); this.darkBest = Math.max(this.darkBest || 0, floor < GLITCH ? floor - MAIN + 1 : 0); this.glitchBest = Math.max(this.glitchBest || 0, floor < SPAIN ? floor - GLITCH + 1 : 0); this.spainBest = Math.max(this.spainBest || 0, floor - SPAIN + 1); const w = writeSave(this.count, { run: this.run, floor, best: this.best, won: !!this.won, round: this.round, darkBest: this.darkBest, darkWon: !!this.darkWon, found: !!this.found, glitchBest: this.glitchBest, glitchWon: !!this.glitchWon, glitchFound: !!this.glitchFound, spainBest: this.spainBest, spainWon: !!this.spainWon, spainFound: !!this.spainFound, easiest: this.easiest, stage: this.stage, over: this.over, twist: this.twistName, owed: [0, 1].map(i => (this.pending?.[i] || 0) + (this.state === 'cards' && this.hud.menus[i] ? 1 : 0)), stats: this.stats }); spare(); for (const k of ['won', 'round', 'best', 'darkBest', 'darkWon', 'found', 'glitchBest', 'glitchWon', 'glitchFound', 'spainBest', 'spainWon', 'spainFound']) if (w.save[k] !== undefined) this[k] = w.save[k]; refresh(this.stats, w.save, this.pickups); if (!w.ok) { if (!this.sandbox && !this.warned) { this.warned = true; this.after(6, () => this.hud.toastAll('⚠️ This device is not saving your game! It may be full, or a private window.', 6)); } } }
  wake(room) {
    room.awake = true; for (const e of this.enemies) if (e.room === room && e.state === 'sleep') { if (e.isBoss) e.start(); else e.set('walk'); }
    if (room.boss && this.boss) { music('boss'); sfx('intro'); this.hud.banner(this.boss.name, this.boss.type === 'krampus' && !this.mine ? 'Now it is really him!' : this.floor.bossLine); this.wantsCat(); }
  }
  // "What a cute cat! I want it!" Then the cat says what it thinks of that, and the fight begins.
  wantsCat() {
    const b = this.boss, o = b && WANTS[b.type], told = this.toldCat ??= new Set(); if (this.mine || this.extra || !o || told.has(b.type) || !this.players.some(p => !p.s.petAway && this.petOf(p))) return; told.add(b.type); b.pause = 7.6; b.act2 = '';
    const still = () => b.state === 'fight' && this.boss === b; this.after(0.6, () => { if (!still()) return; if (o.voice) say(o.voice); else sfx('bzzt'); this.hud.toastAll(o.lines[0], 3); }); this.after(3.6, () => { if (still()) this.hud.toastAll(o.lines[1], 3.2); });
    this.after(6.4, () => { if (!still()) return; sfx('meow'); for (const q of this.pets) { q.jump = 0.25; this.fx.text(q.x, q.tall + 0.5, q.z, 'HISSSS!', 'hurt'); } });
  }
  clearRoom(room, quiet = false) {
    room.cleared = true; let moved = false; for (const d of Object.values(room.doors)) if (!d.lock || this.puzzle.solved) moved = this.world.setDoor(d, true) || moved;
    if (quiet) return; if (moved) sfx('door'); this.hud.toastAll('Hooray! Room clear!'); this.players.forEach(p => p.heal(ROOM_CLEAR_HEAL * this.mode.clearHeal));
    if (this.extra) { this.extra.roomClear(room); return; } if (this.mine) { this.givePrize(room); return; } const k = room.marks.find(m => m.ch === 'k'); if (k && Math.random() < ROOM_CHEST_CHANCE) this.after(0.5, () => this.addChest(k, [pick(['heart', 'star', 'item'])], true));
  }
  puzzleSolved() {
    const d = this.puzzle.door; if (d.a.cleared) { this.world.setDoor(d, true); sfx('door'); } this.hud.banner('You did it!', this.floor.puzzle.done); this.players.forEach(p => { p.cheer = 1; });
    const m = this.world.mark('C'); if (m) this.addChest(m, this.floor.puzzlePrize === 'items' ? ['item', 'star'] : [`outfit:${this.floor.puzzlePrize}`, ...(this.floor.dark ? ['item'] : [])], true, true);
  }
  // Ghost mode (ghost.js). It is only a way to play: the saved game is the same one, and the button on the title page turns it on and off.
  spook(e) { if (this.haunted) part('ghost').haunt(this, e); return e; }
  setGhosts(on) { this.ghosts = on; keep(GHOST, on ? 'on' : ''); sfx(on ? 'whisper' : 'bells'); this.title(); }
  addEnemy(type, x, z, room) { if (type.ready) type = type.ready; const e = isDesign(type) ? new Monster(this, type, x, z, room) : new (KINDS[type] || Enemy)(this, type, x, z, room, this.twist?.size ? { ...MINIONS[type], size: (MINIONS[type].size || 1) * this.twist.size } : undefined); this.spook(e); this.enemies.push(e); this.scene.add(e.root); return e; }
  enemyDefeated(e) {
    this.tally.beaten(e);    this.players.forEach(p => { if (p.brain && p.room === e.room) p.brain.wins++; }); this.enemies = this.enemies.filter(q => q !== e); if (e.isBoss) return; if (e.cfg.xp && (!this.mine || this.mine.level.cards === 'yes')) this.players.forEach(p => p.gainXp(e.cfg.xp)); if (e.cfg.xp) this.fx.text(e.x, 1.1, e.z, `+${e.cfg.xp} ⭐`, 'xp');
    const leaves = e.design?.drops; if (!leaves || leaves === 'some') { if (Math.random() < HEART_DROP.chance * (this.twist?.hearts || 1)) this.drop('heart', e.x, e.z); } else if (e.cfg.xp) (leaves === 'lots' ? ['heart', 'star', 'item'] : leaves === 'none' ? [] : [leaves]).forEach((k, i) => this.drop(k, e.x + i * 0.8 - 0.4, e.z, { id: k === 'item' ? pick(Object.keys(ITEMS)) : undefined })); this.after(0.05, () => { if (!e.room.cleared && !e.room.boss && !this.enemies.some(q => q.room === e.room)) this.clearRoom(e.room); });
  }
  bossDefeated(b) {
    this.tally.beaten(b); if (this.extra?.bossDown(b)) return; if (!this.extra) this.tally.won(b);
    this.enemies = this.enemies.filter(e => e !== b); for (const e of [...this.enemies]) if (e.room === b.room) { e.cfg = { ...e.cfg, xp: 0, splits: null }; e.defeat(); } this.items.clear(); this.dangers = []; music(''); this.players.forEach(p => { if (p.down) p.getUp(0.5); p.safe = Math.max(p.safe, 2.5); p.shield = 0; });
    if (this.extra) { const x = this.extra; this.after(2.8, () => { if (this.extra === x) { b.room.cleared = true; x.bossGone(b); } }); return; }
    if (this.mine) { this.after(3.2, () => { b.room.cleared = true; this.winMine(b); }); return; }
    if (b.type !== 'krampus') { const t = this.record(); if (t) this.after(0.9, () => this.hud.toastAll(t, 4)); }
    this.after(2.8, () => {
      const r = b.room, last = b.type === 'krampus' || b.type === 'nightwhisper' || this.floorIndex === MAIN - 1 || this.floorIndex === END || this.floorIndex === OLE; r.cleared = true; this.players.forEach(p => p.gainXp(b.cfg.xp)); this.hud.banner(`${b.name} is beaten!`, `+${b.cfg.xp} stars${this.solo ? '' : ' each'}`); if (last) { this.setRetro(false); this.players.forEach(p => p.gainXp(STAR_XP)); const film = () => { if (this.pending.some(n => n)) this.after(0.3, film); else if (b.type === 'krampus') this.finishDark(); else if (this.floorIndex === OLE) this.finishSpain(); else if (this.floorIndex === END) this.finishGlitch(); else this.film(); }; this.after(2.4, film); return; }      // first choose any level-up cards, then the film
      music('victory'); this.addChest({ x: r.x, z: r.z + 1.5, room: r, prize: true }, [`outfit:${(this.haunted && GHOST_ORDER.length > 1 && GHOST_ORDER[this.floorIndex]) || this.floor.bossPrize}`, ...(this.floor.bossPrize ? [] : ['up:heart', 'star']), ...(this.floorIndex >= MAIN ? ['item'] : []), ...(this.floor.boss === 'snowman' && this.stats.some(s => !s.friend) ? ['friend'] : []), 'heart'], true, true, () => this.findCamera()); const e = this.exit = { x: r.x, z: r.z0 + 1.2, room: r }, o = thing(this.floor.dark || this.floor.glitch ? 'portal' : 'arch'); o.position.set(e.x, 0, e.z); o.scale.setScalar(1.25); this.scene.add(o); this.extras.push(o); this.fx.explosion(e.x, e.z, 1.6, [0xffc93c, 0x4be07a, 0xffffff]); this.addThing({ ...e, range: 1.9, label: () => 'Next floor', use: () => this.nextFloor() });
    });
  }
  nextFloor() { this.things.filter(t => t.prize && !t.gone).forEach(t => t.use(this.players[0]));                 // walked past the boss's chest? You get it all the same
    this.pickups.filter(q => [...LASTING, 'up'].includes(q.kind) && q.owner !== undefined).forEach(q => this.collect(this.players[q.owner], q)); sfx('bells'); const next = this.floorIndex + 1, film = { [GLITCH + 1]: 'glitch-socks', [GLITCH + 3]: 'glitch-fall', [GLITCH + 4]: 'glitch-over', [SPAIN + 2]: 'es-tio', [SPAIN + 3]: 'es-reyes', [SPAIN + 4]: 'es-uvas' }[next]; if (!film) { this.startFloor(next); return; } this.save(next); this.skit(film, () => this.startFloor(next)); }
  // The best time for each floor, for one or two players, and for each mode.
  record() { if (this.sandbox) return ''; const all = json(get(TIMES), {}); const k = [this.count, this.modeName, this.floorIndex].join('-'), t = Math.round(this.floorTime), old = all[k]; if (!(old <= t)) keep(TIMES, JSON.stringify({ ...all, [k]: t })); return !old ? `⏱️ This floor took ${clock(t)}. Can you beat that next time?` : t < old ? `⏱️ ${clock(t)}! A new best time!` : `⏱️ ${clock(t)}. Your best is ${clock(old)}.`; }
  checkAllDown() { if (this.players.every(p => p.down && !p.napping) && this.extra?.knockedOut?.()) return; if (this.players.every(p => p.down && !p.napping) && this.state === 'playing') { this.tally.end('fell'); this.state = 'fallen'; music(''); if (this.extra) $('fallen-text').textContent = this.extra.fallen(); this.after(1.6, () => { if (this.state === 'fallen') this.screen('fallen'); }); } }
  whiteOut() { $('fade').classList.remove('go'); void $('fade').offsetWidth; $('fade').classList.add('go'); }
  // The Tanglewood is finished. It is saved first, in case somebody closes the game during the film.
  finishDark() { const least = this.darkWon ? 1 : 0; if (this.award('krampus')) this.gotSuit = true; this.darkWon = true; this.stage = ''; this.finished(); this.save(this.won ? 0 : this.homeFloor()); this.news = winStep(this, true); if (this.haunted) this.skit('ghost-krampus', () => this.win()); else this.roll('final', least, () => this.win()); }
  // The last machine is switched off. Everybody gets the Glitch Suit.
  finishGlitch() { if (this.award('glitch')) this.gotGlitch = true; this.glitchWon = true; this.stage = ''; this.finished(); this.save(this.won ? 0 : this.homeFloor()); this.skit(this.haunted ? 'ghost-over' : 'glitch-end', () => this.win()); }
  homeFloor() { return Math.min(MAIN - 1, this.best || 0); }
  finished() { const m = MODE_ORDER[this.easiest]; if (m && !this.beaten.includes(m)) { this.opened = m === 'hard' && !this.canPlay('extreme'); this.beaten.push(m); if (!this.sandbox) writeBeaten(this.beaten); } if (this.legend()) this.gotGold = true; }
  // Everything found, and finished on Extreme as well? Then there is a suit that nothing can hurt. True if that is new.
  legend() { if (progress.found.legend || !progress.found.castle || !this.beaten.includes('extreme')) return false; progress.found.legend = true; this.award('legend'); keepProgress(this); return true; }
  startKrampus() {
    const r = this.world.rooms.boss; this.ending?.dispose(); this.ending = null; document.body.classList.remove('film'); if (this.boss) this.scene.remove(this.boss.root); this.stage = 'krampus'; this.save(); this.friends.forEach(f => f.leave()); this.friends = []; this.pets.forEach(q => q.beside(false));
    this.players.forEach((p, i) => { p.x = r.x + (this.solo ? 0 : i ? 1.2 : -1.2); p.z = r.z1 - 1.2; p.angle = Math.PI; p.room = r; p.s.health = p.maxHealth; p.safe = 2; this.looks[i].set(p.x, 0, p.z); }); this.getUps = this.mode.getUps;
    r.cleared = false; r.awake = false; this.boss = this.spook(new Boss(this, 'krampus', r.x, r.z - 2, r)); this.enemies.push(this.boss); this.scene.add(this.boss.root); this.state = 'playing'; this.tally.krampus(); this.screen(null); this.input.letGo(); this.whiteOut();
  }
  film() {
    const dark = this.floorIndex === LAST; if (!dark) {
      this.won = true; this.round = (this.round || 0) + 1; this.finished(); if (this.haunted && this.award('ghostsanta')) this.gotSheet = true;
      if (this.darkWon && !progress.ghost) { progress.ghost = this.gotGhosts = true; } this.save(0); this.news = winStep(this, false);
    }
    // The ghosts have films of their own. And the first time that Santa is beaten after Krampus, he comes back as a ghost.
    if (this.haunted) { this.skit(dark ? 'ghost-krampus-in' : 'ghost-santa', () => (dark ? this.startKrampus() : this.win())); return; } if (this.gotGhosts) { this.roll('ending', this.round - 1, () => this.skit('ghost-in', () => this.win())); return; }
    if (dark) this.roll('dark', this.darkWon ? 1 : 0, () => this.startKrampus()); else this.roll('ending', this.round - 1, () => this.win());
  }
  // If the film cannot be downloaded, the story goes on without it.
  roll(id, least, then) {
    this.state = 'loading'; whenReady([id], () => this.project(id, takeOf(this, id, least), then), then);
  }
  project(id, take, then) {
    this.hud.close(0); this.hud.close(1); this.hud.clear(); this.input.letGo(); this.screen(null); this.filming = true; this.ending = new (part(id))(this, then, take); this.filming = false; this.state = 'ending'; document.body.classList.add('film'); this.whiteOut();
  }
  nextMine() { if (this.extra) { this.extra.next(); return; } const { designs, run } = this.mine, at = run.at + 1; this.playMine({ designs, level: designs.levels[at], run: { ...run, at }, stats: this.stats, pending: this.pending }); }
  winMine(b) { if (this.state !== 'playing') return; const { run, designs, level } = this.mine, next = run && designs.levels[run.at + 1]; if (next && level.cards === 'yes') this.players.forEach(p => p.gainXp(b.cfg.xp)); if (run) this.workshop.keepRun(next && { at: run.at + 1, stats: this.stats, pending: this.pending });
    $('btn-next').hidden = !next; if (next) $('btn-next').textContent = `Level ${run.at + 2}: ${next.name} ▶`; this.state = 'victory'; music('victory'); const t = Math.round(this.clock - this.began), H = $('win-title'), n = document.createElement('span'); n.textContent = this.floor.name; if (run && !next) n.textContent = designs.name; H.replaceChildren(run && !next ? 'You finished ' : 'You beat ', n); $('win-story').textContent = `${b.name} is beaten! ${this.players.map(p => p.name).join(' and ')} won${this.solo ? '' : ' together'}!`; $('win-text').textContent = `⏱️ ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}   ·   ${this.players.map(p => `${p.name}: ❤️ ${Math.ceil(p.s.health)} left`).join('   ·   ')}`; $('win-secret').hidden = true; this.screen('victory'); }
  win() { if (this.state === 'victory') return; this.state = 'victory'; $('btn-next').hidden = true; const dark = this.floorIndex === LAST, glitch = this.floorIndex === END, ole = this.floorIndex === OLE; $('win-title').innerHTML = ole ? '¡Feliz <span>Año Nuevo!</span>' : this.haunted ? 'You were <span>not scared!</span>' : glitch ? 'You beat <span>the game!</span>' : dark ? 'You beat <span>the dark!</span>' : 'You saved <span>Christmas!</span>';
    $('win-story').textContent = ole ? 'That means: Happy New Year! You ate the twelve grapes, you talked to three camels, and you did it all in Spanish. ¡Olé!' : this.haunted ? (glitch ? 'The ghost of GAME OVER is a screen saver now. It is very relaxed.' : dark ? 'The ghost of Krampus has a new job. He is a night light.' : 'The ghost of Master Santa has gone to put his feet up. He has not got any feet, but he is very happy.') : glitch ? 'Christmas has been turned off and on again, and now it works. Santa 2.0 has a new job: he looks after the socks.' : dark ? `Krampus is nothing but glitter, and the Tanglewood is only a wood.${this.won ? '' : ' But Master Santa is still waiting in his fortress!'}` : 'Master Santa is gone... and it is Christmas! Presents for everybody!';
    // Never found the dark door? Say that there is one, but not where.
    const tell = [this.news?.length && `🎁 New on the title page, in More games: ${this.news.join(' and ')}!`, !dark && !glitch && !this.found && '🌀 Psst... there is a secret! Somewhere, on one of the floors, a dark door is hidden. Look for something that flickers purple.', !dark && !glitch && this.found && !this.darkWon && '🌀 The Tanglewood is still waiting behind the dark door...', !glitch && this.glitchOpen && !this.glitchFound && '📺 Bzzt... something is wrong with the floor on floor 2. It flickers.', !glitch && this.glitchFound && !this.glitchWon && '🤖 The robots are still down there, under floor 2...', this.gotSombrero && '💃 New costume: the Sombrero Suit! Every 4th swing you shake your maracas, and everybody has to dance.', !ole && this.spainOpen && !this.spainFound && '🎵 Somebody is playing the guitar on floor 3. Look for a flag on the wall.', !ole && this.spainFound && !this.spainWon && '🇪🇸 The little donkey is waiting behind the flag on floor 3. ¡Hola!', (this.stats[0].level > 0 && ole) && '📖 Your Spanish words are on the title page. Tap one to hear it!', this.gotGlitch && '👾 New costume: the Glitch Suit! Every 5th swing, a copy of you helps.', this.gotGhosts && '👻 GHOST MODE is open! There is a new button on the title page. It turns the ghosts on, and off again.', this.gotSheet && '👻 New costume: the Ghost Suit! Normal baddies cannot touch you. It is in your wardrobe.', this.gotSuit && '😈 New costume: the Krampus Suit! It is in your wardrobe.', !dark && !glitch && this.stats.some(s => AGAIN_ORDER.some(o => !s.outfits.includes(o))) && '🦄 Play again! There are new costumes, new weapons, MAGIC and a furry friend in the chests, and every floor has a surprise.', this.gotGold && '🌟 YOU ARE A LEGEND! The Golden Star Suit is in your wardrobe. Nothing in the whole world can hurt you now!', this.opened && '⚡ Extreme is open!'].filter(Boolean); this.opened = this.gotGold = this.gotSombrero = this.gotSuit = this.gotGlitch = this.gotGhosts = this.gotSheet = false; this.news = null; $('win-secret').textContent = tell.join(' '); $('win-secret').hidden = !tell.length;
    $('win-text').textContent = this.stats.map((s, i) => `${HEROES[i].name}: level ${s.level}, ${s.outfits.filter(o => COSTUMES.includes(o)).length} of ${COSTUMES.length} costumes`).join('   ·   '); this.screen('victory'); }

  // ----------------------------------------------------- chests and rewards ---
  // Everything comes in twos, one for each elf, so there is nothing to argue about.
  addChest(m, what, pop = false, gold = pop, then) {
    const { root, p } = chest(gold), c = { x: m.x, z: m.z, room: m.room, open: false, prize: m.prize }; root.position.set(m.x, 0, m.z); root.scale.setScalar(1.25); this.scene.add(root); this.extras.push(root); this.world.bumpers.push({ x: m.x, z: m.z, r: 0.5 });
    if (pop) { sfx('chestPop'); this.fx.burst(m.x, 0.6, m.z, { n: 20, colors: [0xffc93c, 0xffffff], up: 6 }); for (const q of this.players) this.world.move(q, 0, 0); }
    return this.addThing({ ...c, chest: true, range: 1.8, label: () => 'Open', use: () => { const t = this.things.find(q => q.x === m.x && q.z === m.z && q.chest); if (!t || t.gone) return; t.gone = true; sfx('chest'); this.fx.play(null, 0.35, k => { p.lid.rotation.x = -1.9 * k; }); this.fx.burst(m.x, 0.8, m.z, { n: 30, colors: [0xffc93c, 0xffffff, 0xff7aa0], up: 7 }); what.forEach((w, n) => this.give(w, m, n)); then?.(); } });
  }
  give(what, m, n) {
    const [kind, name] = what.split(':'), id = kind === 'item' ? name || pick(Object.keys(ITEMS)) : name;
    this.players.forEach((p, i) => {
      let k2 = kind, id2 = id; if (kind === 'gift') [k2, id2] = (AGAIN_GIFTS.slice(0, Number(name) + 1).find(g => { const [k, v] = g.split(':'); return !p.s[k + 's'].includes(v); }) || 'star').split(':'); if (kind === 'spell' && !name) { id2 = Object.keys(SPELLS).find(k => !p.s.spells.includes(k)); if (!id2) k2 = 'star'; }
      if (kind === 'spell' && id2 && p.s.spells.includes(id2)) k2 = 'star';
      if (kind === 'gift' || kind === 'spell') { this.drop(k2, m.x + (i ? 1 : -1) * (1.2 + n * 0.5), m.z + 0.7 + n * 0.6, { id: id2, owner: i }); return; }
      const x = m.x + (i ? 1 : -1) * (1.2 + n * 0.5), z = m.z + 0.7 + n * 0.6; if (kind !== 'outfit') { this.drop((kind === 'friend' && p.s.friend) || (kind === 'pet' && p.s.pet) ? 'star' : kind, x, z, { id, owner: ['star', 'friend', 'pet', 'up'].includes(kind) ? i : undefined }); return; }
      // Missed one before? You get that one first, so nothing is lost for ever.
      const dark = [DARK_ORDER, GLITCH_ORDER, GHOST_ORDER, SPAIN_ORDER].find(L => L.includes(name)), n0 = (dark || OUTFIT_ORDER).indexOf(name) + 1, left = L => L.slice(0, n0).filter(o => !p.s.outfits.includes(o)); let want = left(dark || OUTFIT_ORDER); if (!want.length && !dark && this.won) want = left(AGAIN_ORDER); const get = want.includes(name) ? name : want[0]; if (get) this.drop('outfit', x, z, { id: get, owner: i }); else this.drop('star', x, z, { owner: i });
    });
  }
  drop(kind, x, z, { id, owner } = {}) {
    const obj = new T.Group(), at = this.world.freeSpot(x, z, 0.3); if (kind === 'heart') obj.add(thing('heart')); if (kind === 'star') obj.add(thing('star')); if (kind === 'up') { const o = thing({ heart: 'heart', sword: 'treesword', tough: 'mint' }[id]); o.scale.multiplyScalar(id === 'sword' ? 0.6 : 1.7); if (id === 'sword') o.rotation.x = -1.2; obj.add(o); } if (kind === 'item') { const o = thing({ snowball: 'snowball', heart: 'heart', shield: 'bigstar', bomb: 'mint', boomerang: 'boomerang', treesword: 'treesword' }[id]); if (id === 'treesword') { o.rotation.x = -1.2; o.position.y = -0.25; } o.scale.multiplyScalar({ heart: 1.4, treesword: 0.7, boomerang: 1.4 }[id] || 1.2); obj.add(o); } if (kind === 'friend') { const o = person('pal' + owner).root; o.scale.setScalar(0.6); o.position.y = -0.35; obj.add(o); } if (kind === 'pet') { const o = petDesign(CATS[owner]).root; o.position.y = -0.3; obj.add(o); } if (kind === 'spell') { const o = thing('bigstar'); o.scale.setScalar(1.1); obj.add(o); this.fx.burst(at.x, 0.8, at.z, { n: 24, colors: [SPELLS[id].color, 0xffffff], up: 5 }); } if (kind === 'weapon') { const o = weaponModel({ weapon: id, made: 'candy', power: 'none' }); o.rotation.x = -1.2; o.position.y = -0.2; obj.add(o); } if (kind === 'outfit') { const o = thing('box' + (owner ? 2 : 1)); o.scale.setScalar(0.75); obj.add(o); }
    const ring = owner !== undefined ? HEROES[owner].color : kind === 'item' ? 0xffe27a : 0xffffff, m = new T.Mesh(new T.RingGeometry(0.42, 0.55, 28), new T.MeshBasicMaterial({ color: ring, transparent: true, opacity: 0.9, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; const base = new T.Group(); base.add(obj, m); base.position.set(at.x, 0, at.z); this.scene.add(base);
    if (owner !== undefined) this.promise(owner, id ? `${kind}:${id}` : kind); const q = { kind, id, owner, ...at, obj: base, model: obj, t: 0 }; this.pickups.push(q);
    if (kind === 'item') this.addThing(q.thing = { x: at.x, z: at.z, range: 1.1, label: p => q.t > 0.5 && p.s.item !== id ? `Take ${ITEMS[id].name}` : '', use: p => this.collect(p, q) }); return q;
  }
  stepPickups(dt) {
    for (const q of [...this.pickups]) { q.t += dt; q.model.position.y = 0.55 + Math.sin(q.t * 3) * 0.08 + Math.max(0, 0.4 - q.t) * 3; q.model.rotation.y += dt * 1.6; if (q.t < 0.5) continue; for (const p of this.players) if (!p.down && (q.owner === undefined || q.owner === p.i) && Math.hypot(p.x - q.x, p.z - q.z) < 0.85 && (q.kind !== 'item' || !p.s.item) && !(q.kind === 'heart' && p.s.health >= p.maxHealth)) { this.collect(p, q); break; } }
  }
  collect(p, q) {
    if (!this.pickups.includes(q)) return; this.pickups = this.pickups.filter(o => o !== q); this.scene.remove(q.obj); if (q.thing) q.thing.gone = true;
    if (q.kind === 'heart') { p.heal(HEART_DROP.heal); sfx('heal'); } if (q.kind === 'star') { this.fx.text(p.x, 2, p.z, `+${STAR_XP} ⭐`, 'xp'); p.gainXp(STAR_XP); sfx('item'); }
    if (q.kind === 'item') { const old = p.s.item; p.s.item = q.id; p.itemWait = 0; sfx('item'); this.hud.toast(p.i, `${ITEMS[q.id].icon} ${ITEMS[q.id].name}! Press ${this.input.name(p.i, 'item')}. ${ITEMS[q.id].text}`, 4.5); if (old && old !== q.id) this.drop('item', q.x, q.z, { id: old }); }
    if (q.kind === 'up') { const u = UPGRADES[q.id]; u.use(p.s); p.cheer = 1; sfx('level'); this.hud.toast(p.i, `${u.icon} ${u.name}! ${u.text}`, 4); }
    if (q.kind === 'spell') p.learnSpell(q.id); if (q.kind === 'weapon') { p.arm(q.id); const w = WEAPONS[q.id]; this.hud.toast(p.i, `${w.icon} ${w.name}! ${w.text}. The wardrobe changes your weapon.`, 6); }
    if (q.kind === 'pet') { give(p.s, 'pet'); p.cheer = 1; sfx('meow'); this.hud.toast(p.i, `🐱 You have a cat! ${CATS[p.i].name} helps you a little, and nothing can hurt a cat. Walk up and press ${this.input.name(p.i, 'use')} to stroke.`, 7); }
    if (q.kind === 'friend') this.learnFriend(p);
    if (q.kind === 'outfit') { p.wear(q.id); this.hud.toast(p.i, `${OUTFITS[q.id].icon} ${OUTFITS[q.id].name}! ${OUTFITS[q.id].text}`, 5); }
    if (!['heart', 'star'].includes(q.kind)) this.saveNow();
  }

  learnFriend(p) { UPGRADES.friend.use(p.s); p.friendWait = 0; p.cheer = 1; sfx('outfit'); this.hud.toast(p.i, p.s.friend > 1 ? '⛄ Your snowman friend throws harder!' : `⛄ You have a snowman friend! Press ${this.input.name(p.i, 'friend')} to call him.`, 6); }

  // ------------------------------------------------- level-ups and wardrobe ---
  // Three cards to choose from. From level 3, one of them is the snowman friend until you have him.
  cardsFor(p) { const known = p.s.friend || 0, L = shuffle(Object.keys(UPGRADES).filter(k => (k !== 'mana' || p.s.spells.length) && (k !== 'friend' || (known && known < FRIEND.most)))).slice(0, 3); if (!known && p.s.level >= FRIEND.fromLevel) L[1] = 'friend'; return this.hud.upgradeCards(L); }
  levelUp(p) { this.pending[p.i]++; this.fx.text(p.x, 2.3, p.z, 'Level up!', 'heal'); this.fx.ring(p.x, p.z, 1.6, 0xffc93c); sfx('level'); this.calmAt = this.clock + 0.9; }
  get fighting() { return this.enemies.some(e => e.room.awake) || this.world.rooms.boss.awake && !this.world.rooms.boss.cleared; }
  levelCards() {                                  // wait until nobody is fighting, then stop the game while both choose
    if (!(this.pending[0] || this.pending[1]) || this.fighting || this.clock < this.calmAt || this.hud.menus.some(Boolean)) return;
    // An elf on code, when you play alone: it picks its own card, so you never have to wait.
    if (this.alone !== null) { const i = 1 - this.alone, p = this.players[i]; while (this.pending[i] > 0) { this.pending[i]--; const c = this.cardsFor(p)[0]; if (c.id === 'friend') this.learnFriend(p); else UPGRADES[c.id].use(p.s); this.hud.toast(this.alone, `🤖 ${p.name} picked ${c.name}`); } if (!this.pending[this.alone]) return; }
    this.state = 'cards'; this.players.forEach((p, i) => { if (!this.pending[i]) { this.hud.toast(i, `${this.players[1 - i].name} is choosing...`); return; } this.pending[i]--; this.hud.choose(i, { title: 'Level up!', sub: `${p.name} is now level ${p.s.level - this.pending[i]}. Pick one!`, cards: this.cardsFor(p), onPick: c => { if (c.id === 'friend') this.learnFriend(p); else UPGRADES[c.id].use(p.s); p.cheer = 1; if (!this.hud.menus[1 - i]) { this.state = 'playing'; this.calmAt = this.clock + 0.3; this.input.letGo(); } else this.hud.toast(i, `Waiting for ${this.players[1 - i].name}...`, 60); this.saveNow(); } }); });
  }
  openWardrobe(p) {
    if (this.extra && !this.extra.wardrobe) { this.hud.toast(p.i, 'No time to change now!'); return; }
    if (this.mine && !this.petOf(p)) { this.hud.toast(p.i, 'Change your looks in the Workshop!'); return; }
    if (this.enemies.some(e => e.room === p.room && e.room.awake)) { sfx('no'); this.hud.toast(p.i, 'Not now! Clear the room first.'); return; }
    this.hud.choose(p.i, { title: 'Wardrobe', sub: this.mine ? '' : `What will ${p.name} wear${p.s.weapons.length > 1 ? ' and carry' : ''}?`, cards: [...(this.mine ? [] : p.s.outfits).map(id => ({ id, ...OUTFITS[id] })), ...(p.s.weapons.length > 1 ? p.s.weapons.map(arm => ({ arm, ...WEAPONS[arm], ...(arm === 'sword' ? { icon: '🍭', name: 'Candy Cane' } : {}) })) : []), ...(this.petOf(p) ? [{ pet: true, icon: ANIMALS[this.petOf(p).animal].icon, name: this.petOf(p).name, text: p.s.petAway ? 'Bring out your pet' : 'Put your pet away' }] : [])], at: this.mine ? 0 : p.s.outfits.indexOf(p.s.outfit), onPick: c => { this.input.of(p.i).pressed.clear(); if (c.pet) this.callPet(p); else if (c.arm) p.arm(c.arm); else if (c.id !== p.s.outfit) p.wear(c.id); }, onClose: () => this.input.of(p.i).pressed.clear() });
  }

  // ------------------------------------------------------ what to do next? ---
  // The golden arrow. It is the same question the test robots ask.
  findGoal(p) {
    const mate = this.players[1 - p.i], R = Object.values(this.world.rooms), z = this.puzzle; if (mate?.down) return this.route(p, { x: mate.x, z: mate.z, room: mate.room, help: true }); if (p.room.awake && !p.room.cleared) return null;
    const mine = this.pickups.find(q => q.kind === 'outfit' && q.owner === p.i), box = this.things.filter(t => t.chest && !t.gone), list = [mine && { ...mine, room: this.world.roomAt(mine.x, mine.z) }, ...box.map(t => ({ x: t.x, z: t.z, room: t.room, use: true })), this.exit && { ...this.exit, use: true }, !z.solved && { use: true, ...z.next(p) }, ...R.filter(r => !r.cleared && !r.boss).map(r => ({ x: r.x, z: r.z, room: r })), z.solved && !this.world.rooms.boss.cleared && { ...this.world.rooms.boss, room: this.world.rooms.boss }];
    for (const g of list) if (g?.room) { const way = this.route(p, g); if (way) return way; } return null;
  }
  route(p, g) {                                   // which open door is on the way?
    if (g.room === p.room) return g; const seen = new Set([p.room]), todo = [[p.room, null]];
    while (todo.length) { const [r, first] = todo.shift(); for (const [side, d] of Object.entries(r.doors)) { const to = d.a === r ? d.b : d.a; if (!d.open || seen.has(to)) continue; seen.add(to); const f = first || { x: d.x + { e: 1.2, w: -1.2 }[side] || d.x, z: d.z + { s: 1.2, n: -1.2 }[side] || d.z, door: d, side }; if (to === g.room) return f; todo.push([to, f]); } } return null;
  }
  goalText() {
    if (this.extra) return this.extra.goal(); const z = this.puzzle, r = this.world?.rooms.boss; if (!z || !r) return ''; if (r.cleared) return this.floorIndex === MAIN - 1 || [LAST, END, OLE].includes(this.floorIndex) ? '' : '🎁 Open the chest, then go through the arch'; if (r.awake) return ''; if (z.solved) return `🚪 Find ${this.boss.name}!`; if (z.hasKey) return `🔑 ${this.floor.puzzle.open}`; const [es, en] = this.floor.puzzle.goal.split('|'); return `${z.icons()} ${es}${en ? '|' + en : ''}`;
  }

  // ---------------------------------------------------------------- screens ---
  screen(id) { document.body.classList.toggle('mine', !!this.mine); $('btn-restart').textContent = this.extra ? 'Start again' : this.mine ? 'Start this level again' : 'Start this floor again'; $('btn-title').textContent = $('btn-again').textContent = this.outside ? '🎁 More games' : this.mine ? 'Back to the Workshop' : id === 'victory' ? 'Hooray!' : 'Title screen'; $('fallen-note').textContent = this.outside ? '' : this.mine ? 'Try again, or change something in the Workshop.' : 'You keep your outfits, levels and upgrades.'; for (const s of SCREENS) $(s).classList.toggle('hidden', s !== id); this.open = id; for (const b of document.querySelectorAll('.btn-album')) b.hidden = !this.camera; document.querySelector('#pause .btn-words').hidden = !this.spanish; if (id) this.focus(0); if (['victory', 'fallen', 'ready', 'sure'].includes(id)) { this.settled = performance.now() + 1200; $(id).classList.add('settling'); setTimeout(() => $(id).classList.remove('settling'), 1200); } }       // somebody may still be hammering a button
  buttons() { const ask = $('shop-name'); return this.open ? [...(this.open === 'workshop' && !ask.classList.contains('hidden') ? ask : $(this.open)).querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent) : []; }
  focus(k) { const B = this.buttons(); B.forEach((b, i) => b.classList.toggle('picked', i === k)); this.at = k; if (document.body.classList.contains('keys')) B[k]?.scrollIntoView({ block: 'nearest' }); }
  title() {
    if (this.lent && !this.vr?.on) { this.lent = false; this.setCount(2); return; } this.tally.stop(); this.tally.save();          // lent: VR is for one player, and then it is two again
    if (this.ghosts && !part('ghost')) need(['ghost']).then(() => { if (this.state === 'title' && this.open === 'title') this.title(); }, () => { /* then it is only night-time later */ });
    this.endExtra(); this.mine = null; this.over = 0; this.twistName = null; this.setAlone(null);
    if (!this.sandbox) for (const n of [1, 2]) { const q = loadSave(n); if (q) writeSave(n, q); } const s = loadSave(this.count); this.run = s?.run || newRun(); if (!this.sandbox) this.golden = goldenOnes(this.count); this.stats = s ? s.stats : this.fresh(); this.best = s?.best || 0; this.won = !!s?.won; this.round = s?.round ?? (this.won ? 1 : 0); this.darkBest = s?.darkBest || 0; this.darkWon = !!s?.darkWon; this.found = !!s?.found; this.glitchBest = s?.glitchBest || 0; this.glitchWon = !!s?.glitchWon; this.glitchFound = !!s?.glitchFound; this.spainBest = s?.spainBest || 0; this.spainWon = !!s?.spainWon; this.spainFound = !!s?.spainFound; this.easiest = s?.easiest; this.stage = ''; this.state = 'title'; this.build(0); document.body.classList.remove('in-game'); music(this.haunted ? 'ghost' : 'title'); this.players.forEach((p, i) => { p.angle = 0; p.x = 8 + (this.solo ? 0 : i ? 1 : -1); p.z = 18; });
    $('btn-continue').hidden = !s; if (s) $('btn-continue').querySelector('small').textContent = s.won && !s.floor ? `Play again at level ${Math.max(...s.stats.map(q => q.level))}. The baddies are tougher too!` : s.floor < MAIN ? `Floor ${s.floor + 1}: ${FLOORS[s.floor].name}` : `${FLOORS[s.floor].name}${s.stage ? ': Krampus!' : ''}`; $('floors').hidden = !this.best && !this.darkBest && !this.glitchBest && !this.spainBest; this.showModes(); $('floor-list').replaceChildren(...FLOORS.map((f, i) => [f, i]).filter(([, i]) => i < MAIN ? i <= (this.won ? MAIN - 1 : this.best) : i < GLITCH ? i - MAIN < this.darkBest : i < SPAIN ? i - GLITCH < this.glitchBest : i - SPAIN < this.spainBest).map(([f, i]) => { const b = document.createElement('button'); b.textContent = i < MAIN ? i + 1 : ICONS[i - MAIN]; b.title = f.name; b.classList.toggle('dark', i >= MAIN); b.classList.toggle('glitchy', i >= GLITCH && i < SPAIN); b.classList.toggle('ole', i >= SPAIN); b.onclick = () => this.startFloor(i); return b; })); for (const n of [1, 2]) $('btn-' + n).classList.toggle('chosen', n === this.count); $('fallen-text').textContent = this.solo ? 'Time for a cuddle and a mince pie.' : 'Both elves need a cuddle and a mince pie.'; this.showKeys(); this.screen('title'); this.focus(this.buttons().findIndex(b => b.classList.contains('go')));
    const both = [loadSave(1), loadSave(2)]; loadProgress(both); this.counted = countFound(both, this.beaten); if (percent(this.counted) === 100 || (!progress.found.castle && this.counted.every(([, name, a, b]) => a >= b || b === FLOORS.length - SPAIN && /away|Spanish/.test(name) || (name === 'Costumes' && a >= b - SPAIN_ORDER.length)))) progress.found.castle = true; keepProgress(this); if (this.legend()) { this.title(); return; } if (this.stats.some(q => q.outfit === 'gold')) progress.seen.gold = true; $('gold-news').hidden = !progress.found.legend || !!progress.seen.gold; if (!this.sandbox) { dailyCopy(); spare(true); } const nb = $('btn-new'); nb.sure = false; nb.firstChild.textContent = 'New game'; nb.lastChild.textContent = ''; $('btn-progress').lastChild.textContent = `${percent(this.counted)}% done`; document.querySelector('#title .btn-album').hidden = !this.camera; document.querySelector('#title .btn-words').hidden = !both.some(s => s?.spainFound) && !Object.keys(progress.words).length; const cal = calendar(), doors = cal.day - (progress.found.advent?.[cal.year] || []).length; $('btn-advent').hidden = !cal.on; $('btn-advent').lastChild.textContent = doors > 1 ? `${doors} doors are waiting!` : doors > 0 ? `Door ${cal.day} is waiting!` : cal.day < 24 ? 'See you tomorrow!' : 'Merry Christmas!'; $('btn-ghost').hidden = !progress.ghost && !this.ghosts; $('btn-ghost').lastChild.textContent = this.ghosts ? 'On! Press to stop' : 'Off'; $('btn-ghost').classList.toggle('on', this.ghosts); $('btn-games').hidden = !this.anyGames; if (!this.anyGames) return; $('btn-games').lastChild.textContent = this.hundred && !progress.seen['santa-home'] ? '🏰 Look at your house!' : `${Object.keys(GAMES).filter(isOpen).length} of ${Object.keys(GAMES).length} open`;
  }
  openProgress() { this.title(); showProgress(this, this.counted); this.screen('progress'); }
  openAdvent(look = 0) { whenReady(['advent'], () => part('advent').start(this, look), () => this.sorry()); }
  openCheats() { showCheats(this, loadSave(this.count)); this.screen('cheat'); }
  get anyGames() { return Object.keys(GAMES).some(isOpen); }
  showKeys() {
    document.querySelectorAll('.keylist').forEach(box => { const i = Number(box.dataset.player), k = a => `<kbd>${this.input.name(i, a)}</kbd>`; box.style.setProperty('--me', HEROES[i].css); box.innerHTML = `<h3>${HEROES[i].name}</h3><p>${['up', 'left', 'down', 'right'].map(k).join('')} move</p><p>${k('attack')} sword</p><p>${k('item')} special item</p><p>${k('use')} use, open, help</p><p>${k('wardrobe')} wardrobe</p><p>${k('friend')} call your snowman ⛄</p><p>${k('jingle')} Jingle Boom 🔔 (level ${JINGLE.level})</p><p>${k('spell')} magic 🔮 ${k('swap')} next spell</p><p>${k('view')} change the view 👁${this.camera ? ` ${k('photo')} camera 📷` : ''}</p>`; });
    document.querySelectorAll('.rebind').forEach(box => { const i = Number(box.dataset.player); box.style.setProperty('--me', HEROES[i].css); box.replaceChildren(Object.assign(document.createElement('h3'), { textContent: HEROES[i].name }), ...ACTIONS.map(a => { const b = document.createElement('button'); b.innerHTML = `<span>${LABELS[a]}</span><kbd>${this.input.name(i, a)}</kbd>`; b.onclick = () => { b.classList.add('wait'); b.lastChild.textContent = 'press a key'; this.input.catching = code => { if (/^(Control|Alt|Meta|Escape|Tab|F\d)/.test(code || '')) $('key-note').textContent = 'That key belongs to the browser. Please pick another.'; else if (code) this.input.bind(i, a, code); const at = this.at; this.showKeys(); this.focus(at); }; }; return b; })); });
  }
  bindMenus() {
    const on = (id, fn) => { $(id).onclick = () => { unlock(); sfx('menu'); fn(); }; };
    for (const n of [1, 2]) on('btn-' + n, () => this.setCount(n));
    on('btn-new', () => { const nb = $('btn-new'); if (loadSave(this.count) && !nb.sure) { nb.sure = true; nb.firstChild.textContent = 'Really start again?'; nb.lastChild.textContent = 'Your old game is kept in My progress'; return; } if (!this.sandbox) keepCopy('new'); this.run = newRun(); this.stats = this.fresh(); this.best = this.darkBest = this.glitchBest = this.spainBest = this.round = 0; this.won = this.darkWon = this.found = this.glitchWon = this.glitchFound = this.spainWon = this.spainFound = false; this.startFloor(0); }); on('btn-continue', () => { const s = loadSave(this.count); this.stats = s.stats; const fresh = s.won && !s.floor; this.startFloor(s.floor, s.stage, fresh ? undefined : s.over, fresh ? undefined : s.twist); if (s.owed?.some(Boolean)) { this.pending = [...s.owed]; this.save(); } });          // cards you had not picked yet
    for (const b of document.querySelectorAll('.btn-controls')) b.onclick = () => { this.back = this.open; $('key-note').textContent = 'Tap an action, then press the key you want.'; this.screen('controls'); }; on('btn-keys-reset', () => { this.input.reset(); this.showKeys(); }); on('btn-keys-done', () => this.screen(this.back || 'title'));
    on('btn-resume', () => this.pause(false)); on('btn-games', () => this.openGames()); on('btn-control', () => this.openControl()); on('btn-advent', () => this.openAdvent()); on('cheat-advent', () => this.openAdvent(24)); on('control-back', () => part('control').leave(this)); on('btn-ghost', () => this.setGhosts(!this.ghosts)); on('games-back', () => this.title()); on('album-back', () => this.screen(this.bookFrom || 'title')); on('words-back', () => this.screen(this.wordsFrom || 'title')); for (const b of document.querySelectorAll('.btn-words')) b.onclick = () => { unlock(); sfx('menu'); this.openWords(); }; for (const b of document.querySelectorAll('.btn-album')) b.onclick = () => { unlock(); sfx('menu'); this.openBook(); }; on('btn-progress', () => this.openProgress()); on('progress-back', () => this.title()); on('cheat-back', () => this.openProgress()); const leave = () => { if (this.outside) this.openGames(); else if (this.mine) this.openWorkshop(); else this.title(); }; on('btn-ready', () => this.pause(false));
    on('btn-no', () => this.pause(false)); on('btn-yes', () => { const fn = this.ifSure; this.ifSure = null; fn?.(); });
    // In the middle of one of the extra games, these two ask first.
    const ask = (id, yes, fn) => on(id, () => (this.outside ? this.areYouSure("There's new content in this game!", '▶ Keep playing', yes, fn) : fn())); ask('btn-restart', 'Start again', () => this.again()); ask('btn-title', 'Stop playing', leave); on('btn-retry', () => this.again()); on('btn-again', leave); on('btn-replay', () => this.again()); on('btn-next', () => this.nextMine()); on('btn-change', leave); for (const b of document.querySelectorAll('.btn-team')) b.onclick = () => { unlock(); sfx('menu'); this.openTeam(); }; on('team-play', () => this.teamDone()); on('team-next', () => this.teamDone(true)); on('team-back', () => this.teamBack()); on('btn-workshop', () => this.openWorkshop()); on('btn-skip', () => { this.askSkip(); $('btn-skip').blur(); });
    on('btn-view', () => { const on = !this.eyesOn.slice(0, this.count).some(Boolean); for (let i = 0; i < this.count; i++) if (this.eyesOn[i] !== on) this.switchView(i); }); on('btn-fine', () => this.setFine(!this.fine?.on)); for (const b of document.querySelectorAll('.btn-fine')) b.onclick = () => { unlock(); this.setFine(!this.fine?.on); }; on('btn-pause', () => this.pause(['playing', 'ending'].includes(this.state))); on('btn-mute', () => { $('btn-mute').textContent = toggleMute() ? '🔇' : '🔊'; }); $('btn-mute').textContent = muted ? '🔇' : '🔊';
    const touch = v => { document.body.classList.toggle('touch', v); $('btn-touch').classList.toggle('on', v); }; on('btn-touch', () => touch(!document.body.classList.contains('touch'))); if (matchMedia('(hover: none) and (pointer: coarse)').matches) touch(true);
    addEventListener('pagehide', () => this.saveNow()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveNow(); });
    this.input.onAny = unlock; this.input.onKey = c => { if (busy() || ((c === 'Escape' || c === 'KeyP') && this.extra?.escape?.())) return true; if (c === 'Escape' || c === 'KeyP') { if (this.state === 'ending') this.askSkip(); else if (this.open === 'controls') this.screen(this.back || 'title'); else if (['album', 'control', 'advent'].includes(this.open)) $(`${this.open}-back`).click(); else if (this.open === 'team') this.teamBack(); else if (this.open === 'workshop') this.title(); else if (this.open === 'ready') { /* only the button starts it */ } else if (this.open === 'sure') { if (performance.now() > this.settled) this.pause(false); } else if (this.state === 'playing' || this.state === 'paused') this.pause(this.state === 'playing'); return true; } if (c === 'KeyB' && this.mine && this.coded && !this.open) { this.live.toggle(); return true; } if (c === 'KeyM') { $('btn-mute').click(); return true; } if (this.open && c === 'Space') { this.buttons()[this.at]?.click(); return true; } return false; };
    this.input.onPress = (i, a) => { if (busy()) return; if (this.extra?.press?.(i, a)) { this.input.of(i).pressed.clear(); return; } if (!this.open && !this.hud.menus[i] && this.players[i]?.brain) this.hud.botPressed(i); document.body.classList.add('keys'); if (this.open) { const B = this.buttons(), n = B.length; if (['up', 'left'].includes(a)) this.focus((this.at + n - 1) % n); if (['down', 'right'].includes(a)) this.focus((this.at + 1) % n); if (a === 'attack' && n) { if (!['victory', 'fallen', 'ready', 'sure'].includes(this.open) || performance.now() > this.settled) B[this.at].click(); } else if (['workshop', 'team', 'album', 'control'].includes(this.open)) this.buttons()[this.at]?.scrollIntoView({ block: 'nearest' }); this.input.of(i).pressed.clear(); } else if (this.hud.menus[i]) { this.hud.press(i, a); this.input.of(i).pressed.clear(); } else if (a === 'view') { this.input.of(i).pressed.clear(); if (this.state === 'playing') this.switchView(i); } };
    addEventListener('blur', () => { if (!this.manual && !this.vr?.on && !this.vr?.busy) this.away(); });
  }
  away() { if (this.state === 'playing' || (this.state === 'ending' && this.ending?.scene && this.extra?.ride)) this.pause(true); }
  pause(on) { if (on) { this.before = this.state === 'ending' ? 'ending' : 'playing'; this.state = 'paused'; this.screen('pause'); } else { this.state = this.before || 'playing'; this.screen(null); this.input.letGo(); } }

  // ---------------------------------------------------------------- drawing ---
  // From above, or through an elf's own eyes. Each player chooses, at any moment.
  switchView(i) {
    this.eyesOn[i] = !this.eyesOn[i]; keep(VIEW + i, this.eyesOn[i] ? 'eyes' : ''); this.applyView(); sfx('magic'); const name = this.players[i]?.name || '';
    this.hud.toast(i, this.eyesOn[i] ? `You are looking through ${name}'s eyes! Left and right turn, up walks.` : 'Back to the view from above.', 3.5);
  }
  // High res: nicer surfaces and light. It is one file (fine.js), which is only downloaded when somebody wants it.
  async setFine(on, tell = true) {
    if (this.fining) return; if (on && !this.fine) { this.fining = true; this.showFine('one moment...'); try { this.fine = new (await import('./fine.js')).Fine(this); } catch { if (tell) this.sorry(); return; } finally { this.fining = false; this.showFine(); } }
    this.fine?.set(on); keep(FINE, on ? 'on' : ''); this.showFine(); this.remodel(); if (!tell) return; sfx(on ? 'magic' : 'pop'); if (this.state !== 'playing') return; const flat = on && !this.extra && !this.eyesOn.slice(0, this.count).some(Boolean) && !this.vr?.on; this.hud.toastAll(on ? flat ? "✨ High res is on! You see it through the elf's eyes (👁), in the films and in the mini games." : '✨ High res!' : 'High res is off.', flat ? 5 : 2);
  }
  // Everybody gets the models that go with how you are looking at them: see finemen.js.
  remodel() { if (this.shape === detail.k || !this.world) return; this.shape = detail.k; for (const p of this.players) p.dress(); for (const e of this.enemies) e.remodel?.(); }
  showFine(text) { const on = !!this.fine?.on; $('btn-fine').classList.toggle('on', on); for (const b of document.querySelectorAll('.btn-fine')) { b.classList.toggle('on', on); b.lastChild.textContent = text || (on ? 'on' : 'off'); } }
  applyView() { this.players.forEach((p, i) => { const on = (this.eyesOn[i] || !!this.vr?.on) && !this.extra?.above && this.state !== 'title' && this.state !== 'victory' && !this.ending; if (p.first !== on) { p.first = this.input.of(i).both = on; p.turning = 0; const h = this.input.of(i); h.held = h.held.filter(a => !['up', 'down', 'left', 'right'].includes(a)); } }); $('btn-view').classList.toggle('on', this.eyesOn.slice(0, this.count).some(Boolean)); this.remodel(); }
  // Everybody leans back for the view from above. Through somebody's eyes they stand up straight. Gives back a way to undo it.
  standUp() {
    const all = [...this.enemies.map(e => e.root), ...this.friends.map(f => f.root), ...this.pets.map(q => q.root), ...this.players.map(p => p.model)].map(o => [o, o.rotation.x]); for (const [o, x] of all) if (Math.abs(x + 0.22) < 1e-6 || Math.abs(x + 0.16) < 1e-6) o.rotation.x = 0;
    return () => { for (const [o, x] of all) o.rotation.x = x; };
  }
  // Everything that is as tall as you, near this player, and how far away a camera must stay to see it from the outside.
  bigOnes(p) {
    const L = this.enemies.map(e => ({ x: e.x, z: e.z, y: e.y, root: e.root, solid: e.isBoss, r: e.radius + (e.isBoss ? 0.32 : 0.22) })), loose = this.extra?.loose; for (const q of this.pets) if (q.big > 1.5) L.push({ x: q.x, z: q.z, root: q.root, solid: true, r: q.big * 0.62 }); for (const f of this.friends) L.push({ x: f.x, z: f.z, root: f.root, r: 0.6 }); if (p.mate && !p.mate.down) L.push({ x: p.mate.x, z: p.mate.z, root: p.mate.root, r: 0.6 });
    if (loose?.visible) L.push({ x: loose.position.x, z: loose.position.z, y: loose.position.y - 1, root: loose, r: 1.1 }); return L.filter(q => q.root?.visible && Math.hypot(q.x - p.x, q.z - p.z) < q.r + 3);
  }
  // Gets the world ready to be seen from inside an elf, calls paint(the eyes), and puts it back.
  through(i, dt, paint) {
    const p = this.players[i], E = this.eyes[i], { world: w, scene: s } = this, t = p.room.theme, d = p.s.design, fog = s.fog; E.hold(p.p, d ? d.color : HEROES[i].color, d ? d.color2 : 0xffffff);
    const inside = E.keepOut(p, this.bigOnes(p), (q, dx, dz) => w.move(q, dx, dz), dt).filter(o => o.visible);
    const back = this.standUp();
    w.setFirst(p); s.fog = t.dark ? new T.Fog(t.bg, 3, 24) : null; p.root.visible = false; for (const o of inside) o.visible = false; const X = Math.round(p.x), Z = Math.round(p.z); this.sun.position.set(X - 7, 20, Z + 6); this.sun.target.position.set(X, 0, Z); this.sun.target.updateMatrixWorld();
    paint(E); E.show(false); p.root.visible = true; for (const o of inside) o.visible = true; s.fog = fog; w.setFirst(null); back();
  }
  drawFirst(i, left, width, h, dt) {
    const p = this.players[i], r = this.renderer; let cam;
    this.through(i, dt, E => { cam = E.look(p, { aspect: width / h, swing: p.swing > 0 ? 1 - p.swing / 0.2 : 1, flip: p.flip, down: p.down, shake: this.fx.shakes[i], dt, big: this.boss?.room === p.room && !['sleep', 'dying'].includes(this.boss.state) ? this.boss : null, tilt: p.dizzy > 0 ? Math.sin(this.clock * 3) * 0.12 : 0 }); E.show(!this.snapping); r.setViewport(left, 0, width, h); r.setScissor(left, 0, width, h); r.render(this.scene, cam); }); this.drawChart(i); return cam;
  }
  drawChart(i) {                                  // the little round map
    const p = this.players[i], { world: w } = this, goal = this.goalOf[i], mate = p.mate, room = q => q.room === p.room; drawMap(this.hud.halves[i].map, p, { solid: (x, z) => w.grid[Math.round(z)]?.[Math.round(x)] ?? 2, shapes: this.dangers.map(q => q.s), spots: [...w.doors.map(q => ({ x: q.x, z: q.z, color: q.open ? '#4dff88' : '#7a6fa5', r: 0.6 })), ...this.things.filter(q => !q.secret && q.label(p)).map(q => ({ x: q.x, z: q.z, color: '#ffe9a8' })), ...this.pickups.map(q => ({ x: q.x, z: q.z, color: '#ff8ac0', r: 0.3 })), ...this.enemies.filter(e => room(e) && e.state !== 'dying').map(e => ({ x: e.x, z: e.z, color: '#ff4b5c', r: e.isBoss ? 0.9 : 0.42 })), ...(goal ? [{ x: goal.x, z: goal.z, color: '#ffc93c', r: 0.5, always: true }] : []), ...(mate ? [{ x: mate.x, z: mate.z, color: HEROES[1 - i].css, r: 0.5, always: true }] : [])] });
  }
  resize() { if (this.renderer.xr.isPresenting) return; const w = innerWidth, h = innerHeight; this.size = { w, h }; this.renderer.setPixelRatio(this.retro ? Math.min(1, 200 / Math.min(w, h)) : this.quality); this.renderer.setSize(w, h, false); }
  // Draw the same world twice: left half through Pip's camera, right half through Pom's.
  draw(dt) {
    this.applyView(); this.live?.update();
    const { w, h } = this.size, r = this.renderer, title = this.state === 'title', views = title || this.alone !== null ? 1 : this.count, vw = views === 1 ? w : Math.floor(w / 2); r.setScissorTest(true);
    if (this.ending) { this.ending.draw(r, w, h); return; } if (this.state === 'workshop') { this.workshop.draw(r, w, h, dt); return; }
    for (let k = 0; k < views; k++) {
      const i = title ? 0 : this.alone ?? k, cam = this.cameras[i], look = this.looks[i], p = this.players[i], left = k * vw, width = k === views - 1 ? w - left : vw, aspect = width / h; if (p?.first) { this.label(i, this.drawFirst(i, left, width, h, dt), width, h, true); continue; } if (cam.aspect !== aspect) { cam.aspect = aspect; cam.updateProjectionMatrix(); }
      let tx = title ? 8 : p.x, tz; const B = this.boss, lean = B && !title && B.room.awake && !B.room.cleared && p.room === B.room ? Math.max(-2.2, Math.min(0.6, (B.z - p.z) * 0.42)) : 0; tz = title ? 18.3 : p.z - 0.4 + lean;      // lean towards the boss, so it is not hidden behind its own health bar
      const map = !title && this.extra?.wide; if (map) { const k = Math.max(0, 1 - 34 / (map.w / (2 * Math.tan(T.MathUtils.degToRad(16)) * aspect))); tx = map.x + (tx - map.x) * k * 1.4; tz = map.z + (tz - map.z) * k * 0.5; }
      look.x += (tx - look.x) * Math.min(1, dt * 7); look.z += (tz - look.z) * Math.min(1, dt * 7);
      const tan = Math.tan(T.MathUtils.degToRad(16)), wide = !title && this.extra?.wide, all = wide && wide.w / (2 * tan * aspect), far = wide ? Math.min(34, Math.max(all, wide.h / (2 * tan))) : title ? Math.max(8.5, 5 / (tan * aspect)) : Math.max(11.4 / (2 * tan * aspect), views === 1 ? 17.5 : 14.5), tilt = title ? 0.42 : 0.96, s = this.fx.shakes[i], jx = (Math.random() - 0.5) * s, jz = (Math.random() - 0.5) * s;
      cam.position.set(look.x + jx, Math.sin(tilt) * far + (title ? 1 : 0), look.z + Math.cos(tilt) * far + jz); cam.lookAt(look.x + jx, title ? 0.2 : 0.4, look.z + jz); cam.updateMatrixWorld();
      const sx = Math.round(look.x), sz = Math.round(look.z); this.sun.position.set(sx - 7, 20, sz + 6); this.sun.target.position.set(sx, 0, sz); this.sun.target.updateMatrixWorld();
      r.setViewport(left, 0, width, h); r.setScissor(left, 0, width, h); r.render(this.scene, cam);
      if (!title) this.label(i, cam, width, h, false);
    }
    if (!title) this.hud.update(dt);
  }
  label(i, cam, width, h, first) {
      const v = new T.Vector3(), toScreen = (x, y, z) => { v.set(x, y, z).project(cam); const behind = v.z > 1, q = { x: (v.x + 1) / 2 * width, y: (1 - v.y) / 2 * h }; q.seen = !behind && q.x > -20 && q.x < width + 20 && q.y > 0 && q.y < h; return q; }; this.fx.placeText(i, toScreen); this.live?.view(i, toScreen, i ? this.size.w - width : 0, width, first); this.hud.place(i, toScreen, width, h, first);
  }
}

// The tests want everything to be here from the start.
function begin() {
  const game = window.pippom = new Game(), q = new URLSearchParams(location.search); game.manual = q.has('manual'); game.quick = game.manual && !q.has('skits'); if (q.has('take')) game.take = Number(q.get('take')) || 0;       // ?take=2: the films as they are the third time
  if (q.has('floor') || q.has('ending')) { game.save = () => {}; game.sandbox = true; if (MODES[q.get('mode')]) game.modeName = q.get('mode'); if (q.has('players')) { game.count = q.get('players') === '1' ? 1 : 2; game.input.solo = game.solo; document.body.classList.toggle('solo', game.solo); } game.stats = game.fresh(); if (q.has('outfit')) game.stats.forEach(s => { s.outfits = Object.keys(OUTFITS); if (OUTFITS[q.get('outfit')]) s.outfit = q.get('outfit'); }); if (q.has('friend')) game.stats.forEach(s => { s.friend = 1; });
    if (q.has('golden')) game.golden = [true, true];                        // &golden: nothing can hurt you
    if (q.has('camera')) progress.found.camera = true;                     // &camera: with the camera
    if (q.has('ghost')) game.ghosts = true;                                 // &ghost: in ghost mode
    // &again: as if you have won before (&again=2: twice). &cat, &magic: you have them already. &level=15: a stronger elf. &boss: start in the boss's room.
    if (q.has('again')) { game.won = true; game.round = Number(q.get('again')) || 1; } const level = Math.min(60, Math.floor(Number(q.get('level'))) || 1);
    game.stats.forEach(s => { if (level > 1) { s.level = level; s.xp = xpFor(level - 1); s.sword += level; s.maxHealth += level * 6; } if (q.has('cat')) s.pet = true; if (q.has('magic')) { s.spells = Object.keys(SPELLS); s.spell = s.spells[0]; s.weapons = ['sword', 'wand', 'boomerang', 'staff']; } });
    game.startFloor(q.has('ending') ? (['dark', 'krampus'].includes(q.get('ending')) ? LAST : MAIN - 1) : Math.min(OLE, Math.max(0, Number(q.get('floor')) - 1 || 0)), q.get('stage') || ''); const R = game.world.rooms.boss; if (q.has('boss')) game.players.forEach((p, i) => { p.x = R.x + (i ? 1 : -1); p.z = R.z1 - 1; }); }   // ?floor=3 looks around without touching the save
  if (GAMES[q.get('game')] || q.get('game') === 'catapult') { game.save = () => {}; game.everything = q.has('hundred'); game.sandbox = true; if (q.has('players')) game.setCount(q.get('players') === '1' ? 1 : 2); game.stats.forEach(s => { if (q.has('cat')) s.pet = true; }); game.startExtra(q.get('game')); }      // ?game=tower: one of the games in extras.js
  if (q.has('advent')) { game.save = () => {}; game.sandbox = true; game.openAdvent(Math.max(1, Math.min(24, Number(q.get('advent')) || 24))); }      // ?advent=5: the Advent calendar, as if it were the 5th
  if (q.has('ending')) { const go = () => { game.input.onAny = unlock; unlock(); if (!game.ending) q.get('ending') === 'krampus' ? game.finishDark() : game.film(); }; if (game.manual) go(); else { game.hud.banner('The end', 'Tap or press a key to watch', 999); game.input.onAny = go; } }      // ?ending shows only the film. Browsers want a tap before they play sound.
  if (!game.sandbox && (!game.manual || q.has('rescue'))) rescue(game);        // everything gone? There is a spare copy
  navigator.storage?.persist?.().catch(() => {});                         // please do not throw our saved games away
  let last = performance.now(), extra = 0, slow = 0;
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000); last = now; if (game.vr?.on) return; game.input.readPads(); if (game.trial) { game.trial.work(12); return; }
    if (game.manual) return; extra += dt; while (extra >= 1 / 60) { game.step(1 / 60); extra -= 1 / 60; } game.draw(dt); tickMusic();
    slow = dt > 0.026 ? slow + dt : Math.max(0, slow - dt); if (slow > 3 && game.quality > 1) { game.quality = Math.max(1, game.quality - 0.35); slow = 0; game.resize(); }      // a slow tablet gets a slightly softer picture
    if (slow > 6 && game.fine?.on && !game.heavy && game.state === 'playing') { game.heavy = true; game.hud.toastAll('High res is a bit slow here. Press ✨ to turn it off.', 6); }
  }
  requestAnimationFrame(frame);
  if (q.has('fine') || (get(FINE) === 'on' && !game.manual)) game.setFine(true, false);      // ?fine: with High res
  // Is there a headset? Only then do we get vr.js, and the title page has one more button.
  navigator.xr?.isSessionSupported?.('immersive-vr').then(async ok => { if (ok) game.vr = new (await import('./vr.js')).VR(game); }).catch(() => { /* then it is the normal page */ });
  if (game.manual) { game.live = new (part('live'))(game); game.workshop = new (part('shop'))(game); }
}
if (new URLSearchParams(location.search).has('manual')) need(ALL).then(begin); else if (Number(new URLSearchParams(location.search).get('floor')) > GLITCH) need([Number(new URLSearchParams(location.search).get('floor')) > SPAIN ? 'spain' : 'glitch', 'ghost', 'skit']).then(begin); else if (new URLSearchParams(location.search).has('ghost')) need(['ghost']).then(begin); else { begin(); quietly(VOICES); }
