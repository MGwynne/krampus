// ---------------------------------------------------------------------------
// stats.js: the black box. It quietly writes down what happens, for Mission Control (control.js) to draw.
//   Tally        the game tells it things: hit(), hurt(), step(), won(), fell()...
//   everything() all the numbers of all your devices together
//   bothStats()  what to keep when a progress file is opened
//
// It can never grow too big. Every list has a most (MOST). When a list is full, its oldest rows are added up into "older",
// so your tries, wins, minutes and best times stay right for ever: only the separate dots of long ago are gone. Days of more
// than a year ago become months. All of it together stays under about half a megabyte.
// Every device keeps its own part, with a counter. So a file from another iPad comes next to yours, and a file from this
// one is never counted twice.
// ---------------------------------------------------------------------------
import { USUAL, MODE_ORDER } from './config.js';
import { FLOORS } from './floors.js';

const KEY = 'pip-and-pom-stats', ID = 'pip-and-pom-device';
export const MOST = { floors: 1500, bosses: 1200, games: 600, fights: 1500, trials: 100, shows: 10, days: 400, code: 40, bots: 80 };
export const COLUMNS = {
  floors: ['when', 'floor', 'mode', 'players', 'replay', 'tougher', 'level', 'seconds', 'health left %', 'result', 'ghosts'],
  bosses: ['when', 'boss', 'mode', 'players', 'replay', 'tougher', 'level', 'levels ahead', 'seconds', 'boss health left %', 'health left %', 'result', 'ghosts'],
  games: ['when', 'game', 'part', 'score', 'seconds', 'result'],
  fights: ['when', 'red', 'red version', 'blue', 'blue version', 'winner', 'seconds', 'red left %', 'blue left %'],
  trials: ['when', 'red', 'red version', 'blue', 'blue version', 'red wins', 'blue wins', 'draws'],
};
export const rows = (S, list) => S[list].map(r => Object.fromEntries(COLUMNS[list].map((c, i) => [c, r[i]])));
const blank = () => ({ n: 0, floors: [], bosses: [], games: [], fights: [], trials: [], shows: [], code: [], days: {}, months: {}, week: {}, older: {}, firsts: {}, using: {}, suits: {}, foes: {}, heat: {}, heroes: [{}, {}], bots: {}, guess: {} });
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
const isObj = o => !!o && typeof o === 'object' && !Array.isArray(o), plus = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

