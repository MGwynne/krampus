// ---------------------------------------------------------------------------
// extras.js: the games you win by finishing the story: a house, a snowball fight, a tower, and more. This file knows which
// ones are open, draws the list on the title page, and has the things they all share. Each game is in its own file.
//
// The first two open the first time you win. After that, every win opens the next ones in the list, so nobody misses any,
// however many times they had already won. Beating Krampus opens the last two.
// ---------------------------------------------------------------------------
import { BLANK, join, readProgress, writeProgress } from './keep.js';
import { newStats } from './player.js';
import { noPuzzle, drawRoom, spots } from './custom.js';
import { MODES } from './config.js';
import { Hazards } from './dark.js';
import { Enemy } from './enemies.js';
import { sfx, music } from './audio.js';

const $ = id => document.getElementById(id);
export const GAMES = {
  house: { icon: '🏠', name: 'Your house', text: 'Your costumes, pets and prizes', step: 1 },
  duel: { icon: '❄️', name: 'Snowball fight', text: 'Pip against Pom!', step: 1 },
  brothers: { icon: '🥊', name: "Brothers' ring", text: 'An elf against a boss, with pillows!', step: 1 },
  eve: { icon: '🌙', name: 'Christmas Eve', text: 'A quiet ride before bed', step: 1 },
  sleigh: { icon: '🛷', name: 'Sleigh chase', text: 'Fly over the rooftops', step: 2 },
  tower: { icon: '🗼', name: 'Endless tower', text: 'How high can you climb?', step: 2 },
  mask: { icon: '🎭', name: 'The Mask', text: "Krampus's mask has woken up", step: 3 },
  hack: { icon: '💻', name: 'Hacker Elves', text: 'Mend the code, crack the combo!', step: 3 },
  rocket: { icon: '🚀', name: 'Rocket builder', text: 'Build it, launch it, find out why it fell down', step: 1, late: true },
  casino: { icon: '🎰', name: 'The Lucky Snowflake', text: 'Cards and roulette, for chocolate', late: true, how: 'Find the casino. It is somewhere you can count on' },
  baddie: { icon: '😈', name: 'Baddie Mode', text: 'Be Krampus or Master Santa!', krampus: true },
  castle: { icon: '🏰', name: "Krampus's Castle", text: 'Place baddies, and stop the elves!', krampus: true },
  sack: { icon: '🎅', name: 'The real Santa', text: "Find him in Krampus's sack", krampus: true },
  war: { icon: '⚔️', name: "Santa's battle", text: 'Build a base, and beat the fake Santa', late: true, hundred: true, how: "Get Santa's castle first: find everything, 100%" },
};
export const STEPS = 3;

// What is open, and your records. It is kept apart from the saved game, so "New game" does not take it away.
export const progress = BLANK();      // words, told: your Spanish (words.js); caso: the mystery (frases.js). All of it is read and written in keep.js
let unsaved = false;                                                       // the device is full: then what we know is better than what is stored
export function loadProgress(saves) {
  const p = readProgress(); Object.assign(progress, unsaved ? join(progress, p) : p); progress.steps = Math.min(STEPS, progress.steps);
  if (saves.some(s => s?.won)) progress.steps = Math.max(1, progress.steps); if (saves.some(s => s?.darkWon)) progress.krampus = true;         // they won before any of this was here
}
export const keepProgress = game => { if (!game.sandbox) unsaved = !writeProgress(progress); };
// How many times you have seen a film, so that the next time is a bit different.
export const takeOf = (game, id, least = 0) => { const n = game.take ?? Math.max(least, progress.seen[id] || 0); progress.seen[id] = n + 1; keepProgress(game); return n; };
export const isOpen = id => { const o = GAMES[id]; return o.hundred ? !!progress.found.castle : o.late && !o.step ? !!progress.found[id] : o.krampus ? progress.krampus : progress.steps >= o.step; };      // late: it came after the castle did, so nobody needs it for the 100%. Without a step, you have to find it somewhere
// The Advent calendar (advent.js) is there in December, and the first one is in 2027. After the 24th you can still open what is left.
export const calendar = (d = new Date()) => { const y = d.getFullYear(), on = d.getMonth() === 11 && y >= 2027; return { on, year: Math.max(2027, y), day: on ? Math.min(24, d.getDate()) : 0 }; };
// The story is finished once more. Says what is new.
export function winStep(game, dark) {
  const had = Object.keys(GAMES).filter(isOpen); if (dark) progress.krampus = true; else progress.steps = Math.min(STEPS, progress.steps + 1); keepProgress(game);
  return Object.keys(GAMES).filter(id => isOpen(id) && !had.includes(id)).map(id => `${GAMES[id].icon} ${GAMES[id].name}`);
}
const how = o => (o.how ? o.how : o.krampus ? 'Beat Krampus, in the secret place' : progress.steps + 1 >= o.step ? 'Win the story one more time' : `Win the story ${o.step - progress.steps} more times`);
export function showGames(game) {
  $('games-list').replaceChildren(...Object.entries(GAMES).map(([id, o]) => { const b = document.createElement('button'), ok = isOpen(id), best = record(id), big = id === 'house' && game.hundred; b.dataset.game = id; b.className = 'game' + (ok ? '' : ' locked'); for (const [tag, t] of [['span', ok ? big ? '🏰' : o.icon : '🔒'], ['b', ok ? big ? "Santa's castle" : o.name : '???'], ['small', ok ? big ? 'You found everything! Come in!' : best || o.text : how(o)]]) b.appendChild(Object.assign(document.createElement(tag), { textContent: t })); b.onclick = () => { if (!isOpen(id)) { sfx('no'); return; } sfx('menu'); game.startExtra(id); }; return b; }));
}
export function record(id) { const n = progress.best[id], w = progress.found.pillow; return id === 'brothers' && w ? `🧝 Elves ${w[0]} · 👹 Bosses ${w[1]}` : id === 'eve' && n ? `${n} quiet ${n === 1 ? 'night' : 'nights'}` : id === 'tower' && n ? `Your best: floor ${n}` : id === 'rocket' && n ? `Your best: ${['', '🏠 over the roof', '☁️ the clouds', '✨ space', '🛰️ an orbit', '🌙 the Moon'][n] || n}` : id === 'war' && n ? (n < 3 ? `Next: battle ${n + 1} of 3` : '🏆 You won all three battles') : id === 'casino' && n ? `🪙 Your best: ${n} coins` : id === 'sleigh' && n ? `Your best: ${n} points` : id === 'castle' && n && n < 5 ? `Next: level ${n + 1} of 5` : progress.done[id] ? '🏆 You did it!' : ''; }

