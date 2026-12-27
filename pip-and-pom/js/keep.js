// ---------------------------------------------------------------------------
// keep.js: makes sure that nothing you have earned is ever lost. Every saved game is read and written here, and nowhere else.
//
// Three things are written down, apart from each other:
//   the saved game      where you are, and what you have
//   the items           (pip-and-pom-earned)      everything each elf has ever had, in this game and in older ones
//   the milestones      (pip-and-pom-milestones)  what you did ("beat Krampus", "opened this chest"), and what it was worth
// Each time a game is read or written the three are compared, and whatever is missing is put back (heal). Only two of them
// can be wrong in the same way if somebody chose it: a new game, the cheat page, or going back to an older copy. Those start a new
// "run" (a name for one go through the story). The items of the old run move to "ever", and My progress can bring them back.
//
// To add a reward: a line in REWARDS, and game.earn('its name') where it is won. Never push to s.outfits yourself: use give().
// ---------------------------------------------------------------------------
import { AGAIN_GIFTS, ITEMS, MODE_ORDER, OUTFITS, PLAYER, SPELLS, xpFor } from './config.js';
import { FLOORS, MAIN } from './floors.js';
import { get, json, put, putTwice, readTwice } from './store.js';

export const SAVES = { 1: 'pip-and-pom-save-1', 2: 'pip-and-pom-save-2' }, EXTRAS = 'pip-and-pom-extras', BEATEN = 'pip-and-pom-beaten', TIMES = 'pip-and-pom-times', EARNED = 'pip-and-pom-earned', MILES = 'pip-and-pom-milestones';
export const newStats = () => ({ health: PLAYER.health, maxHealth: PLAYER.health, sword: PLAYER.sword, power: 1, wait: 1, tough: 0, xp: 0, level: 1, item: null, friend: 0, outfit: 'plain', outfits: ['plain'], weapon: 'sword', weapons: ['sword'], spells: [], spell: null, mana: 100, pet: false, petAway: false });
export const newRun = () => 'r' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36);

// --------------------------------------------------------------- rewards ---
// What a milestone is worth, for every elf who was there. It is looked up each time, so a reward that is added later is given to
// everybody who has already done it.
export const REWARDS = { krampus: ['outfit:krampus'], glitch: ['outfit:glitch'], spain: ['outfit:sombrero'], ghostsanta: ['outfit:ghost'], sack: ['outfit:santa'], legend: ['outfit:gold'] };
const PROOF = { darkWon: 'krampus', glitchWon: 'glitch', spainWon: 'spain' };                     // what a saved game says, and the milestone it proves
const LISTS = { outfit: 'outfits', spell: 'spells', weapon: 'weapons' }, SETS = Object.values(LISTS), ARMS = ['sword', ...AGAIN_GIFTS.filter(g => g.startsWith('weapon:')).map(g => g.slice(7))], KNOWN = { outfits: id => !!OUTFITS[id], spells: id => !!SPELLS[id], weapons: id => ARMS.includes(id) };
// The one and only way to give somebody something to keep. True if it is new.
export function give(s, gift) {
  const [kind, id] = gift.split(':'), k = LISTS[kind]; if (k) { if ((s[k] ??= []).includes(id)) return false; s[k].push(id); return true; }
  if (kind === 'pet') { const had = s.pet; s.pet = true; return !had; } if (kind === 'friend') { const had = s.friend; s.friend = Math.max(1, s.friend || 0); return !had; } return false;
}
export const LASTING = ['outfit', 'spell', 'weapon', 'pet', 'friend'];                            // the kinds of thing you keep

// --------------------------------------------------------- putting together ---
// Two elves become one, with everything that either had. The order does not matter, and twice is the same as once.
const MOST = ['level', 'xp', 'maxHealth', 'sword', 'power', 'tough', 'mana', 'friend'], words = L => (Array.isArray(L) ? L.filter(v => typeof v === 'string') : []), good = v => Number.isFinite(v) && v >= 0;
export function joinElf(a, b) {
  const o = {}; for (const k of SETS) o[k] = [...new Set([...words(a?.[k]), ...words(b?.[k])])]; for (const k of MOST) { const v = [a?.[k], b?.[k]].filter(good); if (v.length) o[k] = Math.max(...v); }
  const w = [a?.wait, b?.wait].filter(v => good(v) && v > 0); if (w.length) o.wait = Math.min(...w); for (const k of ['pet', 'jingle']) if (a?.[k] || b?.[k]) o[k] = true; return o;
}
const YES = ['won', 'darkWon', 'found', 'glitchWon', 'glitchFound', 'spainWon', 'spainFound'], FAR = ['best', 'round', 'darkBest', 'glitchBest', 'spainBest'];
const joinFlags = (a, b) => { const o = {}; for (const k of YES) if (a?.[k] || b?.[k]) o[k] = true; for (const k of FAR) { const v = [a?.[k], b?.[k]].filter(good); if (v.length) o[k] = Math.max(...v); } return o; };
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)), joinWho = (n, a, b) => each(n, i => joinElf(a?.[i], b?.[i]));
const joinMarks = (a = {}, b = {}) => { const o = { ...a }; for (const [id, m] of Object.entries(b || {})) o[id] = o[id] ? { t: Math.min(o[id].t || m.t, m.t || o[id].t), g: each(2, i => [...new Set([...words(o[id].g?.[i]), ...words(m?.g?.[i])])]) } : m; return o; };

