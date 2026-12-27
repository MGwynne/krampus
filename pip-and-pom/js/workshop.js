// ---------------------------------------------------------------------------
// workshop.js: the screens where you make your own elves, monsters, bosses and levels.
// Every question comes from the lists in parts.js. Everything is kept on this device only, and saved
// after every change. Any design can also be saved to a file, and opened again here or somewhere else.
//
// A game is a name, the elves, the monsters, the bosses, and any number of levels, played in order.
// "My games" keeps as many games as you like. The one you are working on is this.designs.
// ---------------------------------------------------------------------------
import { del, get, json, put } from './store.js';
import * as T from '../../game/lib/three.module.js';
import { HERO, PETS, PET_1, MONSTER, BOSS, LEVEL, ROOM, BOSS_ROOM, ROOM_1, LAYOUTS, THINGS, LIMITS, ROBOT, ROBOT_1, pointsLeft, HERO_1, MONSTER_1, BOSS_1, LEVEL_1, STARTER, HOW_HARD, clean, surprise, someName, chillies, pick, GAME_BOSSES, GAME_MONSTERS, allBosses, allMonsters } from './parts.js';
import { heroDesign, monsterDesign, petDesign } from './makers.js';
import { oneRoom, spots } from './custom.js';
import { MOST_VARS, READY, cleanCode, cleanMine, cleanVars, openMine } from './brain.js';
import { codePage } from './coder.js';
import { cast, cleanTeam } from './team.js';
import { drawing, keepDrawings, meetDrawings, whenDrawn } from './drawn.js';
import { LOOKS, drawModel, drawPage, openPhoto } from './drawpage.js';
import { wag } from './pet.js';
import { World } from './world.js';
import { chest, person } from './models.js';
import { bossScale, wobble } from './monsters.js';
import { HEROES, MINIONS } from './config.js';
import { sfx, unlock } from './audio.js';

const $ = id => document.getElementById(id), SAVE = 'pip-and-pom-workshop', GAMES = 'pip-and-pom-games', ONE = 'pip-and-pom-game-', RUN = 'pip-and-pom-run', css = c => '#' + c.toString(16).padStart(6, '0'), copy = o => JSON.parse(JSON.stringify(o));
const TABS = { heroes: { icon: '🧝', name: 'Heroes', form: HERO, base: HERO_1, kind: 'hero', most: LIMITS.heroes }, pets: { icon: '🐾', name: 'Pets', form: PETS, base: PET_1, kind: 'pet', most: LIMITS.pets }, monsters: { icon: '👾', name: 'Monsters', form: MONSTER, base: MONSTER_1, kind: 'monster', most: LIMITS.monsters }, bosses: { icon: '👹', name: 'Boss', form: BOSS, base: BOSS_1, kind: 'boss', most: LIMITS.bosses }, levels: { icon: '🗺️', name: 'Level', form: LEVEL, base: LEVEL_1, kind: 'level', most: LIMITS.levels }, games: { icon: '🎮', name: 'My games', form: [], base: { name: 'My game' }, kind: 'game' }, robots: { icon: '🤖', name: 'Robot Wars', form: ROBOT, base: ROBOT_1, kind: 'robot', most: LIMITS.robots }, drawings: { icon: '🖍️', name: 'Draw', form: [], base: { name: 'My drawing' }, kind: null } };
const read = k => json(get(k));
const gameName = v => (typeof v === 'string' && v.trim().slice(0, 24)) || 'My game';
const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const newId = L => { let n = 1; while (L.some(q => q.id === 'n' + n)) n++; return 'n' + n; };
const cleanRoom = (r, monsters) => ({ ...clean(ROOM, r, ROOM_1), monsters: Object.fromEntries(Object.entries(r?.monsters || {}).filter(([id, n]) => allMonsters({ monsters }).some(m => m.id === id) && n > 0).map(([id, n]) => [id, Math.min(LIMITS.inRoom, Math.round(n))])) });
// A design, with its code if it has any.
const whole = (key, d, or, mine, vars) => { const out = clean(TABS[key].form, d, or), code = key !== 'levels' && cleanCode(d?.code, TABS[key].kind, out, mine, vars); if (['monsters', 'bosses'].includes(key) && /^d[a-z0-9]+$/.test(d?.drawing)) out.drawing = d.drawing; return code ? { ...out, code } : out; };
// A robot always has a program. It also remembers how often it has won.
const program = name => ({ on: true, does: copy(READY.robot[name] || Object.values(READY.robot)[0]) }), robot = (d, b, v) => ({ ...whole('robots', { ...d, code: d?.code || program(d?.start) }, ROBOT_1, b, v), wins: Math.max(0, Math.floor(Number(d?.wins)) || 0) });
// Check everything that was saved, so an old or broken save can never stop the game.
export function tidy(s) {
  s ||= STARTER; const vars = cleanVars(s.vars || [{ id: 'v1', name: 'counter' }]), blocks = cleanMine(s.blocks, vars);
  const list = (key, or) => { const L = Array.isArray(s?.[key]) && s[key].length ? s[key] : STARTER[key]; return L.slice(0, TABS[key].most || 2).map((d, i) => ({ id: 'x' + i, ...whole(key, d, or, blocks, vars) })); };
  const pets = list('pets', PET_1), petId = id => (pets.some(p => p.id === id) ? id : 'none'), H = Array.isArray(s.heroes) ? s.heroes : [], heroes = Array.from({ length: Math.min(LIMITS.heroes, Math.max(2, H.length)) }, (_, i) => ({ id: 'x' + i, ...whole('heroes', H[i], STARTER.heroes[i] || HERO_1, blocks, vars), pet: petId(H[i]?.pet) })), monsters = list('monsters', MONSTER_1), bosses = list('bosses', BOSS_1), from = Array.isArray(s?.levels) && s.levels.length ? s.levels : STARTER.levels;
  const levels = list('levels', LEVEL_1).map((l, i) => ({ ...l, boss: allBosses({ bosses }).some(b => b.id === from[i].boss) ? from[i].boss : bosses[0].id, rooms: (Array.isArray(from[i].rooms) && from[i].rooms.length ? from[i].rooms : [{}]).slice(0, LIMITS.rooms).map(r => cleanRoom(r, monsters)), bossRoom: clean(BOSS_ROOM, from[i].bossRoom, ROOM_1) }));
  const robots = (Array.isArray(s.robots) && s.robots.length ? s.robots : STARTER.robots).slice(0, LIMITS.robots).map((d, i) => ({ id: 'x' + i, ...robot(d, blocks, vars) })), stands = (id, or) => (id === 'you' && or === 'x0' ? id : robots.some(r => r.id === id) ? id : robots.some(r => r.id === or) ? or : 'x0'), corners = { red: stands(s.corners?.red, 'x0'), blue: stands(s.corners?.blue, 'x1') };
  return { name: gameName(s.name), ...(/^g\w+$/.test(s.gid) ? { gid: s.gid } : {}), heroes, team: cleanTeam(heroes, s.team), pets, monsters, bosses, levels, robots, corners, blocks, vars };
}

