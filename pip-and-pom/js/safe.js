// ---------------------------------------------------------------------------
// safe.js: looks after your progress. A copy is kept every day, and before anything that would replace a saved game.
// "Save to a file" puts everything from both games into one file, which any device can open. Here is also how much of the
// game you have found (in %), and the cheat page, which sets the saved game to whatever you like.
// ---------------------------------------------------------------------------
import { goldenOnes, setGolden } from './golden.js';
import { HEROES, MODES, MODE_ORDER, OUTFITS, OUTFIT_ORDER, AGAIN_ORDER, DARK_ORDER, GLITCH_ORDER, GHOST_ORDER, SPAIN_ORDER, BONUS_ORDER, GAME_ORDER, MIX_ORDER, COSTUMES, SPELLS, FRIEND, xpFor } from './config.js';
import { FLOORS, MAIN, GLITCH, SPAIN } from './floors.js';
import { COPIES, get, json, canSave, keys, mirror, OURS, put, putTwice, TWIN, unmirror } from './store.js';
import { BEATEN, bringBack, EARNED, EXTRAS, joinFile, lost, MILES, newStats, SAVES, setProgress, startOver, TIMES } from './keep.js';
import { GAMES, STEPS, progress } from './extras.js';
import { sfx } from './audio.js';
import { bothStats } from './stats.js';

const LIST = 'pip-and-pom-games', PHOTOS = 'pip-and-pom-photos', DRAWN = 'pip-and-pom-drawings', STATS = 'pip-and-pom-stats', DEVICE = 'pip-and-pom-device', FILED = 'pip-and-pom-filed', MOST = 6, PASSWORD = 'mincepie';
const STORY = [SAVES[1], SAVES[2], EXTRAS, BEATEN, TIMES], OWN = k => [COPIES, DEVICE, FILED].includes(k) || k.endsWith(TWIN), WEAPON = ['wand', 'boomerang', 'staff'];
const $ = id => document.getElementById(id), list = v => (Array.isArray(v) ? v : []);
const make = (tag, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls }), button = (text, fn, cls = '') => { const b = make('button', text, cls); b.onclick = () => { sfx('menu'); fn(b); }; return b; };

// ------------------------------------------------------------ the copies ---
const copies = () => { return list(json(get(COPIES))).filter(c => c?.data); };
const now = () => Object.fromEntries(STORY.map(k => [k, get(k)]).filter(([, v]) => v !== null));
export function keepCopy(why) {
  const data = now(), L = copies(); if (!data[SAVES[1]] && !data[SAVES[2]]) return; if (L[0] && JSON.stringify(L[0].data) === JSON.stringify(data)) return;
  L.unshift({ when: Date.now(), why, data }); while (L.length > MOST) { const days = L.filter(c => c.why === 'day'); L.splice(L.indexOf(days.length > 2 ? days.at(-1) : L.at(-1)), 1); }
  while (L.length && !put(COPIES, JSON.stringify(L))) L.pop();                                   // no room? Keep fewer.
}
export function dailyCopy() { const L = copies(), day = t => new Date(t).toDateString(); if (!L.some(c => day(c.when) === day(Date.now()))) keepCopy('day'); }
const WHY = { day: 'Kept that day', new: 'Before a new game', cheat: 'Before a cheat', file: 'Before opening a file', back: 'Before going back', things: 'Before bringing things back' };
const about = data => [1, 2].map(n => { const s = json(data[SAVES[n]]); return s?.stats && `${n === 1 ? '🧝' : '🧝🧝'} level ${Math.max(...s.stats.map(q => q.level || 1))}, floor ${(s.floor || 0) + 1}${s.won ? ', won' : ''}`; }).filter(Boolean).join(' · ');
// Exactly as it was then. Items that you have found since then wait in My progress.
function goBack(c) {
  keepCopy('back'); for (const n of [1, 2]) { const s = json(c.data[SAVES[n]]); if (s) startOver(n, s); else put(SAVES[n], null); } put(TIMES, c.data[TIMES] ?? null); setProgress(json(c.data[EXTRAS]), (c.data[BEATEN] || '').split(',').filter(Boolean)); location.reload();
}

