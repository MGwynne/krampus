// ---------------------------------------------------------------------------
// game.js: the main loop, and the rules that join everything together.
//
// game.state is always one of:
//   title -> playing <-> paused | cards (level-up or reward) | moving (between rooms)
//   playing -> falling -> gameover        playing -> victory
//
// step(dt) runs the rules; draw() draws the picture. They are separate, so tests
// can run the rules quickly without drawing anything.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { TWISTS, newTwist, tell } from './twists.js';
import { ENEMIES, DIFFICULTY, HAZARDS, RUSH, ITEMS, UPGRADES, ROOM_CHEST_CHANCE, HEART_DROP_CHANCE, HEART_DROP_HEAL, BOSSES, USUAL } from './config.js';
import { FLOORS } from './floors.js';
import { BUILD, chest, heartShape, add, pivot, outline } from './models.js';
import { throne } from './themes.js';
import { Room, DIRS } from './room.js';
import { Eyes, drawMap } from './eyes.js';
import { view } from './actor.js';
import { Player, newStats } from './player.js';
import { Enemy } from './enemies.js';
import { Boss } from './bosses.js';
import { Items } from './items.js';
import { Hazards } from './hazards.js';
import { Dark } from './dark.js';
import { Watcher } from './watcher.js';
import { Secrets, secretRoom, hideSecret, progressText, flyHome } from './secrets.js';
import { hardDone, finishHard, trophy, bestTime, saveTime, clock, hero, keepHero } from './progress.js';
import { growth } from './stronger.js';
import { setupPuzzle, goalText } from './puzzles.js';
import { FX } from './fx.js';
import { HUD, ICONS } from './hud.js';
import { Input } from './input.js';
import { VR } from './vr.js';
import { pick, inside, dist } from './actor.js';
import { sfx, music, tickMusic, unlock, toggleMute, muted } from './audio.js';

const $ = id => document.getElementById(id);
const MONSTERS = { g: 'grunt', s: 'sprite', n: 'nutcracker', p: 'pudding', t: 'turkey', b: 'gremlin' };
const SAVE = 'krampus-save';
const load = () => { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.stats && FLOORS[s.floor] && DIFFICULTY[s.difficulty] ? s : null; } catch { return null; } };
const unlocked = mode => mode === 'rush' ? !!trophy() : mode !== 'extreme' || hardDone();
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);

export class Game {
  constructor() {
    this.renderer = new T.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.renderer.toneMapping = T.NeutralToneMapping; this.renderer.toneMappingExposure = 1.05;
    this.scene = new T.Scene(); this.cover = new T.PerspectiveCamera(32, 1, 1, 90); this.flat = new T.OrthographicCamera(-1, 1, 1, -1, 1, 90); this.camera = this.flat;
    this.sky = new T.HemisphereLight(0xffffff, 0x888888, 1.7); this.sun = new T.DirectionalLight(0xffffff, 2.1);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03; this.sun.position.set(-3, 14, 5);
    Object.assign(this.sun.shadow.camera, { left: -12, right: 12, top: 9, bottom: -9, near: 1, far: 32 });
    this.lamps = [0, 1, 2, 3].map(() => new T.PointLight(0xffffff, 4, 6, 1.6));
    this.scene.add(this.sky, this.sun, this.sun.target, ...this.lamps);
    this.fx = new FX(this.scene, $('floats')); this.input = new Input(); this.hud = new HUD(this); this.items = new Items(this);
    this.enemies = []; this.things = []; this.pickups = []; this.timers = []; this.cardQueue = []; this.hazards = null;
    this.levelUps = 0; this.clock = 0; this.difficulty = 'normal'; this.state = 'title'; this.target = new T.Vector3(); this.eyesOn = false; try { this.eyesOn = localStorage.getItem('krampus-view') === 'eyes'; } catch { /* private mode */ } this.eyes = new Eyes(this.scene); this.vr = new VR(this);
    this.bindMenus();
    addEventListener('resize', () => this.resize()); this.resize();
    this.showTitle();
  }
  get rush() { return this.difficulty === 'rush'; }          // five bosses in a row; never touches the save
  // An elf who plays again keeps his level, so the monsters have been training too: more of them, tougher, and worth more XP.
  get twist() { return this.rush ? undefined : TWISTS[this.stats?.twist]; }
  get diff() { const d = this.level, t = this.twist; return t ? { ...d, health: d.health * (t.hp || 1), damage: d.damage * (t.damage || 1), xp: (d.xp || 1) * (t.xp || 1), more: (d.more || 0) + (t.extra || 0) } : d; }
  get level() { const d = DIFFICULTY[this.difficulty], over = this.stats?.over; if (!over || this.rush) return d; const g = growth(over); return { ...d, health: d.health * g.health, damage: d.damage * g.damage, rest: d.rest / g.pace, xp: g.xp, more: g.extra }; }
  after(seconds, fn) { this.timers.push({ t: seconds, fn }); }