export class Workshop {
  constructor(game) {
    addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);                      // the ring round a button is only for people who use keys
    $('shop-file').onchange = e => { this.upload(e.target.files[0]); e.target.value = ''; }; $('draw-file').onchange = e => { openPhoto(this, e.target.files[0]); e.target.value = ''; }; whenDrawn(() => { this.faces.clear(); if (game.open === 'workshop' && ['monsters', 'bosses'].includes(this.tab)) this.show(); });
    this.game = game; this.tab = 'heroes'; this.at = { heroes: 0, pets: 0, monsters: 0, bosses: 0, levels: 0, robots: 0, drawings: 0 }; this.page = { heroes: 0, pets: 0, monsters: 0, bosses: 0, levels: 0, robots: 0 }; this.room = 0; this.t = 0; this.advanced = get('pip-and-pom-advanced') === 'yes'; this.faces = new Map(); this.designs = tidy(read(SAVE)); if (this.designs.gid) this.store();
    const s = this.scene = new T.Scene(); s.background = new T.Color(0xbfe0f5); s.add(this.light = new T.HemisphereLight(0xffffff, 0xb09ad9, 2)); const sun = new T.DirectionalLight(0xfff6e0, 2.4); sun.position.set(-4, 8, 7); s.add(sun); this.sky = s.background.clone(); this.camera = new T.PerspectiveCamera(28, 1, 0.1, 250);
    const stand = (r, y, c) => { const m = new T.Mesh(new T.CylinderGeometry(r, r * 1.04, 0.16, 48), new T.MeshLambertMaterial({ color: c })); m.position.y = y; return m; }; this.stand = new T.Group(); this.stand.add(stand(1, -0.08, 0xffffff), stand(1.1, -0.24, 0xe2273b)); this.turn = new T.Group(); s.add(this.stand, this.turn);
    const tap = (id, fn) => { $(id).onclick = () => { unlock(); sfx('menu'); fn(); }; }; for (const n of [1, 2]) tap('shop-' + n, () => game.setCount(n, () => this.show())); tap('shop-play', () => this.play()); tap('shop-lab', () => game.openControl('workshop', 'lab')); tap('shop-all', () => this.playAll());
    tap('shop-name-ok', () => this.named()); tap('shop-name-no', () => $('shop-name').classList.add('hidden')); tap('shop-name-any', () => { $('shop-name-text').value = someName('level').slice(0, 24); }); $('shop-name-text').onkeydown = e => { if (e.key === 'Enter') this.named(); if (e.key === 'Escape') $('shop-name').classList.add('hidden'); };
  }
  get list() { return this.designs[this.tab]; }
  get kindNow() { return TABS[this.tab]; }
  get design() { return this.tab === 'games' || this.tab === 'drawings' ? this.designs : this.list[this.at[this.tab]]; }
  // What you are working on is written down after every change. A game that has been saved is kept up to date a moment later.
  save() { if (!put(SAVE, JSON.stringify(this.designs))) this.say('This device is full! Save your game to a file.'); if (this.designs.gid) { clearTimeout(this.soon); this.soon = setTimeout(() => this.store(), 400); } }
  open() { $('shop-help').classList.add('hidden'); $('shop-name').classList.add('hidden'); this.show(); this.game.screen('workshop'); this.game.focus(this.game.buttons().findIndex(b => b.id === 'shop-play')); }
  playAll(run = null) { this.save(); this.store(); const D = this.ready(), at = run?.at || 0; this.game.playMine({ level: D.levels[at], designs: D, run: { at, of: D.levels.length }, stats: run?.stats, pending: run?.pending }); }
  play() { if (this.tab === 'robots') { this.game.openTeam(); return; } this.save(); this.store(); this.game.playMine({ level: copy(this.designs.levels[this.at.levels]), designs: this.ready() }); }
  ready() { return { ...copy(this.designs), heroes: cast(this.designs) }; }                    // the two heroes who play, dressed and with their code
  trust(d) { for (const t of this.designs.team) if (t.who === d.id) t.by = ''; }              // you changed who is in charge on the Code page: do that

  // ------------------------------------------------------------ the screen ---
  button(text, cls, fn) { const b = make('button', cls, text); b.onclick = () => { unlock(); sfx('menu'); fn(b); }; return b; }
  option(o, on, fn) { const b = this.button('', 'opt' + (on ? ' chosen' : '') + (o.dark ? ' gloom' : o.glitch ? ' gloom glitchy' : ''), fn); b.append(make('i', '', o.icon), make('b', '', o.name)); if (o.text) b.append(make('small', '', o.text)); return b; }
  // Draw the screen again, but stay where you were.
  show(top = false) {
    const { game } = this, tab = TABS[this.tab], d = this.design, form = $('shop-form'), was = form.scrollTop, at = game.at;
    $('shop-tabs').replaceChildren(this.button('⬅️ Title', 'leave', () => { this.save(); game.title(); }), ...Object.entries(TABS).map(([k, t]) => this.button(`${t.icon} ${t.name}`, k === this.tab ? 'chosen' : '', () => { this.back = null; this.photo = null; this.tab = k; this.show(true); })), this.button('💾 Save', 'keep', () => this.ask()));
    const bots = this.tab === 'robots'; $('shop-play').textContent = bots ? '🥊 Fight!' : '▶ Play!'; $('shop-foot').querySelector('.btn-team').hidden = bots; $('shop-lab').hidden = !bots; $('shop-all').hidden = bots || this.designs.levels.length < 2; $('workshop').classList.remove('coding'); if (this.tab === 'games') { this.showGames(form, top ? 0 : was); return; } if (this.tab === 'drawings') { drawPage(this); form.scrollTop = top ? 0 : was; for (const n of [1, 2]) $('shop-' + n).classList.toggle('chosen', n === game.count); this.changed(); if (game.open === 'workshop') game.focus(Math.min(at ?? 0, game.buttons().length - 1)); return; }
    const face = q => { if (this.tab === 'levels') return []; const i = make('img'); i.alt = ''; i.src = this.face(q); return [i]; };
    $('shop-list').replaceChildren(...this.list.map((q, i) => { const b = this.button('', 'who' + (i === this.at[this.tab] ? ' chosen' : ''), () => { this.at[this.tab] = i; this.show(true); }); b.append(...face(q), make('span', '', tab.kind === 'level' ? `${i + 1}. ${q.name}` : q.name + (tab.kind === 'robot' ? q.wins ? ` 🏆 ${q.wins}` : '' : q.code?.on ? ' 🤖' : '') + (tab.kind === 'hero' ? ['', ' 1️⃣', ' 2️⃣'][this.designs.team.slice(0, game.count).findIndex(t => t.who === q.id) + 1] : ''))); return b; }), ...(tab.most && this.list.length < tab.most ? [this.button('➕ New', 'who', () => this.add(tab.kind === 'level' ? this.someLevel() : surprise(tab.form, tab.base, tab.kind)))] : []));
    const tools = [this.button('🎲 Surprise me!', 'go', () => this.surprise())]; if (this.back && this.tab !== this.back.tab) tools.unshift(this.button(this.back.tab === 'heroes' ? '⬅️ Back to the hero' : '⬅️ Back to the level', '', () => { const q = this.back; this.back = null; this.tab = q.tab; this.page[q.tab] = q.page; this.room = q.room; this.show(true); })); if (tab.most && this.list.length < tab.most) tools.push(this.button('📄 Copy', '', () => this.add({ ...copy(d), name: (d.name + ' 2').slice(0, 18) }))); if (tab.most && this.list.length > (tab.kind === 'hero' ? 2 : 1)) tools.push(this.button('🗑️', 'bin', b => { if (!b.sure) { b.sure = true; b.textContent = '🗑️ Really?'; return; } this.remove(); })); tools.push(this.button('💾 Save to file', '', () => this.download()), this.button('📂 Open', '', () => $('shop-file').click())); $('shop-tools').replaceChildren(...tools);
    const pages = tab.form.filter(f => f.title).map(f => f.title); if (tab.kind === 'level') pages.push('Rooms', 'Final boss'); else pages.push('🧩 Code'); if (tab.kind === 'hero') pages.push('🐾 Pet'); const page = Math.min(this.page[this.tab], pages.length - 1); $('shop-pages').replaceChildren(...pages.map((p, i) => this.button(p, i === page ? 'chosen' : '', () => { this.page[this.tab] = i; this.show(true); })));
    const start = tab.form.findIndex(f => f.title === pages[page]), rest = start < 0 ? [] : tab.form.slice(start + 1), end = rest.findIndex(f => f.title); form.replaceChildren(...(start < 0 ? pages[page] === '🐾 Pet' ? this.petPage(d) : tab.kind !== 'level' ? codePage(this, d, tab.kind) : pages[page] === 'Rooms' ? this.rooms(d) : this.bosses(d) : [...(d.drawing && page === 0 ? [this.drawnNote(d)] : []), ...(end < 0 ? rest : rest.slice(0, end)).filter(f => !(d.drawing && LOOKS.includes(f.key))).map(f => this.field(f, d))])); this.where = tab.kind === 'level' && start < 0 ? pages[page] : ''; if (this.where) this.changed(); form.scrollTop = top ? 0 : was;
    $('workshop').classList.toggle('coding', pages[page] === '🧩 Code');
    for (const n of [1, 2]) $('shop-' + n).classList.toggle('chosen', n === game.count); if (!this.where) this.changed(); if (game.open === 'workshop') game.focus(Math.min(at ?? 0, game.buttons().length - 1));
  }
  // This one is made out of a drawing, so there is no body or hat to choose.
  drawnNote(d) { const box = make('div', 'field'), row = make('div', 'opts'), q = drawing(d.drawing), i = make('img', 'cut-small'); i.alt = ''; if (q) { i.src = q.pic; row.append(i); } row.append(this.button('🧱 Build a body instead', 'opt', () => { delete d.drawing; this.show(); })); box.append(make('h4', '', q ? '🖍️ Drawn by you' : '🖍️ This drawing is not on this device'), row); return box; }
  // Something changed: save it, build the model again, and work out the chillies.
  changed() { this.save(); this.build(); const level = this.designs.levels[this.at.levels], n = chillies(level, { ...this.designs, heroes: cast(this.designs) }, this.game.count); $('shop-heat').textContent = this.tab === 'robots' ? `⭐ ${pointsLeft(this.design)} of ${ROBOT.find(f => f.share).share} points left for ${this.design.name}` : `${level.name}: ${n ? '🌶️'.repeat(n) : '🍦'} ${HOW_HARD[n]}`; }
  field(f, d) {
    const box = make('div', 'field'), label = make('h4', '', f.label), row = make('div', 'opts'); box.append(label, row); const only = () => [...row.children];
    if (f.type === 'name') { const i = make('input'); i.type = 'text'; i.maxLength = 18; i.value = d.name; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', 'Name'); const set = v => { d.name = v.trim() || TABS[this.tab].base.name; const who = $('shop-list').querySelector('.chosen span'); if (this.tab === 'drawings') keepDrawings(); if (who) who.textContent = this.tab === 'levels' ? `${this.at.levels + 1}. ${d.name}` : d.name; this.changed(); }; i.oninput = () => set(i.value); i.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') i.blur(); }; row.append(i, this.button('🎲', 'opt', () => { i.value = someName(TABS[this.tab].kind); set(i.value); })); }
    if (f.type === 'pick') for (const [k, o] of Object.entries(f.of)) { row.append(this.option(o, d[f.key] === k, b => { d[f.key] = k; only().forEach(q => q.classList.toggle('chosen', q === b)); this.changed(); })); }
    if (f.type === 'color') for (const c of f.of) { const b = this.button('', 'dot' + (d[f.key] === c ? ' chosen' : ''), q => { d[f.key] = c; only().forEach(o => o.classList.toggle('chosen', o === q)); this.changed(); }); b.style.background = css(c); b.setAttribute('aria-label', css(c)); row.append(b); }
    if (f.type === 'many') for (const [k, o] of Object.entries(f.of)) row.append(this.option(o, d[f.key].includes(k), b => { const L = d[f.key], on = L.includes(k); if (on ? L.length <= f.least : L.length >= f.most) { sfx('no'); return; } d[f.key] = on ? L.filter(q => q !== k) : [...L, k]; b.classList.toggle('chosen', !on); this.changed(); }));
    if (f.type === 'slide') { const i = make('input'), out = make('b', 'value'), by = f.by || 1, set = v => { const most = f.share ? Math.min(f.to, d[f.key] + pointsLeft(d)) : f.to; if (v > most) { sfx('no'); this.say('That is all your points! Take some from another one first.'); } d[f.key] = Math.max(f.from, Math.min(most, v)); i.value = d[f.key]; out.textContent = d[f.key] + (f.unit || ''); }; Object.assign(i, { type: 'range', min: f.from, max: f.to, step: by }); i.setAttribute('aria-label', f.label); i.oninput = () => { set(Number(i.value)); this.changed(); }; set(d[f.key]); row.classList.add('slide'); row.append(this.button('−', 'opt', () => { set(d[f.key] - by); this.changed(); }), i, this.button('+', 'opt', () => { set(d[f.key] + by); this.changed(); }), out); }
    return box;
  }
  bosses(d) { const box = make('div', 'field'), one = b => { const o = this.button('', 'who' + (b.id === d.boss ? ' chosen' : ''), () => { d.boss = b.id; this.show(); }), i = make('img'); i.alt = ''; i.src = this.face(b, true); o.append(i, make('span', '', b.name)); return o; }, extra = this.designs.bosses.some(b => b.id === d.boss) ? [this.button('✏️ Change this boss', 'opt', () => this.visit('bosses', d.boss))] : []; extra.push( this.button('➕ New boss', 'opt', () => { this.visit('bosses'); this.add(surprise(BOSS, BOSS_1, 'boss')); d.boss = this.design.id; this.changed(); })); box.append(make('h4', '', 'Who is waiting at the end?'), ...this.folds('bosses', this.designs.bosses, GAME_BOSSES, one, b => (b.id === d.boss ? b.name : ''), extra)); return [box, ...BOSS_ROOM.map(f => this.field(f, d.bossRoom))]; }
  // One room at a time, with a button for each.
  // Which pet comes along with this hero?
  petPage(d) {
    const box = make('div', 'field'), row = make('div', 'opts'), D = this.designs, none = this.button('➖ No pet', 'opt' + (d.pet === 'none' ? ' chosen' : ''), () => { d.pet = 'none'; this.show(); });
    row.append(none, ...D.pets.map(q => { const b = this.button('', 'who' + (q.id === d.pet ? ' chosen' : ''), () => { d.pet = q.id; this.spin = 1; this.show(); }), i = make('img'); i.alt = ''; i.src = this.face(q, false); b.append(i, make('span', '', q.name)); return b; }));
    const extra = make('div', 'opts'); if (d.pet !== 'none') extra.append(this.button('✏️ Change this pet', 'opt', () => this.visit('pets', d.pet))); if (D.pets.length < LIMITS.pets) extra.append(this.button('➕ New pet', 'opt', () => { this.visit('pets'); this.add(surprise(PETS, PET_1, 'pet')); d.pet = this.design.id; this.changed(); }));
    box.append(make('h4', '', `Who comes with ${d.name}?`), row, extra, make('p', 'tip', 'A pet helps in a fight, and nothing can hurt it. Walk up to it and press USE to stroke it.')); return [box];
  }
  // Sections that fold up: your own, then the ones from the main game. The heading says what you picked inside, even when it is shut.
  folds(key, mine, ready, one, picked, extra = []) {
    this.shut ??= {}; return [['mine', '✏️ Your own', mine], ['game', '🎄 From the main game', ready.filter(q => !q.dark && !q.spanish)], ['dark', '🌀 From the Tanglewood', ready.filter(q => q.dark)], ['spanish', '🇪🇸 From the Spanish world', ready.filter(q => q.spanish)]].map(([id, name, L]) => {
      const k = key + id, box = make('div', 'shelf'), row = make('div', 'opts'), has = L.some(q => picked(q)); this.shut[k] ??= id !== 'mine' && !has;
      const b = this.button('', 'shelf-top', () => { this.shut[k] = !this.shut[k]; draw(); }), draw = () => { b.textContent = `${this.shut[k] ? '▸' : '▾'} ${name} (${L.length})${L.map(picked).filter(Boolean).map(t => ' · ' + t).join('')}`; b.setAttribute('aria-expanded', String(!this.shut[k])); row.hidden = this.shut[k]; };
      row.append(...L.map(q => one(q, draw)), ...(id === 'mine' ? extra : [])); box.append(b, row); draw(); return box;
    });
  }
  rooms(d) {
    this.room = Math.min(this.room, d.rooms.length - 1); const r = d.rooms[this.room], tabs = make('div', 'opts field'), box = make('div', 'field'), all = () => Object.values(r.monsters).reduce((a, b) => a + b, 0), go = k => { this.room = k; this.show(true); };
    tabs.append(...d.rooms.map((_, k) => this.button(`Room ${k + 1}`, 'opt' + (k === this.room ? ' chosen' : ''), () => go(k)))); if (d.rooms.length < LIMITS.rooms) tabs.append(this.button('➕ Room', 'opt more', () => { d.rooms.push(this.someRoom()); go(d.rooms.length - 1); })); if (d.rooms.length > 1) tabs.append(this.button('🗑️', 'opt bin', b => { if (!b.sure) { b.sure = true; b.textContent = '🗑️ Really?'; return; } d.rooms.splice(this.room, 1); go(Math.max(0, this.room - 1)); }));
    const one = (m, draw) => { const c = make('div', 'count-in'), i = make('img'), n = make('b', '', r.monsters[m.id] || 0), add = by => { const v = (r.monsters[m.id] || 0) + by; if (v < 0 || (by > 0 && all() >= LIMITS.inRoom)) { sfx('no'); return; } r.monsters[m.id] = v; n.textContent = v; c.classList.toggle('some', v > 0); draw(); this.changed(); }; i.alt = ''; i.src = this.face(m); c.classList.toggle('some', r.monsters[m.id] > 0); c.append(i, make('span', '', m.name), this.button('−', 'opt', () => add(-1)), n, this.button('+', 'opt', () => add(1)), ...(m.ready ? [] : [this.button('✏️', 'opt', () => this.visit('monsters', m.id))])); return c; };
    const fresh = this.button('➕ New monster', 'opt', () => { this.visit('monsters'); this.add(surprise(MONSTER, MONSTER_1, 'monster')); if (all() < LIMITS.inRoom) r.monsters[this.design.id] = 1; this.changed(); });
    box.append(make('h4', '', 'Monsters'), ...this.folds('monsters', this.designs.monsters, GAME_MONSTERS, one, m => (r.monsters[m.id] > 0 ? `${r.monsters[m.id]} ${m.name}` : ''), [fresh])); return [tabs, box, ...ROOM.map(f => this.field(f, r))];
  }

  // Go and change a monster or a boss, with a button to come back to the level.
  visit(tab, id) { this.back = { tab: this.tab, page: this.page[this.tab], room: this.room }; this.tab = tab; if (id) { this.at[tab] = Math.max(0, this.list.findIndex(q => q.id === id)); this.show(true); } }

  // ---------------------------------------------------------------- my games ---
  get games() { const L = read(GAMES); return Array.isArray(L) ? L.filter(g => /^g\w+$/.test(g?.id)) : []; }
  onlyName(name) { const used = new Set(this.games.filter(g => g.id !== this.designs.gid).map(g => g.name)); let n = 1, v = gameName(name); while (used.has(v)) v = `${gameName(name).slice(0, 21)} ${++n}`; return v; }
  store() {                                       // write the game into the list of saved games
    clearTimeout(this.soon); const D = this.designs, { gid } = D; if (!gid) return; { const L = this.games, me = { id: gid, name: D.name, levels: D.levels.length }, i = L.findIndex(g => g.id === gid); if (i < 0) L.push(me); else L[i] = me; if (!put(ONE + gid, JSON.stringify(D)) || !put(GAMES, JSON.stringify(L))) this.say('This device is full! Save your game to a file.'); }
  }
  ask() { const box = $('shop-name'), i = $('shop-name-text'); box.classList.remove('hidden'); i.value = this.designs.gid ? this.designs.name : ''; i.placeholder = this.designs.name; if (!document.body.classList.contains('touch')) i.focus(); }
  named() { const D = this.designs, i = $('shop-name-text'); D.name = this.onlyName(i.value.trim() || D.name); D.gid ??= 'g' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); i.blur(); $('shop-name').classList.add('hidden'); this.save(); this.store(); this.show(); sfx('good'); this.say(`💾 ${D.name} is saved!`); }
  // Before another game is opened: a game that was changed but never saved gets a place in the list, so nothing is ever lost.
  stash() { const D = this.designs, same = copy({ ...D, name: 0 }), first = copy({ ...tidy(null), name: 0 }); if (!D.gid && JSON.stringify(same) !== JSON.stringify(first)) { D.name = this.onlyName(D.name); D.gid = 'g' + Date.now().toString(36) + 'x'; } this.store(); }
  use(designs, text) { this.designs = designs; this.back = null; this.room = 0; for (const k in this.at) this.at[k] = this.page[k] = 0; this.save(); this.store(); this.show(true); if (text) this.say(text); }
  openGame(id) { this.stash(); const s = read(ONE + id); if (!s) { sfx('no'); this.say('That game is not here any more.'); return; } const D = tidy(s); D.gid = id; this.use(D, `${D.name} is open! 🎮`); }
  showGames(form, scroll) {
    const D = this.designs, L = this.games, { game } = this, at = game.at, item = (g, on, fn) => { const b = this.button('', 'who' + (on ? ' chosen' : ''), fn); b.append(make('span', 'title', `🎮 ${g.name}`), make('small', '', g.levels === 1 ? '1 level' : `${g.levels} levels`)); return b; };
    $('shop-list').replaceChildren(...(D.gid ? [] : [item({ name: `${D.name} (not saved yet)`, levels: D.levels.length }, true, () => this.ask())]), ...L.map(g => item(g, g.id === D.gid, () => { if (g.id !== D.gid) this.openGame(g.id); })), this.button('➕ New game', 'who', () => { this.stash(); const n = tidy(null); this.designs = n; n.name = this.onlyName('My game'); this.use(n, 'A new game! 💾 gives it a name.'); }));
    const bin = this.button('🗑️', 'bin', b => { if (!b.sure) { b.sure = true; b.textContent = '🗑️ Really?'; return; } clearTimeout(this.soon); const rest = L.filter(g => g.id !== D.gid); del(ONE + D.gid); put(GAMES, JSON.stringify(rest)); const s = rest.length && read(ONE + rest[0].id); this.use(tidy(s || null)); });
    $('shop-tools').replaceChildren(this.button('📄 Copy', '', () => { this.stash(); const n = copy(D); n.gid = 'g' + Date.now().toString(36) + 'c'; const was = this.designs; this.designs = n; n.name = this.onlyName(D.name); this.designs = was; this.use(n, `${n.name} is a copy.`); }), ...(D.gid ? [bin] : []), this.button('💾 Save to file', '', () => this.download()), this.button('📂 Open', '', () => $('shop-file').click()));
    $('shop-pages').replaceChildren(); this.where = ''; const box = make('div', 'field'), rows = make('div', 'opts field'), swap = (a, c) => { const q = D.levels; [q[a], q[c]] = [q[c], q[a]]; this.at.levels = c; this.save(); this.show(); }; box.append(make('h4', '', 'Levels, in the order you play them'), rows);
    D.levels.forEach((l, i) => { const c = make('div', 'count-in level-row'), img = make('img'), b = allBosses(D).find(q => q.id === l.boss); img.alt = ''; img.src = this.face(b, true); c.append(make('b', '', `${i + 1}`), img, make('span', '', l.name), this.button('⬆️', 'opt', () => { if (i) swap(i, i - 1); else sfx('no'); }), this.button('⬇️', 'opt', () => { if (i < D.levels.length - 1) swap(i, i + 1); else sfx('no'); }), this.button('✏️', 'opt', () => { this.tab = 'levels'; this.at.levels = i; this.show(true); })); rows.append(c); });
    if (D.levels.length < LIMITS.levels) rows.append(this.button('➕ New level', 'opt', () => { this.tab = 'levels'; this.add(this.someLevel()); }));
    const run = this.runFrom(), go = make('div', 'field'); if (run) go.append(make('h4', '', `You got to level ${run.at + 1}: ${D.levels[run.at].name}`), this.button('▶ Go on from there', 'opt', () => this.playAll(run)));
    form.replaceChildren(this.field({ key: 'name', label: 'The name of this game', type: 'name' }, D), ...(run ? [go] : []), box); form.scrollTop = scroll; for (const n of [1, 2]) $('shop-' + n).classList.toggle('chosen', n === game.count); this.changed(); if (game.open === 'workshop') game.focus(Math.min(at ?? 0, game.buttons().length - 1));
  }
  // How far you got in the whole game. Whoever plays next takes over what was won.
  runKey() { return JSON.stringify([this.designs.gid || '', this.game.count]); }
  runFrom() { const r = read(RUN); return r && r.key === this.runKey() && r.at > 0 && r.at < this.designs.levels.length && r.stats?.length === this.game.count ? r : null; }
  keepRun(r) { put(RUN, r ? JSON.stringify({ ...r, key: this.runKey() }) : null); }

  // ------------------------------------------------------- making and binning ---
  someLevel() { return { ...copy(LEVEL_1), name: someName('level'), theme: surprise(LEVEL, LEVEL_1, 'level').theme, boss: pick(this.designs.bosses).id, bossRoom: this.someSpace(BOSS_ROOM), rooms: [this.someRoom(), this.someRoom(), this.someRoom()] }; }
  add(d) { const L = this.list; if (this.tab === 'robots') { d.code ??= program('🥊 Brawler'); d.wins = 0; } d.id = newId(L); L.push(d); this.at[this.tab] = L.length - 1; if (this.tab === 'heroes') { this.designs.team[0] = { who: d.id, wear: '', by: '' }; this.say(`${d.name} is player 1 now! 👥 changes who plays.`); } this.show(true); }
  remove() {
    const { id } = this.design, D = this.designs; this.list.splice(this.at[this.tab], 1); D.team = cleanTeam(D.heroes, D.team); this.at[this.tab] = Math.max(0, this.at[this.tab] - 1);
    if (this.tab === 'robots') for (const c of ['red', 'blue']) if (D.corners[c] === id) D.corners[c] = D.robots[0].id; if (this.tab === 'pets') for (const h of D.heroes) if (h.pet === id) h.pet = 'none'; if (this.tab === 'monsters') for (const l of D.levels) for (const r of l.rooms) delete r.monsters[id]; if (this.tab === 'bosses') for (const l of D.levels) if (l.boss === id) l.boss = D.bosses[0].id; this.show(true);
  }
  // Most surprise rooms look like the rest of the level, and have one to three kinds of things.
  someSpace(form) { const r = surprise(form, ROOM_1, 'level'); if (Math.random() < 0.7) r.look = 'same'; r.things = Object.keys(THINGS).map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).slice(0, 1 + Math.floor(Math.random() * 3)).map(q => q[1]); return r; }
  someRoom() { const r = { ...this.someSpace(ROOM), chest: pick(['none', 'none', 'item', 'bigheart', 'strong', 'trick', 'feast']), prize: pick(['hearts', 'hearts', 'item', 'stars']), monsters: {} }; for (let i = 0; i < 2 + Math.floor(Math.random() * 4); i++) { const { id } = pick(this.designs.monsters); r.monsters[id] = (r.monsters[id] || 0) + 1; } return r; }
  surprise() { const { kind, form } = TABS[this.tab], d = this.design; Object.assign(d, surprise(form, d, kind)); if (kind === 'level') { d.boss = pick(this.designs.bosses).id; d.bossRoom = this.someSpace(BOSS_ROOM); d.rooms = Array.from({ length: 3 + Math.floor(Math.random() * 3) }, () => this.someRoom()); this.room = 0; } this.spin = 1; sfx('good'); this.show(); }

  // ---------------------------------------------------------------- pictures ---
  model(d, boss = false, who = Math.max(0, this.designs.heroes.indexOf(d)) % 2) { if (d.ready) { const m = person(d.ready); m.root.scale.setScalar(MINIONS[d.ready]?.size || 1); m.root.rotation.x = -0.05; if (d.ready === 'nightwhisper') m.p.hat.visible = false; return { ...m, d }; } if (d.animal) { const m = petDesign(d); m.root.scale.setScalar(d.size / 100); m.root.rotation.x = -0.05; return { ...m, d }; } const hero = d.hat !== undefined, m = hero ? heroDesign(d, HEROES[who].color) : monsterDesign(d, boss ? bossScale(d) : 1); if (m.p.hat && boss) m.p.hat.visible = false; const s = hero || boss ? 1 : d.size / 100; m.root.scale.setScalar(s); m.root.rotation.x = -0.05; return { ...m, d }; }
  build() {
    this.turn.clear(); this.look?.dispose(); this.look = null; if (this.tab === 'drawings') { this.stand.visible = true; this.light.intensity = 2; this.scene.background.copy(this.sky); const [m, e] = drawModel(this); this.shown = []; if (m) this.turn.add(m); if (e) { e.position.set(1.55, 0, -0.6); this.turn.add(e); } this.turn.rotation.set(0, 0, 0); this.tall = 1.6; this.wide = e ? 1.9 : 1.2; return; } if (this.where) { this.buildRoom(); return; } this.stand.visible = true; this.light.intensity = 2; this.scene.background.copy(this.sky); const D = this.designs, d = this.design; if (this.tab === 'games') { const L = [...cast(D).slice(0, this.game.count).map((h, i) => this.model(h, false, i)), this.model(allBosses(D).find(q => q.id === D.levels.at(-1).boss), true)], n = L.length - 1; L.forEach((m, i) => { m.root.position.set(i === n ? 0 : (i - (n - 1) / 2) * 1.5, 0, i === n ? -0.9 : 1.1); this.turn.add(m.root); }); this.shown = L; }
    else if (this.tab !== 'levels') { const m = this.model(d, this.tab === 'bosses'), q = this.tab === 'heroes' && D.pets.find(q => q.id === d.pet); this.shown = [m]; this.turn.add(m.root); if (q) { const n = this.model(q); n.root.position.set(0.75 + q.size / 400, 0, 0.35); this.shown.push(n); this.turn.add(n.root); } }
    else { const L = allMonsters(D).filter(m => d.rooms.some(r => r.monsters[m.id] > 0)), b = this.model(allBosses(D).find(q => q.id === d.boss), true); b.root.position.z = -1.4; this.shown = [b, ...L.map((q, i) => { const m = this.model(q), k = i - (L.length - 1) / 2; m.root.position.set(k * Math.min(1.3, 5.5 / L.length), 0, 0.9 + (i % 2) * 0.5); return m; })]; this.shown.forEach(m => this.turn.add(m.root)); }
    this.turn.rotation.set(0, 0, 0); this.turn.updateMatrixWorld(true); const box = new T.Box3().setFromObject(this.turn), wide = Math.max(-box.min.x, box.max.x, -box.min.z * 0.8, box.max.z * 0.8); this.tall = Math.max(this.tab === 'bosses' ? 2.6 : 1.9, box.max.y); this.wide = Math.max(0.8, wide); this.stand.scale.set(Math.max(0.75, wide * 1.15), 1, Math.max(0.75, wide * 1.15));
  }
  // While you change a room, you see the room, with its monsters where they will be.
  buildRoom() {
    const D = this.designs, d = this.design, id = this.where === 'Rooms' ? 'room' + (this.room + 1) : 'boss', { floor, room, seed } = oneRoom(d, D, id), w = this.look = new World(floor, seed), r = w.rooms[id], [W, H] = floor.size, all = new T.Group(); this.stand.visible = false; this.light.intensity = r.theme.dark ? 5 : 2; this.scene.background.set(r.theme.bg); all.position.set(-r.x, 0, -r.z); all.add(w.group); this.turn.add(all); this.turn.rotation.set(0, 0, 0); this.shown = []; this.size = [W + 2.4, H + 2.4];
    const stand = (m, s) => { m.root.position.set(s.x, 0, s.z); all.add(m.root); if (m.p?.body) this.shown.push(m); }; if (id === 'boss') stand(this.model(floor.boss, true), r); else spots(w, r, room.monsters.length, room).forEach((s, i) => stand(this.model(room.monsters[i]), s)); const h = r.marks.find(m => m.ch === 'h'); if (h) stand({ root: chest(false).root }, h);
  }

  // ------------------------------------------------------------- saving to a file ---
  // A level takes its monsters and its boss with it. A game takes everything.
  // Drawings go along with whatever is made out of them.
  pack() { const out = this.packed(), used = [...new Set(JSON.stringify(out).match(/"drawing":"d[a-z0-9]+"/g) || [])].map(t => drawing(JSON.parse(`{${t}}`).drawing)).filter(Boolean); return used.length ? { ...out, drawings: used } : out; }
  packed() { if (this.tab === 'games') { const { gid, ...design } = this.designs; return { game: 'Pip & Pom Workshop', version: 1, kind: 'game', design }; } const D = this.designs, alone = q => (q.code ? { ...q, code: { ...q.code, does: openMine(q.code.does, D.blocks) } } : q), d = alone(this.design), { kind } = TABS[this.tab]; return { game: 'Pip & Pom Workshop', version: 1, kind, design: d, ...(JSON.stringify([d, D.pets, D.monsters, D.bosses]).includes('"v') ? { vars: D.vars } : {}), ...(kind === 'hero' ? { pets: D.pets.filter(q => q.id === d.pet).map(alone) } : {}), ...(kind === 'level' ? { monsters: D.monsters.filter(m => d.rooms.some(r => r.monsters[m.id] > 0)).map(alone), bosses: D.bosses.filter(b => b.id === d.boss).map(alone) } : {}) }; }
  download() {
    const name = `${this.design.name.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'design'}.${TABS[this.tab].kind}.json`, file = new File([JSON.stringify(this.pack(), null, 1)], name, { type: 'application/json' });
    if (navigator.standalone && navigator.canShare?.({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return; }      // opened from the home screen of an iPad, there are no downloads, but there is "Save to Files"
    const a = make('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); this.say(`Saved as ${name}`);
  }
  async upload(file) { try { if (!file || file.size > 5e6) throw 0; this.unpack(JSON.parse(await file.text())); sfx('good'); } catch (e) { sfx('no'); this.say(typeof e === 'string' ? e : 'That is not a file from the Workshop.'); } }
  unpack(f) {
    if (f?.game === 'Pip & Pom Workshop') meetDrawings(f.drawings);
    if (f?.kind === 'game' && f.game === 'Pip & Pom Workshop' && Array.isArray(f.design?.levels)) { this.stash(); const n = tidy({ ...f.design, gid: 'g' + Date.now().toString(36) + 'f' }); this.designs = n; n.name = this.onlyName(n.name); this.tab = 'games'; this.use(n, `${n.name} is ready! 🎮`); return; }
    const D = this.designs, [key, tab] = Object.entries(TABS).find(([, t]) => t.kind === f?.kind && t.kind !== 'game') || []; if (!key || f.game !== 'Pip & Pom Workshop' || typeof f.design !== 'object' || !f.design) throw 0; const same = (a, b) => JSON.stringify({ ...a, id: 0 }) === JSON.stringify({ ...b, id: 0 });
    if (key === 'heroes') { if (D.heroes.length >= LIMITS.heroes) throw 'You have a lot of heroes! Put one in the bin first.'; const d = whole('heroes', this.adopt(f), HERO_1, D.blocks, D.vars), p = Array.isArray(f.pets) && f.pets[0] && { id: 'q', ...whole('pets', f.pets[0], PET_1, D.blocks, D.vars) }, have = p && D.pets.find(q => same(q, p)); d.pet = have ? have.id : 'none'; if (p && !have && D.pets.length < LIMITS.pets) D.pets.push({ ...p, id: d.pet = newId(D.pets) }); this.tab = 'heroes'; this.add(d); }
    else {
      const design = this.adopt(f), packs = key === 'levels' ? tidy({ monsters: f.monsters, bosses: f.bosses, levels: [design], vars: D.vars }) : tidy({ [key]: [design], vars: D.vars }), map = {}, plan = []; let room = { pets: LIMITS.pets - D.pets.length, monsters: LIMITS.monsters - D.monsters.length, bosses: LIMITS.bosses - D.bosses.length, robots: LIMITS.robots - D.robots.length, levels: LIMITS.levels - D.levels.length };
      // Monsters you already have are used again, and not added twice. Nothing is added unless everything fits.
      for (const k of key === 'levels' ? ['monsters', 'bosses'] : [key]) for (const d of key !== 'levels' || f[k]?.length ? packs[k] : []) { const have = key === 'levels' && D[k].find(q => same(q, d)); if (have) map[k + d.id] = have.id; else { plan.push([k, d]); room[k]--; } } if (key === 'levels') room.levels--;
      if (Object.values(room).some(n => n < 0)) throw 'Your Workshop is full! Put something in the bin first.'; for (const [k, d] of plan) { const old = d.id; D[k].push({ ...d, id: map[k + old] = newId(D[k]) }); }
      if (key === 'levels') { const [l] = packs.levels; D.levels.push({ ...l, id: newId(D.levels), boss: map['bosses' + l.boss] ?? (GAME_BOSSES.some(b => b.id === l.boss) ? l.boss : D.bosses[0].id), rooms: l.rooms.map(r => ({ ...r, monsters: Object.fromEntries(Object.entries(r.monsters).map(([id, n]) => [map['monsters' + id] ?? (GAME_MONSTERS.some(m => m.id === id) ? id : null), n]).filter(([id]) => id)) })) }); } this.tab = key; this.at[key] = D[key].length - 1; this.room = 0;
    }
    this.show(true); this.say(`${f.design.name} is ready! ${tab.icon}`);
  }
  // Code from another game uses other variables. Use the ones here with the same name, or make them.
  adopt(f) {
    const D = this.designs, map = {}, all = JSON.stringify([f.design, f.pets, f.monsters, f.bosses]); for (const v of cleanVars(f.vars)) { if (!all.includes(`"${v.id}"`)) continue; let have = D.vars.find(q => q.name === v.name); if (!have && D.vars.length < MOST_VARS) { let n = 1; while (D.vars.some(q => q.id === 'v' + n)) n++; have = { ...v, id: 'v' + n }; D.vars.push(have); } map[v.id] = (have || D.vars[0])?.id; }
    const walk = o => (Array.isArray(o) ? o.map(walk) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, q]) => [k, (k === 'k' || k === 'v') && Object.hasOwn(map, q) ? map[q] : walk(q)])) : o); if (f.pets) f.pets = walk(f.pets); if (f.monsters) f.monsters = walk(f.monsters); if (f.bosses) f.bosses = walk(f.bosses); return walk(f.design);
  }
  say(text) { const e = $('shop-say'); e.textContent = text; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  // A little photo for the buttons. Only taken again when the design looks different.
  face(d, boss = this.tab === 'bosses', who = Math.max(0, this.designs.heroes.indexOf(d)) % 2) {
    const { name, health, strength, speed, tough, spells, mana, move, attacks, talents, quick, attack, item, gift, friend, angry, pet, id, code, drops, gadgets, wins, start, ...looks } = d, key = `${boss}${who}${JSON.stringify(looks)}`; if (this.faces.has(key)) return this.faces.get(key);
    const S = 96, r = this.game.renderer, m = this.model(d, boss, who), scene = new T.Scene(); scene.background = new T.Color(0xe8f3fc); scene.add(new T.HemisphereLight(0xffffff, 0xb09ad9, 2.2), new T.DirectionalLight(0xfff6e0, 2.2), m.root); scene.children[1].position.set(-3, 6, 7); m.root.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(m.root), c = b.getCenter(new T.Vector3()), cam = new T.PerspectiveCamera(24, 1, 0.1, 60); cam.position.set(c.x, c.y + 0.3, c.z + Math.max(b.max.y - b.min.y, b.max.x - b.min.x) * 2.75); cam.lookAt(c);
    const big = r.domElement, q = r.getPixelRatio(), small = make('canvas'); small.width = small.height = S; r.setScissorTest(true); r.setViewport(0, 0, S, S); r.setScissor(0, 0, S, S); r.render(scene, cam); small.getContext('2d').drawImage(big, 0, big.height - S * q, S * q, S * q, 0, 0, S, S); const url = small.toDataURL(); if (this.faces.size > 300) this.faces.delete(this.faces.keys().next().value); this.faces.set(key, url); return url;
  }
  draw(r, w, h, dt) {
    this.t += dt; const all = $('shop-view').getBoundingClientRect(), room = $('shop-tools').offsetHeight + 2, box = { left: all.left, width: all.width, height: all.height - room, bottom: all.bottom - room }, { t, camera: cam } = this; if (!box.width) return; this.spin = Math.max(0, (this.spin || 0) - dt * 1.4);
    this.turn.rotation.y = this.where ? 0 : (this.tab === 'levels' ? Math.sin(t * 0.5) * 0.3 : Math.sin(t * 0.6) * 0.9) + this.spin ** 2 * 12.566;
    for (const { p, d, root } of this.shown) { if (d.animal) { wag(p, t, Math.sin(t * 7) * 0.35); continue; } const s = Math.sin(t * 7), go = 0.35; if (!d.ready) p.body.position.y = Math.abs(Math.cos(t * 7)) * 0.05; if (p.legL) { p.legL.rotation.x = s * go; p.legR.rotation.x = -s * go; } p.legs?.forEach((l, i) => { l.rotation.x = s * go * (i % 3 ? -1 : 1); }); if (p.armL) { p.armL.rotation.x = -s * go; p.armR.rotation.x = s * go - 0.2; } if (p.wingL) { p.wingL.rotation.y = -0.4 - s * 0.4; p.wingR.rotation.y = 0.4 + s * 0.4; } if (d.hat === undefined && !d.ready) wobble(d, p, t, dt, true); root.visible = true; }
    const aspect = box.width / box.height, tan = Math.tan(T.MathUtils.degToRad(14)), far = Math.max((this.tall + 0.9) / 2 / tan, (this.wide + 0.3) / tan / aspect) + 0.6; cam.aspect = aspect; cam.updateProjectionMatrix(); if (this.where) { const [W, H] = this.size, d = Math.max(W / 2 / tan / aspect, H * 0.42 / tan) + 4; cam.position.set(0, d * 0.83, d * 0.56); cam.lookAt(0, 0, 0.2); } const mid = this.tall / 2 - 0.05; if (!this.where) { cam.position.set(0, mid + far * 0.16, far); cam.lookAt(0, mid, 0); }
    r.setScissorTest(false); r.setViewport(0, 0, w, h); r.setClearColor(this.scene.background, 1); r.clear(); r.setScissorTest(true); const y = h - box.bottom; r.setViewport(box.left, y, box.width, box.height); r.setScissor(box.left, y, box.width, box.height); r.render(this.scene, cam);
  }
}