// ----------------------------------------------------------- the records ---
const items = () => { const L = readTwice(EARNED, 'ever') || {}; L.ever = L.ever && typeof L.ever === 'object' ? L.ever : {}; return L; }, miles = () => { const M = readTwice(MILES, 'device') || {}; M.device = M.device && typeof M.device === 'object' ? M.device : {}; return M; };
const gifts = (marks, i) => Object.entries(marks || {}).flatMap(([id, m]) => [...(REWARDS[id] || []), ...words(m?.g?.[i])]);
const rewarded = (n, who, marks) => each(n, i => { const e = joinElf(who?.[i]); gifts(marks, i).forEach(g => give(e, g)); return e; });
// Another run begins: what belongs to the old one goes to "ever".
function turn(L, M, n, run) {
  if (L[n] && L[n].run !== run) { L.ever[n] = joinWho(n, L.ever[n], rewarded(n, L[n].who, M[n]?.run === L[n].run ? M[n].m : {})); delete L[n]; }
  if (M[n] && M[n].run !== run) { L.ever[n] = joinWho(n, L.ever[n], rewarded(n, [], M[n].m)); delete M[n]; } L[n] ??= { run, who: [], flags: {} }; M[n] ??= { run, m: {} };
}
const store = (L, M) => { const a = putTwice(MILES, M), b = putTwice(EARNED, L); return a && b; };
// Something was done. per: a list of gifts for each elf, if REWARDS does not say it.
export function mark(n, run, id, per = []) { const L = items(), M = miles(); turn(L, M, n, run); M[n].m = joinMarks(M[n].m, { [id]: { t: Date.now(), g: each(2, i => words(per[i])) } }); return store(L, M); }