  // ------------------------------------------------------------- the rules ---
  step(dt) {
    this.clock += dt;
    if (this.state === 'moving') { this.stepMove(dt); return; }
    if (this.state === 'title') { this.room.update(dt); this.fx.update(dt); this.titleTick(dt); return; }
    if (!['playing', 'falling', 'victory'].includes(this.state)) return;       // paused and menus: nothing moves
    const { player, room } = this;
    if (this.state === 'playing') {
      player.update(dt);
      for (const e of [...this.enemies]) e.update(dt);
      this.keepApart();
      this.items.update(dt);
      this.hazards?.update(dt); this.dark?.update(dt); this.watcher?.update(dt); this.secrets?.update(dt);
      this.checkThings();
      this.checkDoors();
    } else player.animate(dt);
    room.update(dt); this.fx.update(dt); this.stepPickups(dt);
    for (const t of this.things) t.tick?.(this.clock, dt);
    for (const t of [...this.timers]) if ((t.t -= dt) <= 0) { this.timers.splice(this.timers.indexOf(t), 1); t.fn(); }
    if (this.state === 'playing') this.nextCards();
  }
  keepApart() {                                    // bodies push each other out of the way
    const p = this.player, list = this.enemies;
    for (let i = 0; i < list.length; i++) {
      const a = list[i];
      if (a.state === 'attack' || a.state === 'dying') continue;
      const still = a.state === 'hidden' || a.isBoss;
      let d = Math.hypot(a.x - p.x, a.z - p.z) || 0.01, over = a.radius + p.radius - d;
      if (over > 0) { const m = still ? p : a, s = still ? -1 : 1; this.room.move(m, (a.x - p.x) / d * over * s, (a.z - p.z) / d * over * s, m.flies); }
      for (let j = i + 1; j < list.length; j++) {
        const b = list[j]; d = Math.hypot(a.x - b.x, a.z - b.z) || 0.01; over = a.radius + b.radius - d;
        if (over > 0 && b.state !== 'attack') { const m = still ? b : a, s = still ? -1 : 1; if (m.state !== 'hidden' && !m.isBoss) this.room.move(m, (a.x - b.x) / d * over * s, (a.z - b.z) / d * over * s, m.flies); }
      }
      if (!still) for (const b of this.room.bumpers) { d = Math.hypot(a.x - b.x, a.z - b.z) || 0.01; over = b.r + a.radius - d; if (over > 0) this.room.move(a, (a.x - b.x) / d * over, (a.z - b.z) / d * over, a.flies); }
    }
  }
  // Which chest / switch / door is close enough to use?
  checkThings() {
    this.things = this.things.filter(t => !t.gone);
    const p = this.player; let best = null, bd = 99;
    for (const t of this.things) { const d = Math.hypot(t.x - p.x, t.z - p.z); if (t.label && d < (t.range || 1.45) && d < bd) { best = t; bd = d; } }
    this.near = best;
    if (this.input.take('use') && best) best.use();
  }
  checkDoors() {
    const p = this.player;
    for (const d of Object.values(this.room.doors)) {
      const v = DIRS[d.dir], along = (p.x - d.x) * v.x + (p.z - d.z) * v.z, across = Math.abs((p.x - d.x) * v.z) + Math.abs((p.z - d.z) * v.x);
      if (along > -0.3 && across < 1.6 && d.open) { this.goThrough(d); return; }
      if (d.locked && along > -1.4 && across < 1.6 && !(d.told > this.clock)) { d.told = this.clock + 6; this.hud.toast(this.floorState.puzzle.hasKey && d.lock === 'key' ? 'You have the key! Press F to unlock.' : this.floor.puzzle.hint); }
    }
  }

  // ------------------------------------------------------- floors and rooms ---
  newGame(difficulty, keep = this.keep) {
    const h = difficulty !== 'rush' && keep && hero(); this.difficulty = difficulty; this.stats = newStats(); if (h) Object.assign(this.stats, h.stats, { defeated: 0, time: 0, reindeer: [], secret: null, round: (h.stats.round || 1) + 1 });
    if (this.diff.secrets) this.stats.secret = hideSecret(); if (this.rush) Object.assign(this.stats, RUSH); this.startFloor(0); }
  continueGame() { const s = load(); if (!s) return; this.difficulty = s.difficulty; this.stats = { ...newStats(), ...s.stats }; this.startFloor(s.floor, true); }
  save(floor = this.floorIndex) { if (this.rush) return; try { localStorage.setItem(SAVE, JSON.stringify({ floor, difficulty: this.difficulty, stats: this.stats })); } catch { /* private mode */ } }

  startFloor(i, again = false) {                   // again = the same floor once more, with the same monsters
    if (!again) this.stats.over = this.stats.round > 1 ? Math.max(0, this.stats.level - USUAL[i]) : 0; if (!again) this.stats.twist = this.stats.round > 1 && !this.manual ? newTwist(this.stats.twist) : null;      // play again, and every floor has a surprise
    this.floorIndex = i; this.floor = FLOORS[i];
    this.stats.health = this.stats.maxHealth; this.save();
    this.floorState = { rooms: {}, puzzle: { hasKey: false, done: [], carrying: null, solved: false } };
    this.levelUps = 0; this.cardQueue = [];
    if (this.player) this.scene.remove(this.player.root);
    this.player = new Player(this, this.stats); this.scene.add(this.player.root);
    this.hud.open(null); document.body.classList.add('in-game');
    if (this.rush) return this.move(() => { this.enterRoom('boss', this.wayInto('boss')); if (!i && !this.stats.item) this.after(0.2, () => this.offer('Choose your special item', shuffle(Object.keys(ITEMS)).slice(0, 3).map(id => this.itemCard(id)))); });
    this.move(() => { this.enterRoom(this.floor.start, null); this.hud.banner(`Floor ${i + 1}`, this.floor.name); this.after(2.6, () => this.hud.toast(this.twist ? tell(this.twist) : this.diff.hazards ? HAZARDS[this.floor.theme].text : this.floor.intro, 5)); if (this.stats.over) this.after(this.diff.secrets ? 14.5 : 8, () => this.hud.toast('💪 You are stronger, so the monsters have been training too! They give more XP.', 5)); if (this.diff.secrets) this.after(8, () => this.hud.toast(i ? `One reindeer is hidden on this floor. ${progressText(this.stats)}` : 'Legend says five reindeer are locked in here... and that there is a secret room, somewhere.', 6)); });
  }
  wayInto(id) { return Object.values(this.floor.rooms).flatMap(r => Object.entries(r.doors)).find(([, d]) => d.to === id)?.[0]; }
  // Fade to black, change something, fade back in.
  move(change) { this.state = 'moving'; this.fade = 0; this.change = change; }
  stepMove(dt) {
    this.fade += dt / 0.22;
    if (this.fade >= 1 && this.change) { const c = this.change; this.change = null; c(); }
    if (this.fade >= 2) this.state = 'playing';
    $('fade').style.opacity = this.fade >= 2 ? 0 : 1 - Math.abs(1 - this.fade);
  }
  goThrough(d) { sfx('door'); this.move(() => this.enterRoom(d.to, d.dir)); }