// ------------------------------------------------------ what they share ---
export const plainRoom = (W, H, o, seed) => drawRoom(W, H, o, seed).map(r => [...r]);
export const written = map => map.map(r => r.join(''));
export class Extra {
  constructor(game, id) { this.game = game; this.id = id; }
  level() { return MODES[this.game.modeName]; }                         // how hard: the same choice as on the title page
  // The elves you have, with everything they own. What happens here never changes the saved game.
  mine() { return this.game.stats.map(s => ({ ...structuredClone(s), health: s.maxHealth })); }
  fresh() { return this.game.stats.map(s => ({ ...newStats(), outfit: s.outfit, outfits: [...s.outfits], pet: s.pet, petAway: s.petAway })); }
  floor(def, stats, { at = -1, song = 'dungeon', intro = '' } = {}) {
    const { game: g } = this; g.stats = stats; g.stats.forEach(s => { s.health = Math.min(s.health, s.maxHealth); }); g.pending = [0, 0]; g.getUps = g.mode.getUps; g.floorTime = 0; g.build(at, { minions: {}, danger: 'none', mine: true, bossLine: '', intro, doors: [], ...def });
    g.state = 'playing'; g.screen(null); document.body.classList.add('in-game'); g.input.letGo(); g.hazards = new Hazards(g); g.puzzle = noPuzzle; g.music = song; music(song); g.whiteOut(); g.boss = null;
    if (intro) g.after(2.8, () => g.hud.toastAll(intro, 5));
  }
  settle() { const { game: g } = this; for (const r of Object.values(g.world.rooms)) if (!g.enemies.some(e => e.room === r)) g.clearRoom(r, true); }       // a room with nobody in it is already clear
  add(e) { this.game.enemies.push(e); this.game.scene.add(e.root); return e; }
  crowd(room, list, make, seed = 1, enter = '') { spots(this.game.world, room, list.length, { seed, enter }).forEach((s, k) => make(list[k], s.x, s.z, room)); }
  minion(type, x, z, room, cfg) { return this.add(new Enemy(this.game, type, x, z, room, cfg)); }
  finish(title, story, text = '', then) { const { game: g } = this; if (!progress.done[this.id]) { progress.done[this.id] = true; keepProgress(g); } g.skit(`${this.id}-end`, () => { g.winExtra(title, story, text); then?.(); }, { winner: this.winner, ...this.forFilm }); }
  best(n) { this.game.tally.score(n); const old = progress.best[this.id] || 0; if (n > old) { progress.best[this.id] = n; keepProgress(this.game); } return n > old; }
  // Everything below can be changed by a game.
  goal() { return ''; }
  tick() {}
  roomClear() {}
  bossDown() { return false; }                                            // true: there is another boss, so carry on
  bossGone() {}
  fallen() { return 'Have a mince pie, and try again.'; }
  next() {}
  leave() {}
}