// -------------------------------------------------------------- the file ---
export function pack() { const data = {}; for (const k of keys()) if (!OWN(k)) data[k] = get(k); return JSON.stringify({ kind: 'christmas-progress', version: 1, when: new Date().toISOString(), data }); }
// Pictures from the file, and yours. Is somebody in both? Then the one with more stars.
const bothBooks = (mine, theirs) => { const out = { ...mine }; for (const [id, o] of Object.entries(theirs)) if (o?.p && !(out[id]?.s > o.s)) out[id] = o; return out; };
const bothDrawn = (mine, theirs) => (Array.isArray(theirs) ? [...theirs, ...(Array.isArray(mine) ? mine : []).filter(d => !theirs.some(q => q?.id === d.id))] : mine);          // everybody's drawings
export function unpack(text) {
  const f = json(text), all = f?.kind === 'christmas-progress' && f.data && typeof f.data === 'object' ? Object.entries(f.data).filter(([k, v]) => OURS.test(k) && !OWN(k) && typeof v === 'string') : []; if (!all.length) return false;
  if (all.some(([k, v]) => Object.values(SAVES).includes(k) && !json(v)?.stats)) return false; keepCopy('file');
  const shop = 'pip-and-pom-workshop', left = get(shop), open = json(left); if (open?.levels && !open.gid && f.data[shop] && f.data[shop] !== left) { const id = 'g' + Date.now().toString(36) + 'o', name = `${open.name || 'My game'} (before)`.slice(0, 24); put('pip-and-pom-game-' + id, JSON.stringify({ ...open, gid: id, name })); put(LIST, JSON.stringify([...json(get(LIST), []), { id, name, levels: open.levels.length }])); }          // what you were making gets its own place in My games
  const mine = list(json(get(LIST))), theirs = list(json(f.data[LIST])), both = Object.entries({ ...Object.fromEntries(all), ...joinFile(f.data) }), was = both.map(([k]) => [k, get(k)]);
  for (const [k, v] of both) { const text = k === LIST ? JSON.stringify([...theirs, ...mine.filter(g => !theirs.some(t => t.id === g.id))]) : k === STATS ? bothStats(get(STATS), v) : k === PHOTOS ? JSON.stringify(bothBooks(json(get(PHOTOS), {}), json(v, {}))) : k === DRAWN ? JSON.stringify(bothDrawn(json(get(DRAWN), []), json(v, []))) : v; if (!put(k, text)) { was.forEach(([a, c]) => put(a, c)); return false; } }      // all of it or nothing, and no Workshop game or photo disappears
  for (const k of [EARNED, MILES, EXTRAS]) putTwice(k, json(get(k))); return true;
}
// A spare copy of everything in another part of the browser, and what to do if all the rest is gone.
let sparedAt = 0;
export function spare(now = false) { if (!now && Date.now() - sparedAt < 30000) return; if (![SAVES[1], SAVES[2]].some(get)) return; sparedAt = Date.now(); mirror(pack()); }
export async function rescue(game) { if ([SAVES[1], SAVES[2], EARNED].some(get)) return false; const t = await unmirror(); if (!t || game.state !== 'title' || !unpack(t)) return false; location.reload(); return true; }
const download = say => { put(FILED, Date.now()); giveFile(new File([pack()], `christmas-progress-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' }), say); };
export function giveFile(file, say) {
  const { name } = file;
  if (navigator.standalone && navigator.canShare?.({ files: [file] })) { navigator.share({ files: [file] }).catch(() => {}); return; }
  const a = make('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); say(`Saved as ${name}. Keep it somewhere safe!`);
}

// ------------------------------------------------------- how much is done ---
// Whoever finishes on Hard has done Easy and Normal as well. Extreme is extra: it is for the Golden Star Suit.
const HARD = MODE_ORDER.indexOf('hard') + 1;
// Everything anybody has ever found on this device. A new game does not make it smaller.
export function countFound(saves, beaten) {
  const f = progress.found ??= {}, add = (k, L) => { f[k] = [...new Set([...(f[k] || []), ...L])]; };
  for (const s of saves) if (s) { f.floors = Math.max(f.floors || 0, s.won ? MAIN : s.best || 0); f.dark = Math.max(f.dark || 0, s.darkWon ? GLITCH - MAIN : (s.darkBest || 1) - 1); f.glitch = Math.max(f.glitch || 0, s.glitchWon ? SPAIN - GLITCH : (s.glitchBest || 1) - 1); f.spain = Math.max(f.spain || 0, s.spainWon ? FLOORS.length - SPAIN : (s.spainBest || 1) - 1); for (const q of s.stats) { add('outfits', q.outfits.filter(o => COSTUMES.includes(o))); add('spells', q.spells.filter(o => SPELLS[o])); add('weapons', q.weapons.filter(o => WEAPON.includes(o))); add('friends', [q.pet && 'cat', q.friend && 'snowman'].filter(Boolean)); } }
  const n = k => (f[k] || []).length, secret = f.dark || progress.krampus;
  return [['🚪', 'Floors', f.floors || 0, MAIN], [secret ? '🌀' : '❓', secret ? 'Secret floors' : 'Something secret', f.dark || 0, GLITCH - MAIN], [f.glitch || saves.some(q => q?.glitchFound) ? '👾' : '❓', f.glitch || saves.some(q => q?.glitchFound) ? 'Glitch floors' : 'Something else', f.glitch || 0, SPAIN - GLITCH], [f.spain || saves.some(q => q?.spainFound) ? '🇪🇸' : '❓', f.spain || saves.some(q => q?.spainFound) ? 'Spanish floors' : 'Something far away', f.spain || 0, FLOORS.length - SPAIN], ['👕', 'Costumes', n('outfits'), COSTUMES.length], ['🔮', 'Spells', n('spells'), Object.keys(SPELLS).length], ['🪄', 'Weapons', n('weapons'), WEAPON.length], ['🐱', 'Friends', n('friends'), 2], ['🏆', 'Finished up to Hard', Math.min(HARD, Math.max(-1, ...beaten.map(m => MODE_ORDER.indexOf(m))) + 1), HARD], ['🎁', 'More games', Object.keys(GAMES).filter(id => progress.done[id]).length, Object.keys(GAMES).length]];
}
export const percent = L => { const all = L.reduce((t, [, , a, b]) => t + Math.min(1, a / b), 0) / L.length; return all >= 1 ? 100 : Math.min(99, Math.floor(all * 100)); };

export function showProgress(game, L) {
  const say = t => { $('progress-say').textContent = t; }, n = percent(L), tiles = L.map(([icon, name, a, b]) => { const d = make('div', '', 'found' + (a >= b ? ' all' : '')); d.append(make('b', `${icon} ${name}`), make('span', `${Math.min(a, b)} of ${b}`)); return d; });
  $('progress-n').textContent = `${n}%`; $('progress-bar').style.width = `${n}%`; $('progress-found').replaceChildren(...tiles); say(canSave() ? '' : '⚠️ This browser is not keeping your game. Is it a private window?');
  $('progress-tools').replaceChildren(button('💾 Save to a file', () => download(say), 'go'), button('📂 Open a file', () => $('progress-file').click()), button('🔑 Cheats', () => { if (game.cheats) game.openCheats(); else { $('cheat-ask').classList.remove('hidden'); $('cheat-word').value = ''; $('cheat-word').focus(); } }));
  const back = lost(game.count).flat().length; if (back) $('progress-tools').append(button(`🎒 Bring back ${back === 1 ? 'a thing' : `${back} things`} you once had`, b => { if (!b.sure) { b.sure = true; b.textContent = '🎒 Put them all in this game?'; return; } keepCopy('things'); bringBack(game.count); sfx('outfit'); game.openProgress(); $('progress-say').textContent = '🎒 There you are! It is all in the wardrobe.'; }));
  const at = Number(get(FILED)), days = Math.floor((Date.now() - at) / 864e5); $('progress-filed').textContent = !at ? 'You have never saved to a file on this device.' : days < 1 ? 'You saved to a file today.' : `You last saved to a file ${days === 1 ? 'yesterday' : `${days} days ago`}.`;
  $('progress-file').onchange = async e => { const file = e.target.files[0]; e.target.value = ''; if (!file) return; const text = file.size < 2e7 ? await file.text() : ''; if (unpack(text)) location.reload(); else { sfx('no'); say('That file is not saved progress from these games, so nothing was changed.'); } };
  const old = copies(); $('progress-copies').replaceChildren(...old.map(c => { const d = make('div', '', 'copy'), words = make('p'); words.append(make('b', `${new Date(c.when).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · ${WHY[c.why] || ''}`), make('br'), about(c.data)); d.append(words, button('Go back to this', b => { if (!b.sure) { b.sure = true; b.textContent = 'Really?'; return; } goBack(c); })); return d; })); $('progress-old').hidden = !old.length;
  const word = () => { if ($('cheat-word').value.toLowerCase().replace(/[^a-z]/g, '') === PASSWORD) { $('cheat-ask').classList.add('hidden'); game.cheats = true; sfx('solve'); game.openCheats(); } else { sfx('no'); say('That is not the password.'); $('cheat-word').value = ''; } }; $('cheat-ok').onclick = word; $('cheat-word').onkeydown = e => { if (e.key === 'Enter') word(); }; $('cheat-ask').classList.add('hidden');
}

// ---------------------------------------------------------------- cheats ---
export const ICONS = ['🌀', '🌿', '🌙', '🤖', '🧦', '🎅', '🕹️', '👾', '⭐', '🪅', '🪵', '🐪', '🕛'];       // the secret floors
const WHO = { 1: [['', 'No'], ['0', 'Yes']], 2: [['', 'Nobody'], ['0', HEROES[0].name], ['1', HEROES[1].name], ['01', 'Both']] };
const YES = [[false, 'No'], [true, 'Yes']], LEVELS = [1, 3, 5, 8, 10, 15, 20, 25, 30, 40];
const main = OUTFIT_ORDER, sets = [[], main, [...main, ...AGAIN_ORDER], [...main, ...AGAIN_ORDER, ...DARK_ORDER, ...GLITCH_ORDER, ...GHOST_ORDER, ...SPAIN_ORDER, ...GAME_ORDER, ...MIX_ORDER, ...BONUS_ORDER]], magics = [0, 1, 3, 5, Object.keys(SPELLS).length], SAME = ['same', 'No change'];
function read(game, s) {
  const q = s?.stats[0] || newStats(); return { golden: goldenOnes(game.count).map((v, i) => (v ? i : '')).join(''), wins: Math.min(5, s?.round ?? (s?.won ? 1 : 0)), floor: s?.floor || 0, level: LEVELS.includes(q.level) ? q.level : 'same', mode: game.modeName, costumes: 'same', magic: 'same', weapons: 'same', cat: !!q.pet, snowman: q.friend || 0, krampus: !!s?.darkWon, glitch: !!s?.glitchWon, spain: !!s?.spainWon, ghost: progress.ghost, steps: progress.steps, more: progress.krampus, camera: !!progress.found?.camera, all: percent(countFound([], game.beaten)) === 100 };
}
const rows = (game, was) => [
  ['golden', '🌟 Golden elf: nothing can hurt you', WHO[game.count]],
  ['wins', '🏆 Times you have won the story', [0, 1, 2, 3, 4, 5].map(n => [n, String(n)])], ['floor', '🚪 Continue on floor', FLOORS.map((f, i) => [i, i < MAIN ? String(i + 1) : ICONS[i - MAIN]])], ['level', '⭐ Level', [...(LEVELS.includes(was) ? [] : [['same', `${was} (now)`]]), ...LEVELS.map(n => [n, String(n)])]], ['mode', '🌶️ How hard', MODE_ORDER.map(m => [m, MODES[m].name])],
  ['costumes', '👕 Costumes', [SAME, [0, 'None'], [1, 'First game'], [2, 'And replays'], [3, 'All of them']]], ['magic', '🔮 Spells', [SAME, ...magics.map(n => [n, n === magics.at(-1) ? 'All' : String(n)])]], ['weapons', '🪄 Every weapon', [SAME, ...YES]], ['cat', '🐱 The cat', YES], ['snowman', '⛄ Snowman friend', Array.from({ length: FRIEND.most + 1 }, (_, i) => [i, i ? '⛄'.repeat(i) : 'No'])],
  ['krampus', '😈 Krampus beaten', YES], ['glitch', '👾 Glitch world beaten', YES], ['spain', '🇪🇸 Spanish world beaten', YES], ['ghost', '👻 Ghost mode open', YES], ['camera', '📷 The camera', YES], ['all', '🏰 Everything found, 100%', YES], ['steps', '🎁 More games open', [[0, 'None'], ...Array.from({ length: STEPS }, (_, i) => [i + 1, Object.values(GAMES).filter(o => o.step <= i + 1).map(o => o.icon).join('')])]], ['more', '🎁 And these', [[false, 'No'], [true, Object.values(GAMES).filter(o => o.krampus).map(o => o.icon).join('')]]],
];
export function showCheats(game, s) {
  const c = read(game, s), was = s?.stats[0].level || 1, form = $('cheat-form'), draw = () => { form.replaceChildren(...rows(game, was).map(([key, label, opts]) => { const d = make('div', '', 'row'), L = make('div', '', 'opts'); d.dataset.key = key; for (const [v, text] of opts) L.append(button(text, () => { c[key] = v; if (key === 'krampus' && v) c.more = true; if (key === 'wins') c.steps = Math.min(STEPS, Math.max(c.steps, v)); draw(); }, 'opt' + (c[key] === v ? ' chosen' : ''))); d.append(make('b', label), L); return d; })); };
  $('cheat-who').textContent = `This sets the ${game.count}-player game. The old one is kept in My progress.`; draw(); $('cheat-set').onclick = () => { sfx('outfit'); setState(game, s, c); game.title(); };
}
// Write a saved game like this. What was not touched stays as it was, and choosing more costumes never takes one away.
export function setState(game, s, c) {
  keepCopy('cheat'); if (c.golden !== undefined) setGolden(game.count, Array.from({ length: game.count }, (_, i) => c.golden.includes(i))); const was = read(game, s), every = c.all && !was.all, both = (a, b) => [...new Set([...a, ...b])], stats = (s?.stats || game.fresh()).map(q => {
    const old = q.level, learn = every ? Object.keys(SPELLS) : c.magic === 'same' ? q.spells : Object.keys(SPELLS).slice(0, c.magic), level = c.level === 'same' ? old : c.level, n = { ...newStats(), ...q, level, outfits: c.costumes === 0 && !every ? ['plain'] : both(q.outfits, [...(sets[c.costumes] || []), ...(every ? COSTUMES : [])]), spells: learn, weapons: every || c.weapons === true ? both(q.weapons, WEAPON) : c.weapons ? q.weapons : ['sword'], pet: c.cat || every, petAway: c.cat && !!q.petAway, friend: every ? Math.max(1, c.snowman) : c.snowman };
    if (level !== old) { const fresh = newStats(); n.xp = level > 1 ? xpFor(level - 1) : 0; n.sword = fresh.sword + level; n.maxHealth = fresh.maxHealth + (level - 1) * 6; n.tough = Math.floor(level / 8); n.power = 1 + level * 0.03; n.wait = Math.max(0.5, 1 - level * 0.015); n.mana = fresh.mana; if (level < 8) delete n.jingle; }
    if (!n.outfits.includes(n.outfit)) n.outfit = 'plain'; if (!n.weapons.includes(n.weapon)) n.weapon = 'sword'; if (!learn.includes(n.spell)) n.spell = learn[0] || null; n.health = n.maxHealth; return n;
  }), far = c.floor - SPAIN + 1, deep = far > 0 ? 0 : c.floor - GLITCH + 1, dark = deep > 0 || far > 0 ? 0 : c.floor - MAIN + 1, best = c.wins ? MAIN - 1 : Math.max(Math.min(c.floor, MAIN - 1), dark > 0 || deep > 0 || far > 0 ? s?.best || 0 : 0);
  startOver(game.count, { floor: c.floor, best, won: c.wins > 0, round: c.wins === was.wins ? s?.round ?? c.wins : c.wins, spainBest: c.spain ? FLOORS.length - SPAIN : Math.max(0, far, was.spain ? 0 : s?.spainBest || 0), spainWon: !!c.spain, spainFound: !!c.spain || far > 0 || (!was.spain && !!s?.spainFound), glitchBest: c.glitch ? SPAIN - GLITCH : Math.max(0, deep, was.glitch ? 0 : s?.glitchBest || 0), glitchWon: c.glitch, glitchFound: c.glitch || deep > 0 || (!was.glitch && !!s?.glitchFound), darkBest: c.krampus ? GLITCH - MAIN : Math.max(0, dark, was.krampus ? 0 : s?.darkBest || 0), darkWon: c.krampus, found: c.krampus || dark > 0 || (!was.krampus && !!s?.found), easiest: MODE_ORDER.indexOf(c.mode), stage: '', ...(s && c.floor === s.floor ? { stage: s.stage, over: s.over, twist: s.twist } : {}), owed: s?.owed, stats });          // cards you have not picked yet are still yours
  if (c.mode === 'extreme' && !game.canPlay('extreme')) game.beaten.push('hard'); game.setMode(c.mode); progress.steps = c.steps; progress.krampus = c.more; progress.ghost = !!c.ghost; progress.found.camera = !!c.camera; if (!c.ghost) { game.ghosts = false; put('pip-and-pom-ghost', ''); } if (c.all) {
    Object.assign(progress, { steps: STEPS, krampus: true, ghost: true }); Object.assign(progress.found, { floors: MAIN, dark: GLITCH - MAIN, glitch: SPAIN - GLITCH, spain: FLOORS.length - SPAIN, outfits: [...COSTUMES], spells: Object.keys(SPELLS), weapons: [...WEAPON], friends: ['cat', 'snowman'] });
    for (const id of Object.keys(GAMES)) progress.done[id] = true; game.beaten = [...MODE_ORDER];
  }
  setProgress(progress, game.beaten);
}