  clearRoom() {
    this.hazards?.dispose(); this.dark?.dispose(); this.hazards = this.dark = this.watcher = this.secrets = null;
    if (this.room) { this.scene.remove(this.room.group); this.room.dispose(); }
    this.fx.clear(); this.items.clear(); this.hud.toastTime = 0;
    this.enemies.forEach(e => this.scene.remove(e.root)); this.pickups.forEach(p => this.scene.remove(p.obj));
    this.extras?.forEach(o => this.scene.remove(o));
    this.enemies = []; this.things = []; this.pickups = []; this.timers = []; this.extras = []; this.boss = null; this.near = null;
  }
  buildRoom(def, themeName, seed) {
    this.clearRoom();
    const room = this.room = new Room(def, themeName, seed), t = room.theme;
    this.scene.add(room.group); this.scene.background = new T.Color(t.bg); this.scene.fog = null;
    this.sky.color.set(t.sky); this.sky.groundColor.set(t.earth); this.sun.color.set(t.sun);
    this.lamps.forEach((l, i) => { l.color.set(t.lamp); l.position.set((i % 2 ? 1 : -1) * (room.W / 2 - 2.2), 1.7, (i < 2 ? -1 : 1) * (room.H / 2 - 2.2)); });
    this.frameRoom();
    return room;
  }
  enterRoom(id, dir) {
    const secret = id === 'secret', def = secret ? secretRoom(this.stats.secret.room) : this.floor.rooms[id], ids = Object.keys(this.floor.rooms), room = this.buildRoom(def, secret ? 'workshop' : this.floor.theme, this.floorIndex * 10 + ids.indexOf(id));
    const st = this.floorState.rooms[id] ??= { cleared: false, chest: null };
    this.roomId = id; this.roomState = st; room.cleared = st.cleared;
    // Put the elf just inside the door it came through.
    const at = dir ? room.doors[DIRS[dir].back] ?? { x: this.stats.secret.x, z: -room.H / 2 + 0.5 } : room.mark('@'), v = dir ? DIRS[dir] : { x: 0, z: 0 };
    Object.assign(this.player, { x: at.x + v.x * 1.25, z: at.z + v.z * 1.25, bumpX: 0, bumpZ: 0, slideX: 0, slideZ: 0 });
    if (this.diff.hazards && !secret) this.hazards = new Hazards(this, room, this.floor.theme, this.floorIndex * 10 + ids.indexOf(id) + 1);
    if (dir) this.player.angle = Math.atan2(v.x, v.z); else if (this.eyesOn || this.vr.on) { const d = Object.values(room.doors)[0]; if (d) this.player.angle = Math.atan2(d.x - at.x, d.z - at.z); }      // start by looking at a door
    this.player.animate(0);
    if (id === 'boss' && this.floor.boss === 'krampus') { const g = new T.Group(); throne(g); outline(g); g.position.set(0, 0, -room.H / 2 + 1.3); room.group.add(g); }

    if (!st.cleared) {
      for (const m of room.marks) if (MONSTERS[m.ch]) this.addEnemy(MONSTERS[m.ch], m.x, m.z);
      this.addExtras(room.marks.filter(m => MONSTERS[m.ch]));
      const x = room.mark('X');
      if (x) { this.boss = new Boss(this, this.floor.boss, x.x, x.z); this.enemies.push(this.boss); this.scene.add(this.boss.root); if (this.boss.state === 'hidden') this.hud.toast('What a lovely giant pudding. Nothing strange about it at all.', 4); else { this.bossIntro(this.boss); sfx('intro'); } }
    }
    setupPuzzle(this, room);
    const c = room.mark('C');
    if (c && !st.chest && !(secret && this.stats.secret.looted)) st.chest = { x: c.x, z: c.z, kind: secret ? 'secret' : 'vault', open: false };
    if (st.chest) this.putChest(st.chest, false);
    if (st.exit) this.putExit(st.exit);
    for (const d of Object.values(room.doors)) if (d.lock === 'key') this.things.push({ x: d.x - DIRS[d.dir].x * 0.6, z: d.z - DIRS[d.dir].z * 0.6, range: 1.7, get label() { return d.locked && room.cleared ? 'Unlock' : ''; }, use: () => { if (this.floorState.puzzle.hasKey) this.solvePuzzle(); else { sfx('bad'); this.hud.toast(this.floor.puzzle.hint); } } });
    if (this.diff.secrets && !secret && id !== 'boss') this.secrets = new Secrets(this, room, id);
    if (this.diff.hazards && !secret) {
      const { dark, watched } = HAZARDS[this.floor.theme];
      if (watched && this.enemies.length) this.watcher = new Watcher(this, room);
      if (dark && id !== 'boss') { this.dark = new Dark(this, room); if (!this.dark.found && id !== this.floor.start && !st.cleared) this.hud.toast('If only the elf had something to see with...', 4); }
    }
    if (!this.enemies.length) this.roomCleared(true); else this.updateDoors(true);
    music(this.boss ? 'boss' : 'dungeon');
    this.refreshGoal();
  }
  refreshGoal() {
    const ids = Object.keys(this.floor.rooms);
    this.hud.place(this.floor.name, this.floorIndex + 1, this.rush ? `Boss ${this.floorIndex + 1} of 5` : this.roomId === 'secret' ? 'The secret room!' : this.roomId === 'boss' ? 'Boss room' : `Room ${ids.indexOf(this.roomId) + 1} of ${ids.length}`, this.roomId === 'boss' ? (this.roomState.cleared ? 'Open the chest, then take the exit' : 'Defeat the boss!') : goalText(this.floor, this.floorState.puzzle));
  }
  // A door is open when the room is clear and the door is not locked.
  updateDoors(instant) {
    let changed = false;
    for (const d of Object.values(this.room.doors)) {
      const locked = !!d.lock && !this.floorState.puzzle.solved;
      this.room.setLock(d.dir, locked);
      changed = this.room.setDoor(d.dir, this.room.cleared && !locked, instant) || changed;
    }
    if (changed && !instant) sfx('door');
  }
  solvePuzzle() { this.floorState.puzzle.solved = true; sfx('solve'); this.updateDoors(false); this.hud.toast(this.floor.puzzle.done, 4); this.refreshGoal(); }