// -------------------------------------------------------- the saved games ---
// Compares a saved game with the records, and gives back one with nothing missing and nothing broken in it.
function heal(n, raw, L, M) {
  const ok = Array.isArray(raw?.stats) && raw.stats.some(q => q && typeof q === 'object'); if (!ok && !L[n]) return null;
  const run = (ok && raw.run) || L[n]?.run, same = L[n]?.run === run ? L[n] : null, marks = (M[n] && M[n].run === run && M[n].m) || {}, s = { ...(ok ? raw : {}), run, ...joinFlags(raw, same?.flags) };
  for (const [flag, id] of Object.entries(PROOF)) if (marks[id]) s[flag] = true; const done = { ...marks }; for (const [flag, id] of Object.entries(PROOF)) if (s[flag]) done[id] ??= {};
  if (M.device['game:sack'] && ![1, 2].some(k => [...(L[k]?.who || []), ...(L.ever[k] || [])].some(e => words(e?.outfits).includes('santa')))) done.sack ??= {};           // won before milestones were written down
  if (M.device.legend) done.legend ??= {};                 // for everything on this device, so every game on it has the suit
  if (!FLOORS[s.floor] || !Number.isInteger(s.floor)) { s.floor = s.won ? 0 : Math.min(MAIN - 1, s.best || 0); s.stage = ''; } if (typeof s.stage !== 'string') s.stage = '';
  s.stats = rewarded(n, joinWho(n, ok ? raw.stats : [], same?.who), done).map((e, i) => {
    const q = (ok && raw.stats[i]) || {}, fresh = newStats(), o = { ...fresh, ...q }; if (OUTFITS[q.outfit]) give(e, `outfit:${q.outfit}`); for (const k of SETS) o[k] = [...new Set([...fresh[k], ...e[k]])].filter(KNOWN[k]);
    for (const k of [...MOST, 'wait']) o[k] = e[k] ?? fresh[k]; if (!(o.maxHealth > 0)) o.maxHealth = fresh.maxHealth; o.level = Math.max(1, Math.floor(o.level)); if (e.pet) o.pet = true; if (e.jingle) o.jingle = true; o.xp = Math.max(o.xp, o.level > 1 ? xpFor(o.level - 1) : 0); if (!good(o.health)) o.health = o.maxHealth;
    if (!o.outfits.includes(o.outfit)) o.outfit = 'plain'; if (!o.weapons.includes(o.weapon)) o.weapon = 'sword'; if (!o.spells.includes(o.spell)) o.spell = o.spells[0] || null; if (o.item && !ITEMS[o.item]) o.item = null; return o;
  }); return s;
}
// Reading changes nothing. A game that is damaged or gone is made again from the records.
export const loadSave = n => heal(n, json(get(SAVES[n])), items(), miles());
// Writing: first the records, then the game. An older page that is still open somewhere can only add, never take away.
export function writeSave(n, save) {
  const L = items(), M = miles(), run = save.run || L[n]?.run || newRun(); turn(L, M, n, run); const raw = json(get(SAVES[n])), other = raw?.run === run ? raw : null, s = heal(n, { ...save, run, ...joinFlags(save, other) }, L, M);
  L[n] = { run, who: joinWho(n, joinWho(n, L[n].who, save.stats), joinWho(n, s.stats, other?.stats)), flags: joinFlags(L[n].flags, s) }; const did = {}; for (const [flag, id] of Object.entries(PROOF)) if (s[flag]) did[id] = { t: Date.now(), g: [[], []] }; for (let k = 1; k <= Math.min(99, s.round || 0); k++) did[`won:${k}`] = { t: Date.now(), g: [[], []] };
  M[n].m = joinMarks(did, M[n].m); for (const id in did) if (M[n].m[id].t > did[id].t) M[n].m[id].t = did[id].t; const kept = store(L, M), done = heal(n, s, L, M); return { ok: put(SAVES[n], JSON.stringify(done)) && kept, save: done };
}
// Somebody chose this: a new game, a cheat, or an older copy. It is exactly what they asked for, and the old items wait in "ever".
export const startOver = (n, save) => writeSave(n, { ...save, run: newRun() });
// Elves for a new game. What was won for the whole device (the Golden Star Suit) is theirs from the start.
export const newElves = n => each(n, () => { const s = newStats(); if (miles().device.legend) REWARDS.legend.forEach(g => give(s, g)); return s; });
// After a save: what came back is given to the elves who are playing.
export function refresh(stats, healed, floor = []) { stats.forEach((s, i) => { const q = { ...healed.stats[i] }; for (const { kind, id } of floor.filter(p => p.owner === i)) { const k = LISTS[kind]; if (k && !s[k].includes(id)) q[k] = q[k].filter(o => o !== id); if (kind === 'pet' && !s.pet) delete q.pet; if (kind === 'friend' && !s.friend) delete q.friend; }          // still on the floor: they pick it up themselves
    for (const k of [...SETS, ...MOST, 'wait', 'pet', 'jingle']) if (q[k] !== undefined && JSON.stringify(s[k]) !== JSON.stringify(q[k])) s[k] = q[k]; }); }

// What an elf has ever had, in any game on this device, but not in this one: [['outfit:owl', ...], [...]]
export function lost(n) {
  const L = items(), M = miles(), s = loadSave(n), other = 3 - n, f = readProgress().found, found = { outfits: f.outfits, spells: f.spells, weapons: f.weapons, pet: words(f.friends).includes('cat'), friend: words(f.friends).includes('snowman') ? 1 : 0 };          // what the % counts: it is older than these records
  return each(n, i => { const all = [L.ever[n]?.[i], L.ever[other]?.[i], L[other] && rewarded(other, L[other].who, M[other]?.run === L[other].run ? M[other].m : {})[i], found].reduce(joinElf, {}), has = s?.stats[i] || newStats(); return [...Object.entries(LISTS).flatMap(([kind, k]) => all[k].filter(id => KNOWN[k](id) && !has[k].includes(id)).map(id => `${kind}:${id}`)), ...(all.pet && !has.pet ? ['pet'] : []), ...(all.friend && !has.friend ? ['friend'] : [])]; });
}
export function bringBack(n) { const back = lost(n), s = loadSave(n) || { floor: 0, stage: '', run: newRun(), stats: each(n, newStats) }; s.stats.forEach((q, i) => back[i].forEach(g => give(q, g))); return writeSave(n, s).ok; }