// A file can hold anything. Only numbers, short words and lists of those get in.
const wash = (v, deep = 0) => typeof v === 'number' ? (Number.isFinite(v) ? v : 0) : typeof v === 'string' ? v.slice(0, deep < 0 ? 20000 : 60) : deep > 5 ? 0 : Array.isArray(v) ? v.slice(0, 2000).map(q => wash(q, deep + 1)) : isObj(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__').slice(0, 4000).map(([k, q]) => [k.slice(0, 60), wash(q, deep + 1)])) : 0;
function clean(b) {
  const out = blank(); if (!isObj(b)) return out; for (const k of Object.keys(out)) if (k !== 'code' && Array.isArray(out[k]) === Array.isArray(b[k]) && typeof out[k] === typeof b[k] && b[k]) out[k] = wash(b[k]);
  for (const k of Object.keys(COLUMNS)) out[k] = out[k].filter(r => Array.isArray(r) && r.length === COLUMNS[k].length && Number(r[0]) > 0); out.heroes = [0, 1].map(i => (isObj(out.heroes[i]) ? out.heroes[i] : {})); for (const k of ['days', 'months', 'week', 'older', 'using', 'suits', 'heat', 'bots', 'guess']) for (const [id, o] of Object.entries(out[k])) if (!isObj(o)) delete out[k][id];
  for (const [id, o] of Object.entries(out.firsts)) if (!Array.isArray(o)) delete out.firsts[id]; for (const [id, o] of Object.entries(out.foes)) if (typeof o !== 'number') delete out.foes[id];
  out.shows = out.shows.filter(s => isObj(s) && Array.isArray(s.names) && Array.isArray(s.lines) && s.lines.length === 2 && s.lines.every(Array.isArray) && Array.isArray(s.dots) && Array.isArray(s.blocks) && s.blocks.every(isObj));
  out.code = (Array.isArray(b.code) ? b.code : []).filter(c => Array.isArray(c) && c.length === 4 && typeof c[3] === 'string' && c[3].length < 40000).slice(0, MOST.code).map(([name, v, when, d]) => [String(name).slice(0, 60), Number(v) || 1, Number(when) || 0, d]); return out;
}
const parse = text => { try { const s = JSON.parse(text); return isObj(s?.devices) ? Object.fromEntries(Object.entries(s.devices).filter(([k]) => /^[a-z0-9]{4,12}$/.test(k)).map(([k, b]) => [k, clean(b)])) : {}; } catch { return {}; } };
const write = devices => JSON.stringify({ v: 1, devices }, (k, v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : v));
// Two sets of numbers. The same device twice? Then the one that went on longest has everything the other one has.
export const bothStats = (mine, theirs) => { const a = parse(mine), b = parse(theirs); for (const [k, o] of Object.entries(b)) if (!a[k] || o.n > a[k].n) a[k] = o; return write(a); };

let all = null, me = null;
const load = () => { if (all) return; all = parse(get(KEY)); me = get(ID); if (!/^[a-z0-9]{4,12}$/.test(me || '')) { me = Math.random().toString(36).slice(2, 10).padEnd(6, 'x'); put(ID, me); } all[me] ??= blank(); };
export const dayOf = (t = Date.now()) => { const d = new Date(t), two = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
const BEST = ['calm', 'level', 'tower', 'sleigh'];                  // of these we keep the highest. The rest is added up.
const add = (to, from, best = []) => { for (const [k, v] of Object.entries(from)) if (isObj(v)) add(to[k] = isObj(to[k]) ? to[k] : {}, v, best); else if (Array.isArray(v)) { const a = to[k] = Array.isArray(to[k]) ? to[k] : []; v.forEach((n, i) => { a[i] = (a[i] || 0) + (n || 0); }); } else if (typeof v === 'number') to[k] = best.includes(k) ? Math.max(to[k] || 0, v) : (to[k] || 0) + v; };

// The oldest quarter of a full list goes into the totals.
const FOLD = { floors: r => [r[1], r[2], r[3]], bosses: r => [r[1], r[2], r[3]], games: r => [r[1], r[2]], fights: r => [r[1], r[3]], trials: r => [r[1], r[3]] };
export function trim(b) {
  for (const list of Object.keys(COLUMNS)) if (b[list].length > MOST[list]) for (const r of b[list].splice(0, Math.ceil(MOST[list] / 4))) {
    const o = b.older[`${list}|${FOLD[list](r).join('|')}`] ??= {}, c = COLUMNS[list], v = k => r[c.indexOf(k)]; if (list === 'trials') { plus(o, 'red', v('red wins')); plus(o, 'blue', v('blue wins')); plus(o, 'n', v('red wins') + v('blue wins') + v('draws')); continue; }
    plus(o, 'n'); plus(o, 'secs', v('seconds')); if (list === 'fights') { if (v('winner') !== 'draw') plus(o, v('winner')); continue; } plus(o, v('result')); if (v('result') === 'won') o.best = Math.min(o.best || 1e9, v('seconds'));
  }
  while (b.shows.length > MOST.shows) b.shows.shift(); while (b.code.length > MOST.code) b.code.shift();
  const days = Object.keys(b.days).sort(); while (days.length > MOST.days) { const d = days.shift(); add(b.months[d.slice(0, 7)] ??= {}, b.days[d], BEST); plus(b.months[d.slice(0, 7)], 'days'); delete b.days[d]; }
  const bots = Object.keys(b.bots).sort((x, y) => (b.bots[x].when || 0) - (b.bots[y].when || 0)); while (bots.length > MOST.bots) delete b.bots[bots.shift()];
}

// Everything of all devices, for the charts.
export function everything() {
  load(); const out = blank();
  for (const b of Object.values(all)) {
    for (const k of [...Object.keys(COLUMNS), 'shows', 'code']) out[k].push(...b[k]); for (const k of ['days', 'months']) add(out[k], b[k], BEST); for (const k of ['week', 'using', 'suits', 'foes', 'heat']) add(out[k], b[k]); [0, 1].forEach(i => add(out.heroes[i], b.heroes[i], BEST)); add(out.bots, b.bots, ['when']);
    for (const [k, o] of Object.entries(b.older)) { const t = out.older[k] ??= {}; for (const [q, n] of Object.entries(o)) t[q] = q === 'best' ? Math.min(t.best || 1e9, n) : (t[q] || 0) + n; } for (const [k, v] of Object.entries(b.firsts)) { const was = out.firsts[k]; if (!was || (v[3] && (!was[3] || v[3] < was[3]))) out.firsts[k] = v; } Object.assign(out.guess, b.guess);
  }
  for (const k of Object.keys(COLUMNS)) out[k].sort((x, y) => x[0] - y[0]); out.shows.sort((x, y) => x.when - y.when); out.devices = Object.keys(all).length; return out;
}
export const keepGuess = (id, guess, real) => { load(); const b = all[me]; b.guess[id] = { guess, real, when: Math.round(Date.now() / 1000) }; b.n++; put(KEY, write(all)); };
// The code of a robot, each time it was changed. A robot is known by its name.
const signOf = d => JSON.stringify([d.health, d.strength, d.speed, d.gadgets, d.attacks, d.code?.does]);
export const versions = name => { load(); return Object.values(all).flatMap(b => b.code).filter(c => c[0] === name).sort((a, b) => a[1] - b[1]); };
export function versionOf(d, keepIt = true) {
  const L = versions(d.name), last = L.at(-1); try { if (last && signOf(JSON.parse(last[3])) === signOf(d)) return last[1]; } catch { /* a broken one */ } const v = (last?.[1] || 0) + 1; if (!keepIt) return v;
  const b = all[me]; b.code.push([d.name, v, Math.round(Date.now() / 1000), JSON.stringify(d)]); trim(b); b.n++; return v;
}

// ------------------------------------------------- what the game tells us ---
const CELL = 2, share = (a, b) => Math.max(0, Math.min(100, Math.round(100 * a / b))) || 0;
export class Tally {
  constructor(game) { this.game = game; this.src = this.foe = this.run = this.fight = null; this.wait = this.saveIn = this.calm = 0; this.last = []; load(); }
  get b() { return all[me]; }
  // Only when somebody really plays: not for tests and cheat pages (sandbox), and not for a fast fight in the lab.
  get on() { const { game: g } = this; return !g.sandbox && !g.trial && g.state === 'playing' && !g.mine?.robots; }
  get real() { const { game: g } = this; return this.on && !g.extra && !g.mine; }                // the story, where all baddies are the same for everybody
  get today() { const d = this.day ??= dayOf(); return this.b.days[d] ??= {}; }
  get level() { return Math.max(...this.game.stats.map(s => s.level)); }
  get kind() { const { game: g } = this; return g.extra && !g.mine ? g.extra.id : g.mine ? 'workshop' : 'story'; }
  count(k, n = 1, p) { if (!this.on) return; plus(this.today, k, n); if (p && !p.role && !p.brain) plus(this.b.heroes[p.i], k, n); }
  most(k, n) { const d = this.today; if (n > (d[k] || 0)) d[k] = n; }

  // Somebody attacks. What flies away or goes off later still knows where it came from: it takes "src" along.
  use(p, k, fn) {
    if (!this.on || p.brain || p.role) return fn(); const was = this.src, t = this.src = { k, p, hit: false }; let ok; try { ok = fn(); } finally { this.src = was; } if (ok === false) return ok;
    this.count('goes', 1, p); if (this.real) plus(this.b.using[k] ??= {}, 'goes'); if (k === 'snowball') this.count('snow', 1, p); return ok;
  }
  as(src, fn) { const was = this.src; this.src = src; try { fn(); } finally { this.src = was; } }
  // An enemy lost health.
  hit(e, damage, how) {
    if (!this.on) return; const { src } = this, p = src?.p, n = Math.max(0, Math.min(damage, e.hp + damage)); if (!src && this.kind !== 'story' && this.kind !== 'workshop') return;
    e.hitBy = p; plus(this.today, 'dealt', n); if (p) plus(this.b.heroes[p.i], 'dealt', n); if (src && !src.hit) { src.hit = true; plus(this.today, 'hits'); plus(this.b.heroes[p.i], 'hits'); if (this.real) plus(this.b.using[src.k] ??= {}, 'hits'); }
    if (!this.real) return; const k = how === 'pet' ? 'pet' : ['thorns', 'dash'].includes(how) || !src || (src.k === 'sword' && how !== 'sword') ? 'suit' : src.k; plus(this.b.using[k] ??= {}, 'dealt', n); if (p) plus(this.b.suits[p.outfit] ??= {}, 'dealt', n);
  }
  beaten(e) { if (!this.on) return; this.count('beat', 1, e.hitBy); if (this.real) this.spot(e, 3, 1); }
  // An elf lost health.
  hurt(p, damage, x, z) {
    if (!this.on || p.role) return; this.count('hurt', damage, p); this.calm = 0; if (!this.real) return; let foe = this.foe; if (!foe) for (const e of this.game.enemies) if (Math.hypot(e.x - x, e.z - z) < 0.6) foe = e;
    plus(this.b.foes, foe?.type || 'trap', damage); plus(this.b.suits[p.outfit] ??= {}, 'hurt', damage); this.spot(p, 0, damage);
  }
  down(p) { if (!this.on || p.role) return; this.count('falls', 1, p); if (this.real) this.spot(p, 1, 1); }
  // Squares of two by two steps, for the maps: health lost, falls, seconds, baddies beaten.
  spot(q, layer, n) { const f = this.b.heat[this.game.floorIndex] ??= {}, c = f[`${Math.floor(q.x / CELL)},${Math.floor(q.z / CELL)}`] ??= [0, 0, 0, 0]; c[layer] += n; }

  step(dt) {
    if (!this.on) return; const { game: g, last } = this; this.wait += dt; if (this.real) this.calm += dt;
    g.players.forEach((p, i) => { const q = last[i] ??= { x: p.x, z: p.z }, d = Math.hypot(p.x - q.x, p.z - q.z); q.x = p.x; q.z = p.z; if (d > 0.001 && d < 0.8 && !p.down) this.count('steps', d, p); }); if (this.wait < 0.5) return;
    const t = this.wait, { b } = this, D = new Date(); this.wait = 0; this.day = dayOf(); plus(this.today, 'secs', t); this.most('calm', this.calm); if (!g.mine) this.most('level', this.level); this.run && (this.run.secs += t);
    const hour = b.week[`${(D.getDay() + 6) % 7}-${D.getHours()}`] ??= {}; plus(hour, 'secs', t); plus(hour.kind ??= {}, this.kind, t); plus(hour.mode ??= {}, g.modeName, t);
    for (const p of g.players) if (!p.brain && !p.role) { plus(b.heroes[p.i], 'secs', t); if (g.mine) continue; plus(hour.suit ??= {}, p.outfit, t / g.players.length); plus(b.suits[p.outfit] ??= {}, 'secs', t); if (!this.real) continue; if (!p.down) this.spot(p, 2, t); if (p.room?.awake && !p.room.cleared) plus(b.using[p.arms?.weapon || 'sword'] ??= {}, 'secs', t); }
    if ((this.saveIn += t) > 45) this.save();
  }

  // ---------------------------------- one floor, one boss, one other game ---
  begin(what, id, part = '') { this.stop(); if (this.game.sandbox || this.game.trial) return; const { game: g } = this; this.last = []; this.calm = 0; this.run = { what, id, part: String(part).slice(0, 30), secs: 0, score: 0, level: this.level, over: g.over || 0, round: g.round || 0, ghost: g.haunted ? 1 : 0, mode: g.modeName, players: g.count }; }
  get health() { const L = this.game.players; return share(L.reduce((t, p) => t + Math.max(0, p.s.health), 0), L.reduce((t, p) => t + p.maxHealth, 0)); }
  boss(e) { if (this.real && this.run) this.fight = { e, at: this.game.clock, level: this.level }; }
  // What happened with it: won, fell, or left.
  note(run, list, row) { this.b[list].push([Math.round(Date.now() / 1000), ...row]); trim(this.b); this.dirty = true; }
  first(k, won, level, ahead) { const { firsts } = this.b, o = firsts[k] ??= [0, 0, 0, 0]; if (o[3]) return; o[0]++; if (won) { o[1] = level; o[2] = ahead; o[3] = Math.round(Date.now() / 1000); } }
  endBoss(result) {
    const { fight: f, run: r } = this; this.fight = null; if (!f || !r) return; const { e } = f, ahead = f.level - (USUAL[r.id] || 1) - r.over; this.note(r, 'bosses', [e.type, r.mode, r.players, r.round, r.over, f.level, ahead, Math.round(this.game.clock - f.at), result === 'won' ? 0 : Math.max(1, share(e.hp, e.maxHp)), result === 'fell' ? 0 : this.health, result, r.ghost]);
    if (result !== 'left') this.first(['b', e.type, r.mode, r.players, Math.min(5, r.round)].join('|'), result === 'won', f.level, ahead);
  }
  end(result) {
    this.endBoss(result); const { run: r } = this; this.run = null; if (!r || (result === 'left' && r.secs < 10)) return; const { game: g } = this;
    if (r.what === 'floor') { this.note(r, 'floors', [r.id, r.mode, r.players, r.round, r.over, r.level, Math.round(result === 'won' ? g.floorTime : r.secs), result === 'fell' ? 0 : this.health, result, r.ghost]); if (result !== 'left') this.first(['f', r.id, r.mode, r.players, Math.min(5, r.round)].join('|'), result === 'won', r.level, r.level - (USUAL[r.id] || 1) - r.over); }
    else if (r.id !== 'house') this.note(r, 'games', [r.id, r.part, r.score, Math.round(r.secs), result]); this.save(true);
  }
  // A boss is beaten. That is the end of the floor too, but not for the Krampus fight, which has no floor of its own.
  won(e) { if (this.game.sandbox) return; if (e?.type === 'krampus') { this.endBoss('won'); this.run = null; this.save(true); } else this.end('won'); }
  krampus() { this.stop(); this.begin('krampus', FLOORS.findIndex(f => f.boss === 'nightwhisper')); }
  stop() { if (this.run?.what === 'krampus') { this.endBoss('left'); this.run = null; } else if (this.run) this.end('left'); }
  score(n) { if (!this.run || this.run.what !== 'game') return; this.run.score = Math.max(this.run.score, n); if (['tower', 'sleigh'].includes(this.run.id)) this.most(this.run.id, n); }
  // Two robots, or a robot and you. "tape" is what the match wrote down: see robots.js.
  robots(m, winner) {
    const { tape: t } = m, g = this.game; if (g.sandbox) return; const { b } = this, now = Math.round(Date.now() / 1000), bots = [m.red, m.blue].map(e => e?.robot), v = bots.map(d => (d ? g.trial ? d.version || versionOf(d) : versionOf(d) : 0)), names = bots.map(d => d?.name || 'You'), secs = Math.round(t.t);
    bots.forEach((d, i) => { if (!d) return; const o = b.bots[`${d.name}|${v[i]}`] ??= {}; o.when = now; plus(o, 'n'); plus(o, 'secs', secs); if (winner === ['red', 'blue'][i]) plus(o, 'won'); if (bots[1 - i]) { plus(o, 'goes', t.goes[i]); plus(o, 'hits', t.hits[i]); plus(o, 'faced', t.goes[1 - i]); plus(o, 'missed', t.goes[1 - i] - t.hits[1 - i]); } for (const [k, n] of Object.entries(t.blocks[i])) plus(o.blocks ??= {}, k, n); for (const [, side, k] of t.dots) if (side === i) plus(o.used ??= {}, k); });
    if (!g.trial) { const left = m.shares.map(n => Math.round(n * 100)); this.note(null, 'fights', [names[0], v[0], names[1], v[1], winner, secs, ...left]); b.shows.push({ when: now, names, v, winner, lines: t.lines, dots: t.dots, blocks: t.blocks }); trim(b); this.save(true); }
  }
  trial(a, va, c, vc, wins) { this.note(null, 'trials', [a, va, c, vc, wins[0], wins[1], wins[2]]); this.save(true); }
  // Only now and then: when something is finished, every 45 seconds, and when the page goes away.
  save(now = false) { if (this.game.sandbox || (!now && !this.dirty && this.saveIn === 0)) return; this.saveIn = 0; this.dirty = false; this.b.n++; put(KEY, write(all)); }
}
export const modeRank = m => MODE_ORDER.indexOf(m);