  roomCleared(already) {
    const st = this.roomState, first = !st.cleared;
    st.cleared = this.room.cleared = true;
    this.updateDoors(already);
    if (!first || already) return;
    this.hud.toast('Room clear!');
    const c = this.room.mark('c');
    if (c && !st.chest && Math.random() < ROOM_CHEST_CHANCE) this.after(0.5, () => { st.chest = { x: c.x, z: c.z, kind: 'room', open: false }; this.putChest(st.chest, true); });
  }

  // --------------------------------------------------------------- fighting ---
  addEnemy(type, x, z) {
    const s = this.room.freeSpot(x, z), t = this.twist, e = new Enemy(this, type, s.x, s.z, t?.speed ? { ...ENEMIES[type], speed: ENEMIES[type].speed * t.speed } : undefined); if (t?.size) { const g = new T.Group(); g.add(...e.root.children); g.scale.setScalar(t.size); e.root.add(g); }
    this.enemies.push(e); this.scene.add(e.root); e.pose(0);
    return e;
  }
  // Hard: more of the same creatures, each two steps from one that is on the map (and never next to the elf).
  addExtras(marks) {
    const { extra, more = 0 } = this.diff, list = marks.slice(0, extra); if (marks.length) for (let i = 0; i < more; i++) list.push(marks[(extra + i) % marks.length]);
    for (const m of list) {
      const spots = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(([a, b]) => ({ x: m.x + a, z: m.z + b })).filter(s => !this.room.blocked(s.x, s.z, 0.45) && !this.enemies.some(e => dist(e, s) < 1));
      const s = spots.sort((a, b) => dist(b, this.player) - dist(a, this.player))[0];
      if (s) this.addEnemy(MONSTERS[m.ch], s.x, s.z);
    }
  }
  enemyDefeated(e) {
    this.enemies = this.enemies.filter(x => x !== e);
    this.stats.defeated++; this.player.gainXp(this.xpOf(e));
    if (e.cfg.splits) for (const s of [-1, 1]) { const q = this.addEnemy('sproutling', e.x + s * 0.6, e.z); q.set('appear'); }
    if (Math.random() < HEART_DROP_CHANCE * (this.twist?.hearts || 1)) this.dropHeart(e.x, e.z);
    if (!this.enemies.length) this.roomCleared(false);
  }
  xpOf(e) { return Math.round(e.cfg.xp * (this.diff.xp || 1)); }
  bossIntro(b) { this.hud.bossStart(BOSSES[b.type]); }
  bossFalling(b) {                                 // the boss is beaten: everything else stops
    this.items.clear();
    for (const e of [...this.enemies]) if (e !== b) { e.set('defeated'); e.warning?.remove(); this.fx.burst(e.x, 0.6, e.z, { n: 14, colors: e.colors }); this.scene.remove(e.root); }
    this.enemies = [b]; this.player.hurtWait = 6;
  }
  bossDefeated(b) {                                // chest + big XP + exit
    this.scene.remove(b.root);
    this.enemies = []; this.boss = null; this.stats.defeated++;
    const st = this.roomState; st.cleared = this.room.cleared = true; this.player.hurtWait = 0; this.player.root.visible = true;
    this.player.gainXp(this.xpOf(b)); this.hud.banner(`${b.cfg.name} defeated!`, `+${this.xpOf(b)} XP`);
    if (this.rush) { this.player.heal(40); this.after(2.6, () => { if (this.floorIndex === FLOORS.length - 1) this.victory(); else this.startFloor(this.floorIndex + 1); }); return; }
    st.chest = { x: -1.8, z: 0.5, kind: 'boss', open: false }; this.putChest(st.chest, true);
    this.after(0.8, () => { st.exit = { x: 1.8, z: 0.5 }; this.putExit(st.exit); sfx('solve'); this.updateDoors(false); this.refreshGoal(); });
    music(this.floorIndex === FLOORS.length - 1 ? 'victory' : 'dungeon');
  }
  // A mince pie or gravy blob: warning circle, flight, sizzle, bang.
  lobPie(x, y, z, tx, tz, r, damage, fuse, obj, colors) {
    const s = this.room.freeSpot(tx, tz, 0.1), shape = { x: s.x, z: s.z, r }, fly = 0.55;
    this.fx.warn(shape, fly + fuse); sfx('throw');
    this.items.lob(obj, x, y, z, s.x, s.z, fly, () => {
      sfx('land');
      this.fx.play(obj, fuse, k => { obj.position.set(s.x, 0.14, s.z); obj.rotation.set(0, 0, 0); obj.scale.setScalar(1 + 0.35 * Math.abs(Math.sin(k * k * 26))); }, () => this.bang(shape, damage, colors));
    });
  }
  groundBlast(x, z, r, damage, time, color = 0xc01fff, sparks = [0xff2b45, 0x6b0f5e, 0xffb0f0]) { const s = { x, z, r }; this.fx.warn(s, time, color); this.after(time, () => this.bang(s, damage, sparks)); }
  bang(s, damage, colors) { sfx('boom'); this.fx.explosion(s.x, s.z, s.r, colors); if (inside(s, this.player.x, this.player.z, 0.1)) this.player.hurt(damage, s.x, s.z); }

  playerDefeated() { this.state = 'falling'; this.input.releaseAll(); sfx('bossDown'); music(null); this.after(1.5, () => { this.state = 'gameover'; this.save(); this.hud.open('gameover'); }); }