// ------------------------------------------------- the rest: extra games ---
// Numbers only go up, "yes" stays yes, and lists only get longer. Words you have learned and the mystery may change both ways.
const FREE = ['words', 'caso'];
export function join(a, b, name = '') {
  if (a == null) return b; if (b == null) return a; if (Array.isArray(a) && Array.isArray(b)) return name === 'pillow' ? each(Math.max(a.length, b.length), i => Math.max(a[i] || 0, b[i] || 0)) : [...new Set([...a, ...b])];
  if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b); if (typeof a === 'boolean' && typeof b === 'boolean') return a || b; if (typeof a !== typeof b || typeof a !== 'object' || Array.isArray(a) !== Array.isArray(b)) return a;
  if (name === 'words') return { ...b, ...a }; if (FREE.includes(name)) return a; const o = { ...b }; for (const k in a) o[k] = join(a[k], b[k], k); return o;
}
export const BLANK = () => ({ steps: 0, krampus: false, ghost: false, best: {}, done: {}, found: {}, seen: {}, words: {}, told: {}, caso: null });
const clean = p => { const o = BLANK(); for (const k in o) { const v = p?.[k]; if (v != null && (o[k] === null || (typeof v === typeof o[k] && !Array.isArray(v) && (typeof v !== 'number' || good(v))))) o[k] = v; } return o; };
// The milestones of this device, and how to see them in the progress.
const marksOf = (p, beaten) => [...each(Math.min(9, p.steps), i => `steps:${i + 1}`), ...(p.krampus ? ['krampus'] : []), ...(p.ghost ? ['ghosts'] : []), ...['camera', 'castle', 'legend'].filter(k => p.found[k]), ...Object.keys(p.done).filter(id => p.done[id]).map(id => `game:${id}`), ...beaten.map(m => `mode:${m}`)];
function apply(p, device) { for (const id of Object.keys(device)) { const [kind, v] = id.split(':'); if (kind === 'steps') p.steps = Math.max(p.steps, Number(v) || 0); if (kind === 'krampus') p.krampus = true; if (kind === 'ghosts') p.ghost = true; if (['camera', 'castle', 'legend'].includes(kind)) p.found[kind] = true; if (kind === 'game') p.done[v] = true; } return p; }
export const readProgress = () => apply(clean(readTwice(EXTRAS, 'steps')), miles().device);
export const readBeaten = () => { const L = [...(get(BEATEN) || '').split(','), ...Object.keys(miles().device).filter(k => k.startsWith('mode:')).map(k => k.slice(5))]; return MODE_ORDER.filter(m => L.includes(m)); };
function writeDevice(p, beaten, fresh) { const M = miles(), old = fresh ? {} : M.device, t = Date.now(); M.device = { ...old }; for (const id of marksOf(p, beaten)) M.device[id] = old[id] || t; return putTwice(MILES, M); }
// Another page may have found something too, so what is there already is never written over.
export function writeProgress(p) { Object.assign(p, join(clean(p), readProgress())); return writeDevice(p, readBeaten()) && putTwice(EXTRAS, p); }
export function writeBeaten(L) { const all = MODE_ORDER.filter(m => L.includes(m) || readBeaten().includes(m)); writeDevice(readProgress(), all); return put(BEATEN, all.join()); }
// Exactly this, because somebody chose it.
export function setProgress(p, beaten) { const q = clean(p); return writeDevice(q, beaten, true) && put(BEATEN, beaten.join()) && putTwice(EXTRAS, q); }
export const joinTimes = (a, b) => { const o = { ...a }; for (const [k, t] of Object.entries(b || {})) if (good(t) && !(o[k] <= t)) o[k] = t; return o; };

// ------------------------------------------------------------- from a file ---
// Puts the records from a file together with ours. data: name -> text, as in the file. Gives back what must be written.
export function joinFile(data) {
  const out = {}, L = items(), M = miles(), read = k => { const o = json(data[k]); return o && typeof o === 'object' ? o : {}; }, L2 = read(EARNED), M2 = read(MILES); L2.ever ??= {};
  for (const n of [1, 2]) {
    L.ever[n] = joinWho(n, L.ever[n], L2.ever[n]); const s = json(data[SAVES[n]]); if (!s) continue; s.run ||= newRun(); turn(L, M, n, s.run); out[SAVES[n]] = JSON.stringify(s);                 // a game without a name gets one, so it is not mixed up with yours
    if (L2[n]?.run === s.run) { L[n].who = joinWho(n, L[n].who, L2[n].who); L[n].flags = joinFlags(L[n].flags, L2[n].flags); } if (M2[n]?.run === s.run) M[n].m = joinMarks(M[n].m, M2[n].m);
  }
  M.device = { ...(M2.device || {}), ...M.device }; out[EARNED] = JSON.stringify(L); out[MILES] = JSON.stringify(M); out[EXTRAS] = JSON.stringify(join(clean(read(EXTRAS)), readProgress())); if (data[BEATEN] != null) out[BEATEN] = MODE_ORDER.filter(m => data[BEATEN].split(',').includes(m) || readBeaten().includes(m)).join(); if (data[TIMES] != null) out[TIMES] = JSON.stringify(joinTimes(json(get(TIMES), {}), read(TIMES))); return out;
}