  // ------------------------------------------------------- chests, pickups ---
  dropHeart(x, z) { const obj = heartShape(0xff4460, 0.24); this.scene.add(obj); this.pickups.push({ x, z, obj, t: 0 }); }
  stepPickups(dt) {
    for (const h of this.pickups) {
      h.t += dt; h.obj.position.set(h.x, 0.45 + Math.sin(h.t * 4) * 0.08, h.z); h.obj.rotation.y = h.t * 2.5;
      if (h.t > 0.3 && this.stats.health < this.stats.maxHealth && Math.hypot(h.x - this.player.x, h.z - this.player.z) < 0.75) { h.gone = true; this.scene.remove(h.obj); this.player.heal(HEART_DROP_HEAL); }
    }
    this.pickups = this.pickups.filter(h => !h.gone);
  }
  putChest(c, pop) {
    const m = chest(c.kind !== 'room'), r = m.root; r.position.set(c.x, 0, c.z); this.scene.add(r); this.extras.push(r);
    if (c.kind === 'boss') r.scale.setScalar(1.25);
    const size = r.scale.x; m.p.inside.visible = c.open; m.p.lid.rotation.x = c.open ? -1.9 : 0;
    this.room.bumpers.push({ x: c.x, z: c.z, r: 0.5 * size });
    if (pop) { sfx('chestPop'); this.fx.burst(c.x, 0.4, c.z, { n: 20, colors: [0xffc93c, 0xffffff], up: 5 }); this.fx.play(null, 0.45, k => { r.scale.setScalar(size * Math.max(0.01, k < 0.7 ? k / 0.7 * 1.2 : 1.2 - (k - 0.7) / 0.3 * 0.2)); }); }
    this.things.push({ x: c.x, z: c.z, range: 1.7, get label() { return c.open ? '' : 'Open chest'; }, tick: t => { if (!c.open) r.rotation.z = Math.sin(t * 3) > 0.96 ? Math.sin(t * 50) * 0.04 : 0; },
      use: () => {
        c.open = true; sfx('chest'); m.p.inside.visible = true; this.fx.burst(c.x, 0.7, c.z, { n: 36, colors: [0xffc93c, 0xffffff, 0xff6b81, 0x5bff9c], up: 6, speed: 2.5, life: 1.1 });
        this.fx.play(null, 0.35, k => { m.p.lid.rotation.x = -1.9 * k; }); this.after(0.65, () => this.reward(c.kind));
      } });
  }
  reward(kind) {
    const { stats, player } = this, other = shuffle(Object.keys(ITEMS).filter(i => i !== stats.item));
    if (kind === 'secret') { stats.secret.looted = true; for (const k in UPGRADES) UPGRADES[k].apply(stats); sfx('level'); this.save(); this.hud.toast("Santa's own lunch box! You get every upgrade, all at once!", 6); return; }
    if (kind === 'vault') return this.offer('A special item!', [this.itemCard(this.room.def.chestItem), this.keepCard()]);
    if (kind === 'room') {
      const roll = Math.random();
      if (roll < 0.4 && stats.health < stats.maxHealth) { player.heal(40); this.hud.toast('A hot mince pie! +40 health'); }
      else if (roll < 0.7) { player.gainXp(25); this.hud.toast('A book of elf secrets! +25 XP'); sfx('good'); }
      else this.offer('You found a special item!', [this.itemCard(other[0]), this.keepCard()]);
      return;
    }
    player.heal(stats.maxHealth);
    if (this.floorIndex === FLOORS.length - 1) { this.hud.toast('All the stolen presents! Take the way home to save Christmas.', 6); this.party(); return; }
    const u = pick(Object.keys(UPGRADES));
    this.offer('Boss treasure! Choose one', [this.itemCard(other[0]), this.itemCard(other[1]), { ...UPGRADES[u], kind: 'up', take: () => UPGRADES[u].apply(stats) }]);
  }
  itemCard(id) { return { name: ITEMS[id].name, text: ITEMS[id].text, icon: ICONS[id], kind: 'item', take: () => { this.stats.item = id; this.player.itemWait = 0; sfx('item'); this.hud.toast(`${ITEMS[id].name}! Press E to use it.`, 4); } }; }
  keepCard() { const id = this.stats.item; return id ? { name: `Keep ${ITEMS[id].name}`, text: 'Leave the new item behind.', icon: ICONS[id], take() {} } : null; }
  offer(title, cards) { const sub = this.stats.item ? 'You can only carry one item. A new one replaces the old one.' : 'You can use it again and again.'; this.cardQueue.push({ title, sub, cards: cards.filter(Boolean) }); }
  nextCards() {
    if (this.levelUps > 0) {
      this.levelUps--; sfx('level'); this.fx.burst(this.player.x, 0.8, this.player.z, { n: 40, colors: [0xffe27a, 0xffffff, 0x5bff9c], up: 6, speed: 3, life: 1.2 });
      this.cardQueue.unshift({ title: 'Level up!', sub: 'Choose an upgrade', cards: shuffle(Object.keys(UPGRADES)).slice(0, 3).map(k => ({ ...UPGRADES[k], kind: 'up', take: () => UPGRADES[k].apply(this.stats) })) });
    }
    const q = this.cardQueue.shift();
    if (!q) return;
    this.state = 'cards'; this.input.releaseAll();
    this.hud.cards(q.title, q.sub, q.cards, c => { if (this.state !== 'cards') return; c.take(); sfx('menu'); this.hud.open(null); this.input.releaseAll(); this.state = 'playing'; });
  }

  // ----------------------------------------------------------- exit and end ---
  putExit(e) {
    const g = new T.Group(), last = this.floorIndex === FLOORS.length - 1;
    add(g, 'cyl', [0.85, 0.95, 0.12, 28], 0x5a4632, [0, 0.05, 0]); add(g, 'cyl', [0.7, 0.7, 0.14, 28], last ? 0xffe27a : 0x7dffb0, [0, 0.06, 0], { glow: 0.9 });
    const ring = pivot(g, 0, 0.9, 0); add(ring, 'tor', [0.7, 0.08], last ? 0xffc93c : 0x35d07f, [0, 0, 0], { glow: 0.6 }); for (let i = 0; i < 8; i++) add(ring, 'sph', [0.11, 8], [0xff4040, 0xffd23c, 0x4be07a, 0x4da6ff][i % 4], [Math.sin(i * 0.785) * 0.7, Math.cos(i * 0.785) * 0.7, 0.06], { glow: 1 });
    add(ring, 'gem', [0.18], 0xfff1a8, [0, 0.86, 0], { glow: 1.1 });
    outline(g); g.position.set(e.x, 0, e.z); this.scene.add(g); this.extras.push(g); this.fx.ring(e.x, e.z, 2, 0xffe27a, 0.6);
    this.things.push({ x: e.x, z: e.z, range: 1.4, label: last ? 'Go home!' : 'Next floor', tick: (t, dt) => { ring.rotation.y = Math.sin(t) * 0.5; if (Math.random() < dt * 9) this.fx.burst(e.x, 0.3, e.z, { n: 1, colors: [0xffe27a, 0x7dffb0], speed: 0.6, up: 2.4, grav: 0.5, life: 1, spread: 0.5 }); },
      use: () => { sfx('magic'); if (last) this.victory(); else this.startFloor(this.floorIndex + 1); } });
  }
  party() { const pop = () => { if (this.state !== 'playing' && this.state !== 'victory') return; this.fx.burst((Math.random() - 0.5) * 14, 2.5, (Math.random() - 0.5) * 8, { n: 26, colors: [0xe2273b, 0x2fae55, 0xffc93c, 0xffffff, 0x4da6ff], speed: 4, up: 5, size: 0.13, life: 1.6, grav: 5 }); this.after(0.35, pop); }; pop(); }
  victory() {
    if (this.state === 'victory') return;
    this.state = 'victory'; this.input.releaseAll(); if (!this.rush) try { localStorage.removeItem(SAVE); } catch { /* private mode */ }
    let news = '';                                 // looking around with ?floor= never wins anything
    if (!this.visiting && this.difficulty === 'hard' && !hardDone()) { finishHard(); news = '🔓 Extreme mode unlocked! The stronghold has frozen over...'; }
    if (!this.visiting && ['easy', 'normal', 'hard'].includes(this.difficulty)) { const t = saveTime(this.difficulty, this.stats.time); if (!news && !t.first) news = t.best ? `⏱️ A new best ${this.diff.label} time!` : `⏱️ Your best ${this.diff.label} time: ${clock(bestTime(this.difficulty))}`; }
    if (!this.visiting && this.difficulty === 'extreme') { const t = saveTime('extreme', this.stats.time); news = t.first ? '🏆 You beat EXTREME! The elf has earned a golden hat, for ever.' : t.best ? '🏆 A new best Extreme time!' : `🏆 Extreme beaten again! Best time: ${clock(trophy())}`; }
    if (!this.visiting && this.rush) news = saveTime('rush', this.stats.time).best ? '⚡ Boss rush beaten! A new best time!' : `⚡ Boss rush beaten again! Best time: ${clock(bestTime('rush'))}`;
    if (!this.visiting && !this.rush) { keepHero(this.stats, this.difficulty); this.keep = true; } const h = !this.visiting && !this.rush && hero(); $('btn-more').hidden = !h; if (h) $('btn-more').innerHTML = `Play again with your level ${h.stats.level} elf<small>Tougher monsters, more XP, and a surprise on every floor</small>`;
    const home = this.stats.reindeer.length === 5; if (home) flyHome(this);
    $('victory-text').textContent = this.rush ? 'Five bosses, one elf, and a little help from above.' : home ? 'You rescued all five reindeer, and they are flying you home!' : this.diff.secrets ? `Krampus is gone, and every stolen present is on its way home. But you only found ${this.stats.reindeer.length} of the 5 reindeer...` : 'Krampus is gone, and every stolen present is on its way home.';
    $('victory-news').hidden = !news; $('victory-news').textContent = news;
    music('victory'); this.party();
    $('victory-stats').textContent = `${this.diff.label} · level ${this.stats.level} · ${this.stats.defeated} monsters defeated · ${clock(this.stats.time)}`;
    this.after(1.6, () => this.hud.open('victory'));
  }

  // ----------------------------------------------------------- title, menus ---
  showTitle() {
    if (this.player) { this.scene.remove(this.player.root); this.player = null; }
    document.body.classList.remove('in-game');
    this.state = 'title';
    this.buildRoom({ map: FLOORS[4].rooms.boss.map.map(r => r.replace(/X/g, '.')), doors: {}, boss: true }, 'entrance', 3);
    const cast = this.cast = [['krampus', 0, -2.4, 0], [trophy() ? 'goldElf' : 'elf', 0, 2.5, 0.25], ['grunt', -3, 1, 0.6], ['nutcracker', 3.1, 0.7, -0.5], ['turkey', -5, -0.6, 0.7], ['gremlin', 4.9, -0.4, -0.6], ['sprite', 2, -1.6, -0.3], ['pudding', -2.2, -0.9, 0.3]].map(([k, x, z, a]) => { const m = BUILD[k](); m.root.position.set(x, 0, z); m.root.rotation.y = a; m.k = k; this.scene.add(m.root); this.extras.push(m.root); if (m.p.peek) { m.p.peek.visible = false; m.p.lid.rotation.x = -0.6; } return m; });
    cast[1].root.scale.setScalar(1.15);
    this.state = 'title'; this.hud.open('title'); this.refreshTitle(); this.resize(); music('title');
  }
  titleTick() { this.cast.forEach((m, i) => { const s = Math.sin(this.clock * 2.4 + i * 1.3); m.p.body.position.y = (m.k === 'sprite' ? 0.7 : 0) + Math.abs(s) * 0.04; if (m.p.head) m.p.head.rotation.z = s * 0.07; if (m.p.armR) m.p.armR.rotation.x = -0.4 + s * 0.15; if (m.p.armL) m.p.armL.rotation.x = -s * 0.15; if (m.k === 'krampus') m.p.armL.rotation.x = -2.2 + s * 0.2; }); }
  refreshTitle() {
    const s = load(), h = hero(); $('btn-continue').hidden = !s;
    this.keep ??= !!h; $('btn-keep').hidden = !h; $('btn-keep').classList.toggle('on', !!this.keep); if (h) $('btn-keep').innerHTML = this.keep ? `✅ With your level ${h.stats.level} elf<small>He keeps his upgrades. The monsters are tougher too! Tap for a new elf.</small>` : `🧝 With a new elf<small>Tap to use your level ${h.stats.level} elf instead.</small>`;
    if (s) $('continue-info').textContent = `Floor ${s.floor + 1} · level ${s.stats.level} · ${DIFFICULTY[s.difficulty].label}`;
    for (const mode in DIFFICULTY) $(`btn-${mode}`).textContent = `${h && this.keep && mode !== 'rush' ? 'Play again' : s ? 'New game' : 'Start'}: ${DIFFICULTY[mode].label}`;
    $('trophy').hidden = !trophy(); $('trophy').textContent = `🏆 Extreme champion · best time ${clock(trophy())}`;
    $('btn-rush').hidden = !unlocked('rush'); $('btn-rush').innerHTML = `⚡ Boss rush<small>${bestTime('rush') ? `Best time ${clock(bestTime('rush'))}` : 'All five bosses in a row'}</small>`;
    const lock = $('btn-extreme'); lock.disabled = !unlocked('extreme'); if (lock.disabled) lock.innerHTML = '🔒 Extreme<small>Finish Hard to unlock</small>';
  }
  pause(on = this.state === 'playing') {
    if (on && this.state === 'playing') { this.state = 'paused'; this.input.releaseAll(); $('secrets').hidden = !this.diff.secrets; $('secrets').textContent = this.diff.secrets ? progressText(this.stats) : ''; this.hud.open('pause'); }
    else if (!on && this.state === 'paused') { this.state = 'playing'; this.input.releaseAll(); this.hud.open(null); }
  }
  bindMenus() {
    const click = (id, fn) => $(id).addEventListener('click', () => { sfx('menu'); fn(); $(id).blur(); });
    // Starting again wipes the save, so ask once more first.
    const sure = (id, fn, needed = () => true) => { let armed = 0; click(id, () => { if (needed() && Date.now() > armed) { armed = Date.now() + 4000; const b = $(id), old = b.textContent; b.textContent = 'Sure? This wipes your save'; setTimeout(() => { if (b.textContent.startsWith('Sure')) b.textContent = old; }, 4000); } else { armed = 0; fn(); } }); };
    click('btn-continue', () => this.continueGame());
    for (const mode in DIFFICULTY) sure(`btn-${mode}`, () => this.newGame(mode), () => mode !== 'rush' && !!load());
    click('btn-resume', () => this.pause(false)); click('btn-floor', () => this.startFloor(this.floorIndex, true)); click('btn-keep', () => { this.keep = !this.keep; this.refreshTitle(); }); click('btn-more', () => this.newGame(hero().difficulty, true)); click('btn-title', () => this.showTitle());
    sure('btn-restart', () => this.newGame(this.difficulty, this.stats.round > 1), () => !this.rush); 
    click('btn-retry', () => this.startFloor(this.floorIndex, true)); click('btn-again', () => this.showTitle()); click('btn-over-title', () => this.showTitle());
    click('btn-pause', () => this.pause()); const m = () => $('btn-mute').classList.toggle('off', muted); click('btn-view', () => this.switchView()); click('btn-mute', () => { toggleMute(); m(); }); m();
    // The on-screen controls button: for when the keyboard is detached.
    let touch = false; try { touch = localStorage.getItem('krampus-touch') === '1'; } catch { /* private mode */ }
    const apply = () => { document.body.classList.toggle('touch', touch); $('btn-touch').classList.toggle('on', touch); this.resize(); };
    click('btn-touch', () => { touch = !touch; try { localStorage.setItem('krampus-touch', touch ? '1' : '0'); } catch { /* private mode */ } if (!touch) this.input.releaseAll(); apply(); }); apply();
    this.input.bindTouch($('pad'), document.querySelectorAll('.round'));
    this.input.onAny = unlock;
    this.input.onAction = a => {
      if (a === 'mute') { toggleMute(); m(); }
      else if (a === 'view') this.switchView();
      else if (a === 'pause') this.pause();
      else if (this.hud.menu) this.hud.key(a);
    };
    const away = () => { if (!this.vr.on && !this.vr.busy) this.pause(true); }; addEventListener('blur', away); document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });      // a headset takes the page away, and says itself when you stop looking
  }

  // ---------------------------------------------------------------- drawing ---
  // From above, or through the elf's own eyes. You can change at any moment, even in the middle of a fight.
  switchView() {
    this.eyesOn = !this.eyesOn; try { localStorage.setItem('krampus-view', this.eyesOn ? 'eyes' : 'above'); } catch { /* private mode */ } this.input.releaseAll(); this.applyView(); sfx('magic');
    this.hud.toast(this.eyesOn ? "The elf's own eyes! Left and right turn, up walks. V or 👁 goes back." : 'Back to the view from above.', 3.5);
  }
  applyView() {
    const on = this.vr.on || this.eyesOn && !!this.floorState && !['title', 'victory'].includes(this.state); $('btn-view').classList.toggle('on', this.eyesOn);
    if (on === view.first && !!this.room?.first === on) return;
    view.first = this.input.both = on; document.body.classList.toggle('first', on); this.room.setFirst(on); if (!on && !this.dark) this.scene.fog = null; this.dark?.update(0); this.frameRoom();
  }
  resize() {
    if (this.renderer.xr.isPresenting) return; const w = innerWidth, h = innerHeight; this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.renderer.setSize(w, h, false);
    if (this.room) this.frameRoom();
  }
  // A flat, 2D-style view. There is no perspective: every tile is a perfect square and
  // everything stays the same size wherever it is, exactly like sprites on a Scratch stage:
  //   screen x = x * tile size          screen y = z * tile size (height nudges things up)
  frameRoom() {
    const w = innerWidth, h = innerHeight;
    if (view.first) return;                        // the camera in the elf's head needs no framing
    if (this.state === 'title') {                  // only the title picture uses a normal 3D camera
      this.camera = this.cover; this.cover.aspect = w / h; this.cover.updateProjectionMatrix();
      this.target.set(0, 1.5, 0); this.eye = new T.Vector3(0, 4.3, Math.max(13, 21 * h / w)); return;
    }
    const { W, H } = this.room, tilt = 1.02, lift = 1 / Math.tan(tilt), top = 76, wall = 1.6 * lift;
    const tile = this.tile = Math.min((w - 8) / W, (h - top - 6) / (H + wall)), cam = this.camera = this.flat;
    const z = -(wall / 2) - top / 2 / tile;         // centre of the picture, leaving room for the HUD
    Object.assign(cam, { left: -w / 2 / tile, right: w / 2 / tile, top: h / 2 / tile * Math.sin(tilt), bottom: -h / 2 / tile * Math.sin(tilt) }); cam.updateProjectionMatrix();
    this.target.set(0, 0, z); this.eye = new T.Vector3(0, Math.sin(tilt) * 40, z + Math.cos(tilt) * 40);
  }
  toScreen(x, y, z) { const v = new T.Vector3(x, y, z).project(this.camera); return { behind: v.z > 1, x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight }; }
  draw(dt) {
    this.applyView(); if (view.first) return this.drawFirst(dt);
    const s = this.fx.shake, r = () => (Math.random() - 0.5) * s, sway = this.state === 'title' ? Math.sin(this.clock * 0.3) * 1.2 : 0;
    this.camera.position.set(this.eye.x + r() + sway, this.eye.y + r(), this.eye.z + r()); this.camera.lookAt(this.target);
    this.renderer.render(this.scene, this.camera);
    this.drawWords(dt);
  }
  drawFirst(dt) {
    const p = this.player, { root } = p, was = root.visible; this.camera = this.eyes.camera; this.holdSword();
    this.eyes.look(p, { aspect: innerWidth / innerHeight, swing: p.swingAnim, flip: p.flip, down: !!p.fallen, shake: this.fx.shake, dt, big: this.boss && !['hidden', 'dying'].includes(this.boss.state) ? this.boss : null });
    root.visible = false; this.eyes.show(true); this.renderer.render(this.scene, this.camera); this.eyes.show(false); root.visible = was; this.drawChart(); this.drawWords(dt);
  }
  holdSword() { const p = this.player, santa = p.santaTime > 0; this.eyes.hold(p.p, santa || !trophy() ? (santa ? 0xd8283f : 0x2f9d55) : 0xffc93c, 0xffffff); }
  drawChart() {                                    // the little round map
    const p = this.player, { room } = this, gold = '#ffc93c', off = [((room.W - 1) / 2) % 1, ((room.H - 1) / 2) % 1]; drawMap($('map'), p, { off, solid: (x, z) => { const s = room.solid[Math.round(z + (room.H - 1) / 2)]?.[Math.round(x + (room.W - 1) / 2)]; return s === 1 ? 2 : s ? 1 : 0; }, shapes: this.fx.timed.filter(h => h.shape && !h.dead).map(h => h.shape), spots: [...Object.values(room.doors).map(d => ({ x: d.x, z: d.z, color: d.open ? '#4dff88' : '#7a6fa5', r: 0.6 })), ...this.things.filter(t => t.label && !(this.dark && !t.obj)).map(t => ({ x: t.x, z: t.z, color: gold })), ...this.pickups.map(q => ({ x: q.x, z: q.z, color: '#ff8ac0', r: 0.3 })), ...this.enemies.filter(e => e.state !== 'hidden').map(e => ({ x: e.x, z: e.z, color: '#ff4b5c', r: e.isBoss ? 0.9 : 0.42 }))] });
  }
  drawWords(dt) {
    this.fx.placeText((x, y, z) => this.toScreen(x, y, z)); this.tickWords(dt);
    const n = this.state === 'playing' && this.near; this.hud.prompt(n ? n.label : '', n && (view.first ? { x: innerWidth / 2, y: innerHeight * 0.6 } : this.toScreen(n.x, 1.75, n.z))); document.body.classList.toggle('can-use', !!n);
  }
  tickWords(dt) { if (this.floorState && this.room && this.state !== 'title') { this.hud.update(dt); if (this.state === 'playing') this.refreshGoal(); } tickMusic(); }      // VR needs this part too
  // Jump to any floor (1-5) and room with sensible stats. Never saves, so it cannot spoil a real run.
  jump(floor, room = null, item = null, mode = 'normal') {
    this.save = () => {}; this.visiting = true;
    this.difficulty = DIFFICULTY[mode] ? mode : 'normal'; this.stats = newStats(); this.stats.item = item in ITEMS ? item : null;
    if (this.diff.secrets) this.stats.secret = hideSecret(); if (this.rush) Object.assign(this.stats, RUSH);
    this.stats.swordDamage += (floor - 1) * 3; this.stats.maxHealth += (floor - 1) * 20; this.startFloor(floor - 1);
    const way = Object.values(this.floor.rooms).flatMap(r => Object.entries(r.doors)).find(([, d]) => d.to === room);
    if (way) { const first = this.change; this.change = () => { first(); this.enterRoom(room, way[0]); }; }
  }
  run() {
    let last = performance.now();
    const frame = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!this.manual && !this.vr.on) { this.step(dt); this.draw(dt); } requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  }
}

const game = window.krampus = new Game();
// For grown-ups and testers: ?floor=3 jumps straight to a floor. Add &room=boss for a room.
const q = new URLSearchParams(location.search), f = Number(q.get('floor'));
if (f >= 1 && f <= FLOORS.length) game.jump(f, q.get('room'), q.get('item'), q.get('mode'));
game.manual = q.has('manual');       // tests move time forward themselves
game.run();
