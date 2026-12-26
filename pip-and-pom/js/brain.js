// ---------------------------------------------------------------------------
// brain.js: code made of blocks, for an elf, a monster or a boss.
//   BLOCKS     every block there is, and what you can choose in it
//   cleanCode  checks a program that was saved (cleanMine: the blocks you made yourself)
//   nowCode    writes down, in blocks, what a monster or a boss does by itself
//   cleanNum   a number: 3, a variable, something it can see, a sum...   cleanTest   a question
//   PARTS      what is inside the big blocks. They really run these smaller blocks
//   Brain      runs a program, one block at a time
//
// A program is a list of stacks. The first is "forever", the others start with "when".
// A block looks like this: { b: 'if', c: 'close', in: [ ...more blocks ] }
// ---------------------------------------------------------------------------
import { ATTACKS, BOSS_ATTACKS, GADGETS } from './parts.js';
import { BOSS_MOVES } from './bosses.js';
import { angleTo, dist, inside, turnTo } from '../../game/js/actor.js';
import { hasJingle } from '../../game/js/stronger.js';

import { sfx } from './audio.js';
import { ITEMS, SPELLS } from './config.js';
import { canCast, cast } from './spells.js';

// A robot (see robots.js) can do everything that a monster can, and a bit more.
const HERO = ['hero'], BOT = ['robot'], DODGE = ['hero', 'robot'], OTHERS = ['monster', 'boss'], PAL = ['hero', 'pet'], NOPET = ['hero', 'monster', 'boss'];      // a pet is on your side, and has no health and no pockets
// c = the questions, t = who to go for, e = what starts a "when". who = who can use it (everybody, if it does not say).
export const ASK = {
  foe: { hero: 'a monster is here', other: 'an elf is here', robot: 'somebody to fight is here' }, low: { text: 'my health is under 30%', who: NOPET }, half: { text: 'my health is under 50%', who: NOPET }, close: { text: 'my target is close' }, far: { text: 'my target is far away' },
  three: { text: 'my target is within 3 steps' }, five: { text: 'my target is within 5 steps' }, reach: { text: 'my attack can reach my target' }, throws: { text: 'my next attack is a throw', who: ['monster'] }, angry: { text: 'I am angry', who: ['boss'] },
  foehalf: { text: "my target's health is under 50%" }, foelow: { text: "my target's health is under 30%" },
  still: { text: 'my target is frozen or asleep', who: PAL }, stopped: { text: 'time is stopped', who: PAL },
  hearts: { text: 'a heart is on the floor here', who: PAL }, loot: { text: 'an item is on the floor here', who: HERO }, chest: { text: 'a chest is here', who: HERO },
  red: { text: 'I am standing in red', who: DODGE }, shot: { text: 'something is flying at me', who: BOT }, windup: { text: 'my target is about to attack', who: BOT }, gadget: { text: 'a gadget of mine is ready', who: BOT }, item: { text: 'my special item is ready', who: HERO }, boss: { text: 'the boss is here', who: PAL }, friend: { text: 'my friend is down', who: PAL }, luck: { text: '🎲 1 time in 2' },
};
const AIM = { near: { text: 'nearest' }, away: { text: 'furthest away' }, weak: { text: 'least health' }, strong: { text: 'most health' }, hurt: { text: 'who hurt me last', who: NOPET }, rnd: { text: '🎲 anybody' }, boss: { text: 'the boss', who: PAL } };
const START = { hurt: { text: 'I get hurt', who: NOPET }, half: { text: 'my health drops under half', who: NOPET }, timer: { text: '4 seconds go by' }, slow: { text: '10 seconds go by' }, pat: { text: 'somebody strokes me', who: ['pet'] }, boss: { text: 'the boss appears', who: PAL }, foe: { text: 'an elf comes in', who: OTHERS }, start: { text: 'I start' }, win: { text: 'somebody is beaten', who: PAL } };
const plain = L => Object.fromEntries(L.map(([k, text]) => [k, { text }]));
const num = (def, quick, by = 1) => ({ num: true, def, quick, by }), STEPS = num(3, [1, 2, 3, 5, 10]), TURN = num(90, [45, 60, 90, 120, 180], 15), VALUE = num(1, [0, 1, 2, 5, 10, 100]);
// Things it can see that are numbers.
export const SEE = { health: { text: 'my health %', who: NOPET }, foe: { text: "my target's health %" }, far: { text: 'steps to my target' }, count: { text: 'enemies here' }, secs: { text: 'seconds so far' }, x: { text: 'my x' }, y: { text: 'my y' }, head: { text: 'my direction' }, level: { text: 'my level', who: HERO }, mana: { text: 'my mana', who: HERO }, itemwait: { text: 'seconds until my item is ready', who: HERO }, loot: { text: 'items on the floor here', who: HERO }, hearts: { text: 'hearts on the floor here', who: PAL }, mate: { text: "my friend's health %", who: HERO } };
export const SUMS = { '+': '+', '-': '−', '*': '×', '/': '÷' }, COMPARE = { '>': '>', '<': '<', '=': '=' };
export const MODES = plain([['green', '🟢 green'], ['red', '🔴 red'], ['blue', '🔵 blue'], ['yellow', '🟡 yellow']]), SAVED = plain([['star', '⭐'], ['heart', '❤️'], ['bell', '🔔']]);
const CALLS = plain([['attack', 'Attack!'], ['run', 'Run!'], ['come', 'Come here!'], ['now', 'Now!']]), PLACES = plain([['a', '🅰️'], ['b', '🅱️']]);
const THINGS = Object.fromEntries(Object.entries(ITEMS).map(([k, o]) => [k, { text: `${o.icon} ${o.name}` }]));
export const SPELL = Object.fromEntries(Object.entries(SPELLS).map(([k, o]) => [k, { text: `${o.icon} ${o.name}` }]));
export const HAS = { none: { text: 'nothing' }, ...THINGS };
export const BLOCKS = {
  forever: { icon: '🔁', text: ['forever'], kind: 'hat', holds: true },
  when: { icon: '🚩', text: ['when', 'e'], of: { e: START }, kind: 'hat', holds: true },
  if: { icon: '❓', text: ['if', 'c'], of: { c: ASK }, kind: 'control', holds: true },
  ifelse: { icon: '❓', text: ['if', 'c'], of: { c: ASK }, kind: 'control', holds: true, or: true },
  repeat: { icon: '🔂', text: ['repeat', 'n', 'times'], of: { n: num(3, [2, 3, 5, 10]) }, kind: 'control', holds: true },
  wait: { icon: '⏱️', text: ['wait', 's', 'seconds'], of: { s: num(1, [0.5, 1, 2, 3], 0.5) }, kind: 'control' },
  target: { icon: '🎯', text: ['target the', 't'], of: { t: AIM }, kind: 'move' },
  fight: { icon: '🥊', text: ['fight my target'], kind: 'big' },
  hitrun: { icon: '💨', text: ['hit and run'], kind: 'big' },
  keep: { icon: '↔️', text: ['keep my distance'], kind: 'big' },
  safe: { icon: '🛟', text: ['stay safe'], kind: 'big', who: HERO },
  magic: { icon: '🪄', text: ['use my item when it helps'], kind: 'big', who: HERO },
  wizard: { icon: '🧙', text: ['use magic when it helps'], kind: 'big', who: HERO },
  things: { icon: '🎒', text: ['look after my items'], kind: 'big', who: HERO },
  mate: { icon: '🤗', text: ['look after my friend'], kind: 'big', who: HERO },
  follow: { icon: '🧑‍🤝‍🧑', text: ['stay near my friend'], kind: 'big', who: PAL },
  style: { icon: '🐸', text: ['move by', 'h'], of: { h: plain([['walk', 'walking'], ['hop', 'hopping'], ['zigzag', 'zigzagging']]) }, kind: 'move', who: ['monster'] },
  walk: { icon: '👟', text: ['walk to my target'], kind: 'move' },
  run: { icon: '🏃', text: ['run away from my target'], kind: 'move' },
  round: { icon: '🌀', text: ['walk round my target'], kind: 'move' },
  look: { icon: '👀', text: ['look at my target'], kind: 'move' },
  blink: { icon: '✨', text: ['blink next to my target'], kind: 'move', who: ['monster'], real: true },
  dodge: { icon: '🤸', text: ['get out of the red'], kind: 'move', who: HERO },
  duck: { icon: '🤸', text: ['get out of the way'], kind: 'move', who: BOT },
  explore: { icon: '🧭', text: ['go where the arrow points'], kind: 'move', who: HERO },
  fetch: { icon: '💖', text: ['fetch hearts and stars'], kind: 'move', who: PAL },
  attack: { icon: '⚔️', text: ['attack'], kind: 'fight', who: PAL },
  hit: { icon: '⚔️', text: ['attack with', 'a'], of: { a: 'attacks' }, kind: 'fight', who: OTHERS },
  gadget: { icon: '🎛️', text: ['use my gadget', 'g'], of: { g: 'gadgets' }, kind: 'fight', who: BOT },
  item: { icon: '✨', text: ['use my special item'], kind: 'fight', who: HERO },
  cast: { icon: '🔮', text: ['magic', 's'], of: { s: SPELL }, kind: 'fight', who: HERO },
  pickup: { icon: '🫳', text: ['pick up', 'i'], of: { i: { any: { text: 'any item' }, ...THINGS } }, kind: 'fight', who: HERO },
  chest: { icon: '🧰', text: ['open the nearest chest'], kind: 'fight', who: HERO },
  putdown: { icon: '🫴', text: ['put my item down'], kind: 'fight', who: HERO },
  jingle: { icon: '🔔', text: ['Jingle Boom (level 8)'], kind: 'fight', who: HERO },
  snowman: { icon: '⛄', text: ['call my snowman'], kind: 'fight', who: HERO },
  help: { icon: '🤗', text: ['help my friend up'], kind: 'fight', who: HERO },
  say: { icon: '💬', text: ['say', 'w'], of: { w: plain([['ha', 'Ha ha!'], ['grr', 'Grrr!'], ['help', 'Help!'], ['yum', 'Yum yum!'], ['catch', "Can't catch me!"], ['meow', 'Meow!'], ['woof', 'Woof!'], ['merry', 'Merry Christmas!']]) }, kind: 'fight' },
  // These do not need a target, only a direction.
  move: { icon: '🕹️', text: ['move', 'd', 'n', 'steps'], of: { d: plain([['left', '⬅️ left'], ['right', '➡️ right'], ['up', '⬆️ up'], ['down', '⬇️ down']]), n: STEPS }, kind: 'move', plain: true },
  forward: { plain: true, icon: '⏩', text: ['go forward', 'n', 'steps'], of: { n: STEPS }, kind: 'move' },
  back: { plain: true, icon: '⏪', text: ['go back', 'n', 'steps'], of: { n: STEPS }, kind: 'move' },
  right: { plain: true, icon: '↪️', text: ['turn right', 'n', '°'], of: { n: TURN }, kind: 'move' },
  left: { plain: true, icon: '↩️', text: ['turn left', 'n', '°'], of: { n: TURN }, kind: 'move' },
  face: { plain: true, icon: '🧭', text: ['look', 'd'], of: { d: plain([['up', '⬆️ up'], ['right', '➡️ right'], ['down', '⬇️ down'], ['left', '⬅️ left'], ['target', '🎯 at my target']]) }, kind: 'move' },
  pen: { plain: true, icon: '🖍️', text: ['pen', 'p'], of: { p: plain([['red', '🔴 red'], ['gold', '🟡 gold'], ['green', '🟢 green'], ['blue', '🔵 blue'], ['up', '✋ up']]) }, kind: 'move' },
  place: { plain: true, icon: '📍', text: ['go to', 'p'], of: { p: { start: { text: '🏠 where I started' }, middle: { text: '⭕ the middle' }, ...PLACES } }, kind: 'move' },
  // Advanced from here on.
  mark: { icon: '📌', text: ['remember this place as', 'p'], of: { p: PLACES }, kind: 'move', adv: true },
  goto: { icon: '📍', text: ['go to', 'x', 'across and', 'y', 'up'], of: { x: num(0, [-3, 0, 3]), 'y': num(0, [-3, 0, 3]) }, kind: 'move', adv: true },
  whenif: { icon: '🚩', text: ['when this becomes true:', 'c'], of: { c: ASK }, kind: 'hat', holds: true, adv: true, box: 'loop' },
  while: { icon: '🔁', text: ['while', 'c'], of: { c: ASK }, kind: 'control', holds: true, adv: true, box: 'loop' },
  until: { icon: '🔁', text: ['repeat until', 'c'], of: { c: ASK }, kind: 'control', holds: true, adv: true, box: 'loop' },
  foreach: { icon: '👥', text: ['for each enemy here, make it my target'], kind: 'control', holds: true, adv: true, box: 'loop' },
  waitfor: { icon: '⏳', text: ['wait until', 'c'], of: { c: ASK }, kind: 'control', adv: true, box: 'loop' },
  stop: { icon: '🛑', text: ['stop this loop'], kind: 'control', adv: true, box: 'loop' },
  set: { icon: '🔢', text: ['set', 'v', 'to', 'n'], of: { v: 'vars', n: VALUE }, kind: 'number', adv: true },
  change: { icon: '🔢', text: ['change', 'v', 'by', 'n'], of: { v: 'vars', n: VALUE }, kind: 'number', adv: true },
  sayn: { icon: '💬', text: ['say the number', 'n'], of: { n: VALUE }, kind: 'number', adv: true },
  mode: { icon: '🎭', text: ['forever, in mode', 'm'], of: { m: MODES }, kind: 'hat', holds: true, adv: true, box: 'mode' },
  setmode: { icon: '🎭', text: ['switch to mode', 'm'], of: { m: MODES }, kind: 'mode', adv: true },
  shout: { icon: '📣', text: ['shout', 's'], of: { s: CALLS }, kind: 'mode', adv: true },
  hear: { icon: '👂', text: ['when I hear', 's'], of: { s: CALLS }, kind: 'hat', holds: true, adv: true, box: 'mode' },
  save: { icon: '🎯', text: ['remember my target as', 's'], of: { s: SAVED }, kind: 'extra', adv: true },
  load: { icon: '🎯', text: ['target', 's', 'again'], of: { s: SAVED }, kind: 'extra', adv: true },
  ahead: { icon: '⚔️', text: ['attack straight ahead'], kind: 'extra', adv: true, who: ['hero', 'monster', 'pet'] },
  power: { icon: '💪', text: ['make my attacks', 'p'], of: { p: plain([['quick', '⚡ quick and small'], ['normal', 'normal'], ['big', '💥 slow and big']]) }, kind: 'extra', adv: true, who: ['monster'] },
  pace: { icon: '🏃', text: ['move', 'v'], of: { v: plain([['slow', '🐌 slowly'], ['normal', 'normally'], ['fast', '🐇 fast']]) }, kind: 'extra', adv: true },
  sparkle: { icon: '🎆', text: ['sparkle', 'f'], of: { f: plain([['stars', '⭐ stars'], ['hearts', '💖 hearts'], ['smoke', '💨 smoke'], ['magic', '🔮 magic']]) }, kind: 'extra', adv: true },
  sound: { icon: '🔊', text: ['play the sound', 'f'], of: { f: plain([['bells', '🔔 bells'], ['roar', '🦁 roar'], ['magic', '🔮 magic'], ['boom', '💥 boom'], ['good', '🎉 hooray'], ['bad', '😬 uh-oh']]) }, kind: 'extra', adv: true },
  group: { icon: '📁', text: ['t'], of: { t: 'text' }, kind: 'group', holds: true, box: 'mine' },
  my: { icon: '🧱', text: ['k'], of: { k: 'mine' }, kind: 'mine' },
};
const MOST = 160, DEEP = 9;
// Your own blocks can be used by everybody, so everything may go inside. What somebody cannot do is left out when it runs.
const allowed = (o, kind) => !o.who || kind === 'my' || o.who.includes(kind) || (kind === 'robot' && o.who.includes('monster') && !o.real);
export const palette = (kind, adv = true) => Object.keys(BLOCKS).filter(b => (adv || !BLOCKS[b].adv) && !['forever', 'my'].includes(b) && allowed(BLOCKS[b], kind));
// What can be chosen in a block. "who" is { kind, design, mine }: a monster can only use the attacks that it has.
export function choices(block, key, { kind, design, mine = [], vars = [] }) {
  const of = BLOCKS[block.b].of[key]; if (of.num || of === 'text') return {}; if (of === 'vars') return Object.fromEntries(vars.map(v => [v.id, v.name])); if (of === 'mine') return Object.fromEntries(mine.map(m => [m.id, m.name]));
  if (of === 'gadgets') return { any: 'any that is ready', ...(kind === 'my' ? Object.fromEntries(Object.entries(GADGETS).map(([k, o]) => [k, `${o.icon} ${o.name}`])) : Object.fromEntries((design.gadgets || []).map(k => [k, `${GADGETS[k].icon} ${GADGETS[k].name}`]))) };
  if (of === 'attacks') return { any: 'any attack', ...(kind === 'my' ? {} : Object.fromEntries(design.attacks.map(a => { const o = (kind === 'boss' ? BOSS_ATTACKS : ATTACKS)[a]; return [a, `${o.icon} ${o.name}`]; }))), ...(kind === 'boss' && ['hat', 'dark'].includes(design.angry) ? { angry: '😡 my angry attack' } : {}) };
  return Object.fromEntries(Object.entries(of).filter(([, o]) => allowed(o, kind)).map(([k, o]) => [k, o.text || (kind === 'my' ? 'an enemy is here' : PAL.includes(kind) ? o.hero : o[kind] || o.other)]));
}
export const newBlock = (b, who) => { const o = BLOCKS[b], out = { b }; for (const k in o.of || {}) if (o.of[k].num) out[k] = o.of[k].def; else if (o.of[k] === 'text') out[k] = 'my idea'; else [out[k]] = Object.keys(choices({ b }, k, who)); if (o.holds) out.in = []; if (o.or) out.or = []; return out; };
// A number can be 3, or { n: 'var' | 'see' | 'math' | 'rnd' | 'arg' }. A question can be 'close', or { c: 'cmp' | 'and' | 'or' | 'not' | 'mode' | 'is' }.
export const isAsk = of => of === ASK;
export function cleanNum(v, who, or = 0, deep = 0) {
  if (typeof v === 'string' && v.trim() && Number.isFinite(Number(v))) v = Number(v); if (typeof v === 'number') return Number.isFinite(v) ? Math.max(-999, Math.min(999, Math.round(v * 10) / 10)) : or; if (!v || deep > 3) return or; const n = (q, or) => cleanNum(q, who, or, deep + 1);
  if (v.n === 'var' && who.vars?.some(q => q.id === v.k)) return { n: 'var', k: v.k }; if (v.n === 'see' && Object.hasOwn(SEE, v.k) && allowed(SEE[v.k], who.kind)) return { n: 'see', k: v.k }; if (v.n === 'arg' && who.arg) return { n: 'arg' };
  if (v.n === 'math' && Object.hasOwn(SUMS, v.o)) return { n: 'math', o: v.o, a: n(v.a, 1), b: n(v.b, 1) }; if (v.n === 'rnd') return { n: 'rnd', a: n(v.a, 1), b: n(v.b, 6) }; return or;
}
export function cleanTest(v, who, deep = 0) {
  if (typeof v === 'string') return Object.hasOwn(ASK, v) && allowed(ASK[v], who.kind) ? v : 'foe'; if (!v || deep > 3) return 'foe'; const t = q => cleanTest(q, who, deep + 1);
  if (v.c === 'cmp' && Object.hasOwn(COMPARE, v.o)) return { c: 'cmp', o: v.o, a: cleanNum(v.a, who, 1, 1), b: cleanNum(v.b, who, 1, 1) }; if (v.c === 'and' || v.c === 'or') return { c: v.c, a: t(v.a), b: t(v.b) }; if (v.c === 'not') return { c: 'not', a: t(v.a) };
  if (v.c === 'mode' && Object.hasOwn(MODES, v.m)) return { c: 'mode', m: v.m }; if (v.c === 'can' && Object.hasOwn(SPELL, v.s) && ['hero', 'my'].includes(who.kind)) return { c: 'can', s: v.s }; if (v.c === 'has' && Object.hasOwn(HAS, v.i) && ['hero', 'my'].includes(who.kind)) return { c: 'has', i: v.i }; if (v.c === 'is' && Object.hasOwn(SAVED, v.s)) return { c: 'is', s: v.s }; return 'foe';
}
// Leave out everything that does not exist, does not fit, or is too much.
export function cleanList(L, who, deep = 0) {
  let n = 0; const list = (L, deep) => (Array.isArray(L) && deep < DEEP ? L : []).flatMap(q => { const o = Object.hasOwn(BLOCKS, q?.b) && BLOCKS[q.b]; if (!o || !allowed(o, who.kind) || (o.kind === 'hat') !== (deep === 0) || (q.b === 'my' && !who.mine?.some(m => m.id === q.k)) || ++n > MOST) return []; if (Object.values(o.of || {}).includes('vars') && !who.vars?.length) return []; const out = newBlock(q.b, who); for (const k in o.of || {}) if (o.of[k].num) out[k] = cleanNum(q[k], who, o.of[k].def); else if (o.of[k] === 'text') out[k] = blockName(q[k], 'my idea'); else if (isAsk(o.of[k])) out[k] = cleanTest(q[k], who); else if (Object.hasOwn(choices(q, k, who), q[k])) out[k] = q[k]; if (q.b === 'my' && who.mine.find(m => m.id === q.k).input) out.n = cleanNum(q.n, who, 3); if (q.b === 'group' && q.shut) out.shut = true; if (o.holds) out.in = list(q.in, deep + 1); if (o.or) out.or = list(q.or, deep + 1); return [out]; });
  return list(L, deep);
}
export function cleanCode(code, kind, design, mine = [], vars = []) { if (!code || !Array.isArray(code.does)) return null; const does = cleanList(code.does, { kind, design, mine, vars }), first = does.find(q => q.b === 'forever') || { b: 'forever', in: [] }; return { on: !!code.on, does: [first, ...does.filter(q => q.b !== 'forever')] }; }
export const MOST_VARS = 20;
export function cleanVars(L) { const out = []; for (const v of Array.isArray(L) ? L.slice(0, MOST_VARS) : []) if (/^v\d+$/.test(v?.id) && !out.some(q => q.id === v.id)) out.push({ id: v.id, name: blockName(v.name, 'number'), ...(v.shared ? { shared: true } : {}) }); return out; }
// A block of your own may only use the ones above it, so it can never go round in circles.
export const MOST_MINE = 20, blockName = (v, or = 'my block') => String(v ?? '').trim().slice(0, 18) || or;
export function cleanMine(L, vars = []) { const out = []; for (const m of Array.isArray(L) ? L.slice(0, MOST_MINE) : []) if (/^k\d+$/.test(m?.id) && !out.some(q => q.id === m.id)) out.push({ id: m.id, name: blockName(m.name), ...(m.input ? { input: true } : {}), does: cleanList(m.does, { kind: 'my', mine: [...out], vars, arg: !!m.input }, 1) }); return out; }
// The same code without your own blocks: what is inside them is put in their place. For a file that goes to another game.
// Where the block says "the number", the real number goes.
export const fill = (o, v) => (Array.isArray(o) ? o.map(q => fill(q, v)) : o && typeof o === 'object' ? (o.n === 'arg' ? copy(v ?? 3) : Object.fromEntries(Object.entries(o).map(([k, q]) => [k, fill(q, v)]))) : o);
export const openMine = (L, mine) => L.flatMap(q => (q.b === 'my' ? openMine(fill(mine.find(m => m.id === q.k)?.does || [], q.n), mine) : [{ ...q, ...(q.in ? { in: openMine(q.in, mine) } : {}), ...(q.or ? { or: openMine(q.or, mine) } : {}) }]));
const copy = o => JSON.parse(JSON.stringify(o));
export const canAdd = (does, deep, more = []) => { let n = 0; const size = L => Math.max(0, ...L.map(q => 1 + Math.max(size(q.in || []), size(q.or || [])))), count = L => L.forEach(q => { n++; count(q.in || []); count(q.or || []); }); count(does); count(more); return n <= MOST && deep + size(more) <= DEEP; };

// What is inside the big blocks.
const B = (b, more = {}) => ({ b, ...more }), If = (c, L, or) => (or ? B('ifelse', { c, in: L, or }) : B('if', { c, in: L })), times = (n, ...L) => B('repeat', { n, in: L }), near = B('target', { t: 'near' }), walk = B('walk'), run = B('run'), hit = (a = 'any') => B('hit', { a }), WALK = times(5, walk);
const box = (t, L) => B('group', { t, in: L, shut: true });
const gadget = (g = 'any') => B('gadget', { g }), DUCK = If({ c: 'or', a: 'red', b: 'shot' }, [B('duck')]);
const KEEP = [If('three', [run], [If('five', [B('look')], [walk])])];
const spell = (s, when) => If({ c: 'can', s }, [If(when, [B('cast', { s })])]);
export const PARTS = {
  hero: {
    safe: [If('red', [B('dodge')]), If('low', [If('hearts', [B('fetch')], [If('close', [times(3, run)])])])],
    magic: [If('item', [If({ c: 'has', i: 'heart' }, [If('half', [B('item')])], [If('five', [B('item')])])])],
    wizard: [spell('time', 'boss'), spell('sleep', { c: 'cmp', o: '>', a: { n: 'see', k: 'count' }, b: 3 }), spell('ice', 'three'), spell('fire', 'five'), spell('missile', 'five')],
    things: [If({ c: 'has', i: 'none' }, [B('pickup', { i: 'any' })]), B('fetch'), B('chest')],
    mate: [If('friend', [B('help')])],
    fight: [walk, If('reach', [B('attack')])], hitrun: [If('reach', [B('attack'), times(3, run)], [walk])], keep: KEEP },
  monster: { fight: [If('throws', [B('keep'), If('reach', [hit()])], [If('reach', [hit()], [walk])])], hitrun: [If('reach', [hit(), times(5, run)], [walk])], keep: KEEP },
  pet: { fight: [If('reach', [B('attack')], [walk])], hitrun: [If('reach', [B('attack'), times(3, run)], [walk])], keep: KEEP },
  boss: { fight: [WALK, hit()], hitrun: [WALK, hit(), times(5, run)], keep: KEEP },
};
PARTS.robot = PARTS.monster;
// What does it do by itself? The same thing, written in blocks.
export function nowCode(kind, d) {
  if (kind === 'pet') return copy([B('forever', { in: [If('foe', [near, B('fight')], [B('follow')])] })]);
  if (kind === 'boss') return copy([B('forever', { in: [...(['hat', 'dark'].includes(d.angry) ? [If('angry', [near, WALK, hit('angry')])] : []), ...d.attacks.flatMap(a => [near, WALK, hit(a)])] })]);
  const after = d.move === 'circle' ? [times(2, B('round'))] : d.move === 'shy' ? [times(5, run)] : [], does = [If('reach', [hit(), ...after], [walk])];
  return copy([B('forever', { in: [...(['hop', 'zigzag'].includes(d.move) ? [B('style', { h: d.move })] : []), near, ...does] }), ...(d.move === 'blink' ? [B('when', { e: 'slow', in: [B('blink')] })] : [])]);
}
// Ready-made programs, to play with and to change.
export const READY = {
  hero: {
    '🦁 Brave': [B('forever', { in: [If('foe', [near, B('fight')], [B('explore')])] })],
    '🦊 Clever': [B('forever', { in: [If('foe', [If('red', [B('dodge')]), near, B('fight'), If('item', [B('item')])], [B('fetch'), B('explore')])] }), B('when', { e: 'half', in: [B('say', { w: 'help' }), times(5, run)] })],
'🤝 Helper': [B('forever', { in: [B('safe'), B('mate'), If('foe', [near, B('fight'), B('magic'), B('wizard')], [B('things'), B('follow')])] })],
    // The same elf again, with everything opened up and sorted into folders.
    '📖 Helper, all of it': [B('forever', { in: [box('Stay safe', PARTS.hero.safe), box('Help my friend', PARTS.hero.mate), box('Fight', [If('foe', [near, ...PARTS.hero.fight, box('Use my item', PARTS.hero.magic), box('Do magic', PARTS.hero.wizard)])]), box('When it is quiet', [If({ c: 'not', a: 'foe' }, [...PARTS.hero.things, B('follow')])])] })],
  },
  monster: { '💂 Guard': [B('forever', { in: [B('forward', { n: 3 }), B('right', { n: 90 }), If('five', [B('say', { w: 'grr' }), B('setmode', { m: 'red' })])] }), B('mode', { m: 'red', in: [near, B('fight'), If('far', [B('setmode', { m: 'green' })])] })],
    '🐭 Scaredy': [B('forever', { in: [near, If('close', [run], [hit(), walk])] }), B('when', { e: 'hurt', in: [B('say', { w: 'help' }), times(3, run)] })] },
  robot: { '🥊 Brawler': [B('forever', { in: [DUCK, If('half', [gadget()]), B('fight')] })],
    '🏹 Sniper': [B('forever', { in: [DUCK, If('three', [gadget(), times(3, run)]), B('keep'), If('reach', [hit()])] })],
    '⚡ Hit and run': [B('forever', { in: [DUCK, B('hitrun')] }), B('when', { e: 'hurt', in: [gadget(), times(3, run)] })],
    '🦊 Clever': [B('forever', { in: [box('Stay safe', [DUCK, If('windup', [gadget('shield')]), If('half', [gadget('repair')])]), box('Attack', [If('far', [gadget('magnet'), gadget('boost')]), If('foelow', [B('fight')], [B('hitrun')])])] }), B('when', { e: 'half', in: [B('say', { w: 'grr' }), gadget()] })],
    '🐣 First steps': [B('forever', { in: [B('fight')] })] },
  pet: { '💖 Treasure hunter': [B('forever', { in: [If('foe', [near, B('fight')], [B('fetch'), B('follow')])] }), B('when', { e: 'pat', in: [B('say', { w: 'yum' }), B('sparkle', { f: 'hearts' })] })],
    '🛡️ Bodyguard': [B('forever', { in: [B('follow'), near, If('three', [times(3, B('fight'))])] })],
    '💃 Dancer': [B('forever', { in: [B('follow'), times(4, B('forward', { n: 1 }), B('right', { n: 90 })), B('sparkle', { f: 'stars' })] })] },
  boss: { '🥁 1, 2, 3, BOOM': [B('forever', { in: [near, B('change', { v: 'v1', n: 1 }), B('sayn', { n: { n: 'var', k: 'v1' } }), If({ c: 'cmp', o: '>', a: { n: 'var', k: 'v1' }, b: 2 }, [B('set', { v: 'v1', n: 0 }), B('say', { w: 'grr' }), times(3, hit())], [B('fight')])] })],
    '👊 Fighter': [B('forever', { in: [near, B('fight')] })], '🎭 Show-off': [B('forever', { in: [B('target', { t: 'strong' }), B('fight'), B('say', { w: 'ha' })] }), B('when', { e: 'half', in: [B('say', { w: 'grr' }), times(3, hit())] })] },
};

// Which way to walk to get there, round the walls and the furniture? Straight there if nothing is in the way.
// How far can you walk this way? (Things on the floor count too: only arrows and snowballs fly over them.)
const free = (world, x, z, a, r, max) => { let d = 0; while (d < max && !world.blocked(x + Math.sin(a) * (d + 0.15), z + Math.cos(a) * (d + 0.15), r)) d += 0.15; return Math.min(d, max); };
export function wayTo(world, me, to) {
  const straight = angleTo(me, to), far = dist(me, to); if (far < 0.05 || free(world, me.x, me.z, straight, 0.34, far) >= far - 0.6) if (!world.bumpers.some(b => { const k = (b.x - me.x) * Math.sin(straight) + (b.z - me.z) * Math.cos(straight), off = Math.abs((b.x - me.x) * Math.cos(straight) - (b.z - me.z) * Math.sin(straight)); return k > 0 && k < far - 1.4 && off < b.r + 0.36; })) return straight;
  const c0 = Math.round(me.x), r0 = Math.round(me.z), W = world.grid[0].length, key = (c, r) => r * W + c, seen = new Set([key(Math.round(to.x), Math.round(to.z))]), todo = [[Math.round(to.x), Math.round(to.z)]];
  const shut = (c, r) => world.grid[r]?.[c] !== 0 || world.bumpers.some(b => Math.hypot(b.x - c, b.z - r) < b.r + 0.3);
  for (let i = 0; i < todo.length && i < 3000; i++) { const [c, r] = todo[i]; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = c + a, z = r + b; if (x === c0 && z === r0) return angleTo(me, { x: c, z: r }); if (seen.has(key(x, z)) || shut(x, z)) continue; seen.add(key(x, z)); todo.push([x, z]); } }
  return straight;
}

const TICK = 0.03, WAYS = { up: Math.PI, right: Math.PI / 2, down: 0, left: -Math.PI / 2 };
export class Brain {
  constructor(host, kind, design) { this.host = host; this.kind = kind; this.design = design; this.code = design.code; this.game = host.game; this.target = null; this.now = null; this.lit = 0; this.pause = 0; this.want = null; this.was = {}; this.busy = false; this.deep = 0; this.style = design.move; const D = host.game.mine?.designs || host.game.workshop?.designs; this.mine = D?.blocks || []; this.names = D?.vars || []; this.own = {}; this.mode = 'green'; this.heard = new Set(); this.saved = {}; this.places = {}; this.head = null; this.pen = null; this.pace = 1; this.power = 'normal'; this.arg = 0; this.wins = 0; this.home = null; this.before = Infinity; }
  // For elves and monsters. A boss has its own clock, and calls main() itself.
  step(dt) {
    this.want = null; this.every?.(dt); this.draw(); this.pause -= dt; let guard = 0; this.script ??= this.main();
    while (this.pause <= 0 && guard++ < 40) { const n = this.script.next(); if (n.done) { this.script = this.main(); this.pause = TICK; } else this.pause = n.value; }
  }
  set doing(fn) { if (this.kind === 'boss') this.host.every = fn; else this.every = fn; }
  // Forever, one block after another. Something for a "when"? Do that first, and then carry on.
  *main() {
    this.busy = false; this.deep = 0; this.jump = false; this.home ??= { x: this.host.x, z: this.host.z }; const { does } = this.code, when = does.filter(q => !['forever', 'mode'].includes(q.b)), body = () => does.find(q => q.b === 'mode' && q.m === this.mode) || does[0]; let main = body(), it = this.list(main.in), left = 0;
    for (;;) {
      const { health } = this; if (health < this.before) this.hitBy = this.foes.reduce((a, b) => (a && dist(a, this.host) <= dist(b, this.host) ? a : b), null); this.before = health;
      const w = !this.busy && when.find(q => this.started(q)); if (w) { const { deep, arg } = this; this.deep = 0; this.light(w); yield* this.list(w.in); this.doing = null; this.deep = deep; this.arg = arg; left = 0; }
      if (this.jump) { this.jump = false; this.deep = 0; this.doing = null; main = body(); it = this.list(main.in); left = 0; }      // another mode
      if (left > 0) { const t = Math.min(0.1, left); left -= t; yield t; continue; }                                // a long wait: keep looking for a "when"
      const n = it.next(); if (n.done) { this.light(main); yield TICK; return; } left = n.value;
    }
  }
  started(q) {
    const { was } = this; if (q.b === 'hear') return this.heard.delete(q.s); if (q.b === 'whenif') { const at = this.code.does.indexOf(q), old = was[at]; was[at] = this.test(q.c); return was[at] && !old; }
    if (q.e === 'timer' || q.e === 'slow') { const at = this.code.does.indexOf(q), t = this.game.clock; was[at] ??= t; if (t - was[at] < (q.e === 'slow' ? 10 : 4)) return false; was[at] = t; return true; }
    const now = { hurt: this.health, half: this.share < 0.5, boss: !!this.boss, foe: this.foes.length > 0, start: true, win: this.wins, pat: this.host.pats }[q.e], id = this.code.does.indexOf(q), old = was[id]; was[id] = now;
    return q.e === 'hurt' ? now < old : ['win', 'pat'].includes(q.e) ? now > (old ?? 0) : now && !old && (old !== undefined || q.e !== 'half');
  }
  // "stop" goes up through the ifs, until it finds a loop.
  *list(L) { for (const q of L) { this.light(q); if ((yield* this.block(q)) === 'stop') return 'stop'; } }
  *loop(q) { this.light(q); const r = yield* this.list(q.in); yield 0.01; return r === 'stop'; }
  // Something big is made of smaller blocks. While they run, the big one stays lit.
  *inside(L) { this.deep++; yield* this.list(L); this.deep--; }
  light(q) { if (this.deep) return; this.now = q; this.lit = this.game.clock; }

  // ------------------------------------------------------- what it can see ---
  get health() { return this.kind === 'hero' ? this.host.s.health : this.host.hp; }
  get share() { return this.health / (this.kind === 'hero' ? this.host.maxHealth : this.host.maxHp); }
  get foes() { const { host, game } = this; if (this.kind === 'pet' || this.kind === 'robot') return host.foes; return this.kind === 'hero' ? game.enemies.filter(e => e.room === host.room && e.state !== 'dying' && e.state !== 'sleep') : game.players.filter(p => !p.down && game.world.roomAt(p.x, p.z) === host.room); }
  get boss() { const b = this.foes.find(e => e.isBoss); return b || null; }
  aim(t = 'near') {
    if (t === 'hurt') return this.target = this.foes.includes(this.hitBy) ? this.hitBy : this.aim(); if (t === 'rnd') { const { foes } = this; return this.target = foes[Math.floor(Math.random() * foes.length)] || null; }
    const L = this.foes, life = e => e.hp ?? e.s.health, by = { near: e => dist(e, this.host), away: e => -dist(e, this.host), weak: life, strong: e => -life(e), boss: e => (e.isBoss ? 0 : 99) + dist(e, this.host) }[t]; return this.target = L.length ? L.reduce((a, b) => (by(b) < by(a) ? b : a)) : null;
  }
  get aimed() { return this.target && this.foes.includes(this.target) ? this.target : this.aim(); }
  // How far away can it stand and still hit?
  get far() { const { host, kind } = this, c = host.cfg; if (kind === 'hero') return host.radius + 1.2; if (kind === 'pet') return host.near; if (kind === 'boss') return host.radius + 2.2; return c.brain === 'pounce' ? c.leap * 0.85 : c.brain === 'swing' ? 0.95 + host.radius : c.brain === 'spin' ? c.blast * 0.75 : 7.5; }
  get throws() { return !['swing', 'spin', 'pounce'].includes(this.host.cfg.brain); }
  gap(t) { return dist(t, this.host) - t.radius - this.host.radius; }
  inRed(x = this.host.x, z = this.host.z) { return this.game.dangers.some(d => !(this.kind === 'robot' && d.by === this.host) && [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(([a, b]) => inside(d.s, x + a, z + b))); }
  // Is something flying at me? Then this is the way to step out of its path.
  get aside() {
    const { host } = this; for (const s of this.game.items.shots) { if (host.rival ? s.friendly || s.owner === host : !s.friendly) continue; const v = Math.hypot(s.vx, s.vz), a = s.vx / v, b = s.vz / v, x = host.x - s.x, z = host.z - s.z, along = x * a + z * b, off = x * b - z * a; if (along > 0 && along < v * 0.7 && Math.abs(off) < host.radius + s.r + 0.2) { const k = off < 0 ? -1 : 1, one = Math.atan2(b * k, -a * k); return this.open(one, 0.3, 0.6) > 0.4 ? one : one + Math.PI; } } return null;
  }
  wayOut() { return this.inRed() ? this.safeWay() : this.aside; }
  get vars() { return this.game.shared ??= {}; }
  box(k) { return this.names.find(v => v.id === k)?.shared ? this.vars : this.own; }
  num(v) {
    if (typeof v !== 'object' || !v) return Number(v) || 0; const { host, game } = this, t = v.n === 'see' && ['foe', 'far'].includes(v.k) ? this.aimed : null, life = q => Math.round(100 * (q.hp ?? q.s.health) / (q.maxHp ?? q.maxHealth)); let r = 0;
    if (v.n === 'var') r = this.box(v.k)[v.k] || 0; if (v.n === 'arg') r = this.arg; if (v.n === 'rnd') { const a = this.num(v.a), b = this.num(v.b); r = Math.floor(Math.min(a, b) + Math.random() * (Math.abs(a - b) + 1)); }
    if (v.n === 'math') { const a = this.num(v.a), b = this.num(v.b); r = { '+': a + b, '-': a - b, '*': a * b, '/': b ? a / b : 0 }[v.o]; }
    if (v.n === 'see') r = { health: () => life(host), foe: () => (t ? life(t) : 0), far: () => (t ? dist(t, host) : 99), count: () => this.foes.length, secs: () => game.clock - (game.began || 0), x: () => host.x - host.room.x, y: () => host.room.z - host.z, head: () => (((Math.PI - host.angle) * 180 / Math.PI) % 360 + 360) % 360, level: () => host.s?.level || 0, mana: () => Math.floor(host.mana || 0), itemwait: () => Math.max(0, host.itemWait || 0), loot: () => this.lying('item').length, hearts: () => this.lying('heart').length, mate: () => (host.mate ? life(host.mate) : 0) }[v.k]();
    return Number.isFinite(r) ? Math.max(-9999, Math.min(9999, Math.round(r * 100) / 100)) : 0;
  }
  test(c) {
    if (typeof c === 'string') return this.ask(c); if (c.c === 'cmp') { const a = this.num(c.a), b = this.num(c.b); return c.o === '>' ? a > b : c.o === '<' ? a < b : Math.abs(a - b) < 0.05; }
    return c.c === 'and' ? this.test(c.a) && this.test(c.b) : c.c === 'or' ? this.test(c.a) || this.test(c.b) : c.c === 'not' ? !this.test(c.a) : c.c === 'mode' ? this.mode === c.m : c.c === 'can' ? this.kind === 'hero' && canCast(this.host, c.s) : c.c === 'has' ? this.kind === 'hero' && (this.host.s.item || 'none') === c.i : !!this.aimed && this.aimed === this.saved[c.s];
  }
  get chests() { return this.game.things.filter(t => t.chest && !t.gone && t.room === this.host.room); }
  // What is on the floor in this room, for me?
  lying(...kinds) { const { game, host } = this; return game.pickups.filter(p => kinds.includes(p.kind) && game.world.roomAt(p.x, p.z) === host.room && (p.owner === undefined || p.owner === host.i)); }
  nearest(L) { return L.reduce((a, b) => (a && dist(a, this.host) <= dist(b, this.host) ? a : b), null); }
  ask(c) {
    if (!allowed(ASK[c], this.kind)) return false; const { host } = this, t = ['close', 'far', 'three', 'five', 'reach', 'foehalf', 'foelow', 'still'].includes(c) ? this.aimed : null;
    return { foe: () => this.foes.length > 0, low: () => this.share < 0.3, half: () => this.share < 0.5, close: () => !!t && this.gap(t) < (this.kind === 'boss' ? 2.2 : 0.95), far: () => !!t && this.gap(t) > 3.2, three: () => !!t && dist(t, host) < 2.6, five: () => !!t && dist(t, host) < 5.2, reach: () => !!t && (this.kind === 'pet' ? this.gap(t) < host.near : this.kind === 'hero' ? this.gap(t) < 0.95 : dist(t, host) <= this.far), foehalf: () => !!t && this.num({ n: 'see', k: 'foe' }) < 50, foelow: () => !!t && this.num({ n: 'see', k: 'foe' }) < 30, still: () => !!t && (t.cold > 0 || t.nap > 0 || this.game.stopped > 0), stopped: () => this.game.stopped > 0, hearts: () => this.lying('heart').length > 0, loot: () => this.lying('item').length > 0, chest: () => this.chests.length > 0, throws: () => this.throws, angry: () => host.phase === 2, red: () => this.inRed(), shot: () => this.aside !== null, windup: () => { const q = this.aimed; return !!q && (q.state === 'windup' || (q.swingWait > 0 && this.gap(q) < 1.5)); }, gadget: () => host.robot.gadgets.some(k => host.ready(k)), item: () => !!host.s.item && host.itemWait <= 0, boss: () => !!this.boss, friend: () => !!host.mate?.down, luck: () => Math.random() < 0.5 }[c]();
  }

  // ------------------------------------------------------- what it can do ---
  go(angle, dt, turtle = false) {
    const { host, kind, pace } = this; if (!turtle) this.head = null; if (kind === 'hero') { this.want = [Math.sin(angle) * pace, Math.cos(angle) * pace]; return; } if (kind === 'monster' || kind === 'robot') { host.go(angle, host.base.speed * (this.now?.b === 'run' ? 1.1 : 1) * pace, dt); return; } if (kind === 'pet') { host.go(angle, dt, pace); return; }
    host.moving = true; host.angle = turnTo(host.angle, angle, dt * 6); const v = host.cfg.speed * host.speed * pace * dt; this.game.world.move(host, Math.sin(angle) * v, Math.cos(angle) * v); host.stayHome();
  }
  *steps(way, seconds = 0.24) { this.doing = dt => { const a = way(); if (a !== null && a !== undefined) this.go(a, dt); }; yield seconds; this.doing = null; }
  to(q) { let a = null, when = -1; return () => { const { clock, world } = this.game; if (clock - when > 0.12) { when = clock; a = wayTo(world, this.host, q); } return a; }; }
  *block(q) {
    const { host, game, kind } = this;
    if (!allowed(BLOCKS[q.b], kind)) { yield TICK; return; }
    if (q.b === 'my') { yield 0.01; const { arg } = this; this.arg = this.num(q.n); yield* this.inside(this.mine.find(m => m.id === q.k)?.does || []); this.arg = arg; return; }
    if (PARTS[kind][q.b]) { yield* this.inside(PARTS[kind][q.b]); return; }
    if (q.b === 'group') return yield* this.list(q.in);
    if (q.b === 'style') { this.style = q.h; return; }
    if (q.b === 'blink') { const t = this.aimed; if (t) host.blink(t); yield 0.1; return; }
    if (q.b === 'look') { const t = this.aimed; this.doing = dt => { if (t) host.angle = turnTo(host.angle, angleTo(host, t), dt * 7); }; yield 0.2; this.doing = null; return; }
    if (q.b === 'if' || q.b === 'ifelse') return yield* this.list(this.test(q.c) ? q.in : q.or || []);
    if (q.b === 'repeat') { const n = Math.min(999, this.num(q.n)); for (let i = 0; i < Math.round(n); i++) if (yield* this.loop(q)) return; return; }
    if (q.b === 'wait') { yield Math.max(TICK, Math.min(60, this.num(q.s))); return; }
    if (BLOCKS[q.b].adv || BLOCKS[q.b].plain) return yield* this.more(q);
    if (q.b === 'target') { this.aim(q.t); return; }
    if (q.b === 'say') { game.fx.text(host.x, host.tall || 2.1, host.z, choices(q, 'w', { kind })[q.w], 'xp'); yield 0.15; return; }
    if (['walk', 'run', 'round'].includes(q.b)) {
      const t = this.aimed; if (!t) { yield TICK; return; } if (q.b === 'walk') { const near = kind === 'boss' ? 1.2 : kind === 'monster' || kind === 'robot' ? Math.min(0.55, this.far - t.radius - host.radius - 0.05) : kind === 'pet' ? 0.3 : 0.55, way = this.to(t); if (kind === 'boss' || this.gap(t) > near) yield* this.steps(() => (this.gap(t) > near ? way() : null)); else yield TICK; return; }
      yield* this.steps(q.b === 'run' ? () => this.away(t) : () => angleTo(host, t) + (dist(host, t) < 2.4 ? 2 : 1.4)); return;
    }
    if (q.b === 'hit') { yield* kind === 'boss' ? this.bossHit(q.a) : this.monsterHit(q.a); return; }
    if (q.b === 'gadget') { host.gadget(q.g); yield 0.05; return; }
    if (q.b === 'duck') { if (this.wayOut() !== null) yield* this.steps(() => this.wayOut(), 0.12); else yield TICK; return; }
    // Only for elves from here on.
    if (q.b === 'attack') { if (kind === 'pet' && !this.aimed) { yield TICK; return; } this.face(); for (let i = 0; i < 40 && host.swingWait > 0; i++) yield TICK; this.face(); host.attack(); yield 0.12; }
    if (q.b === 'item') { this.face(); if (host.s.item && host.itemWait <= 0 && !(host.s.item === 'heart' && host.s.health >= host.maxHealth)) game.items.use(host); yield 0.1; }
    // Already holding something? Then it swaps, and the old one stays on the floor.
    if (q.b === 'cast') { this.face(); if (canCast(host, q.s)) cast(host, q.s); yield 0.1; }
    if (q.b === 'pickup') {
      const s = host.s, it = this.nearest(this.lying('item').filter(p => (q.i === 'any' || p.id === q.i) && p.id !== s.item)); if (!it) { yield TICK; return; }
      const way = this.to(it); for (let i = 0; i < 24 && game.pickups.includes(it) && dist(it, host) > 0.8; i++) yield* this.steps(way); if (game.pickups.includes(it) && dist(it, host) <= 0.85 && it.t > 0.5) game.collect(host, it); yield 0.1;
    }
    if (q.b === 'chest') { const it = this.nearest(this.chests); if (!it) { yield TICK; return; } const way = this.to(it); for (let i = 0; i < 24 && !it.gone && dist(it, host) > 1.5; i++) yield* this.steps(way); if (!it.gone && dist(it, host) <= 1.8) { it.use(host); yield 0.6; } }
    if (q.b === 'putdown') { const { s } = host; if (s.item) { const a = host.angle + Math.PI, at = game.world.freeSpot(host.x + Math.sin(a) * 1.4, host.z + Math.cos(a) * 1.4, 0.4); game.drop('item', at.x, at.z, { id: s.item }); s.item = null; sfx('menu'); } yield 0.1; }
    if (q.b === 'jingle') { if (hasJingle(host.s) && host.jingleWait <= 0) host.jingle(); yield 0.1; }
    if (q.b === 'snowman') { if (host.s.friend && host.friendWait <= 0) host.callFriend(); yield 0.1; }
    if (q.b === 'dodge') { if (this.inRed()) yield* this.steps(() => this.safeWay(), 0.12); else yield TICK; }
    if (q.b === 'fetch') {                                                              // keep going until it has it. Is it taking too long? Then forget about that one
      const me = kind === 'pet' ? host.mate : host, skip = this.skip ??= new Set(), L = game.pickups.filter(p => !skip.has(p) && p.t > 0.5 && (kind === 'pet' ? ['heart', 'star'].includes(p.kind) : p.kind !== 'item') && game.world.roomAt(p.x, p.z) === host.room && (p.owner === undefined || p.owner === host.i) && !(p.kind === 'heart' && me.s.health >= me.maxHealth)); if (!L.length) { yield TICK; return; }
      const it = L.reduce((a, b) => (dist(b, host) < dist(a, host) ? b : a)), way = this.to(it); for (let i = 0; i < 24 && game.pickups.includes(it) && !this.foes.length; i++) { yield* this.steps(way); if (kind === 'pet' && game.pickups.includes(it) && dist(it, host) < 0.7 && !me.down) game.collect(me, it); } if (game.pickups.includes(it) && !this.foes.length) skip.add(it);
    }
    if (q.b === 'follow') { const m = host.mate; if (m && dist(m, host) > 1.7) yield* this.steps(this.to(m)); else yield 0.1; }
    if (q.b === 'help') { if (host.mate?.down) yield* this.help(host.mate); else yield TICK; }
    if (q.b === 'explore') { const g = game.findGoal(host); if (!g) { yield 0.1; return; } if (g.help) { yield* this.help(host.mate); return; } if (g.use && host.near && dist(host.near, g) < 1.6) { host.near.use(host); yield 0.5; return; } yield* this.steps(this.to(g)); }
  }
  // Moving in a direction, and the advanced blocks.
  *more(q) {
    const { host, game } = this, n = q.n === undefined ? 0 : this.num(q.n), rad = Math.PI / 180;
    switch (q.b) {
      case 'move': yield* this.turnTo(WAYS[q.d]); yield* this.steer(n); break;
      case 'forward': yield* this.steer(n); break; case 'back': yield* this.steer(-n); break;
      case 'right': yield* this.turnTo((this.head ?? host.angle) - n * rad); break; case 'left': yield* this.turnTo((this.head ?? host.angle) + n * rad); break;
      case 'face': { const t = q.d === 'target' ? this.aimed : null; yield* this.turnTo(t ? angleTo(host, t) : WAYS[q.d] ?? host.angle); break; }
      case 'pen': this.pen = q.p === 'up' ? null : { red: 0xe2273b, gold: 0xffc93c, green: 0x1fa35a, blue: 0x2f6bff }[q.p]; this.dot = null; break;
      case 'mark': this.places[q.p] = { x: host.x, z: host.z }; break;
      case 'place': yield* this.reach(q.p === 'start' ? this.home : q.p === 'middle' ? host.room : this.places[q.p]); break;
      case 'goto': { const r = host.room, k = 0.7; yield* this.reach({ x: Math.max(r.x0 + k, Math.min(r.x1 - k, r.x + this.num(q.x))), z: Math.max(r.z0 + k, Math.min(r.z1 - k, r.z - this.num(q.y))) }); break; }
      case 'while': for (let i = 0; i < 999 && this.test(q.c); i++) if (yield* this.loop(q)) break; break;
      case 'until': for (let i = 0; i < 999 && !this.test(q.c); i++) if (yield* this.loop(q)) break; break;
      case 'foreach': for (const t of this.foes) { if (!this.foes.includes(t)) continue; this.target = t; if (yield* this.loop(q)) break; } break;
      case 'waitfor': for (let i = 0; i < 2000 && !this.test(q.c); i++) yield TICK; break;
      case 'stop': return 'stop';
      case 'set': this.box(q.v)[q.v] = n; break;
      case 'change': { const b = this.box(q.v); b[q.v] = Math.max(-9999, Math.min(9999, (b[q.v] || 0) + n)); break; }
      case 'sayn': game.fx.text(host.x, host.tall || 2.1, host.z, Math.round(n * 10) / 10, 'xp'); yield 0.15; break;
      case 'setmode': if (this.mode !== q.m) { this.mode = q.m; this.jump = true; yield 0.01; } break;
      case 'shout': game.fx.text(host.x, host.tall || 2.1, host.z, '📣 ' + CALLS[q.s].text, 'xp'); for (const e of [...game.players, ...game.pets, ...game.enemies]) if (e !== host && e.brain && e.room === host.room) e.brain.heard.add(q.s); yield 0.15; break;
      case 'save': this.saved[q.s] = this.aimed; break;
      case 'load': if (this.foes.includes(this.saved[q.s])) this.target = this.saved[q.s]; break;
      case 'power': this.power = q.p; break; case 'pace': this.pace = { slow: 0.5, normal: 1, fast: 1.3 }[q.v]; break;
      case 'ahead': if (PAL.includes(this.kind)) { for (let i = 0; i < 40 && host.swingWait > 0; i++) yield TICK; host.attack(); yield 0.12; } else { for (let i = 0; i < 60 && host.wait > 0; i++) yield TICK; if (this.power !== 'normal') this.strong(); const a = this.head ?? host.angle; host.straight = { x: host.x + Math.sin(a) * 4, z: host.z + Math.cos(a) * 4 }; host.windup(host.straight); yield 0.05; } break;
      case 'sparkle': game.fx.burst(host.x, 1, host.z, { n: 18, up: 5, colors: { stars: [0xffc93c, 0xffffff], hearts: [0xff5fa8, 0xff9fb6], smoke: [0x8a8a99, 0xd5d5e0], magic: [0x8a4fd1, 0x5cffd8] }[q.f] }); break;
      case 'sound': sfx(q.f); break;
    }
  }
  // So many steps in the direction it is facing. It stops at a wall.
  *steer(n) {
    const { host } = this, head = this.head ??= host.angle, a = head + (n < 0 ? Math.PI : 0), far = Math.min(40, Math.abs(n)), x = host.x, z = host.z, gone = () => Math.hypot(host.x - x, host.z - z); let still = 0;
    this.doing = dt => { host.sideTime = 0; if (gone() < far - 0.03) this.go(a, dt, true); }; for (let t = 0; t < far * 3 + 1 && gone() < far - 0.03 && still < 14; t += TICK) { const was = gone(); yield TICK; still = gone() - was < 0.005 ? still + 1 : 0; } this.doing = null; this.head = head;
  }
  *turnTo(a) { const { host } = this; this.head = a; this.doing = dt => { host.angle = turnTo(host.angle, a, dt * 14); }; yield 0.2; this.doing = null; host.angle = a; }
  *reach(to) { if (!to) { yield TICK; return; } const at = { x: to.x, z: to.z }, way = this.to(at); for (let i = 0; i < 50 && dist(this.host, at) > 0.3; i++) { const { x, z } = this.host; yield* this.steps(() => (dist(this.host, at) > 0.2 ? way() : null), 0.12); if (i > 3 && Math.hypot(this.host.x - x, this.host.z - z) < 0.02) return; } }
  draw() { const { host: h, dot } = this; if (this.pen === null || (dot && Math.hypot(dot.x - h.x, dot.z - h.z) < 0.16)) return; this.dot = { x: h.x, z: h.z }; this.game.trail(h.x, h.z, this.pen); }
  *help(mate) { if (dist(mate, this.host) > 1.2) yield* this.steps(this.to(mate)); else { this.doing = dt => { if (mate.down) { this.host.helping = mate; mate.beingHelped = dt; } }; yield 0.2; this.doing = null; } }
  // How far can it walk this way? In the ring, no further than the ropes.
  open(a, r, max) { const { host } = this, d = free(this.game.world, host.x, host.z, a, r, max), R = host.match; if (!R) return d; for (let k = 0; k < d; k += 0.15) { const x = host.x + Math.sin(a) * k, z = host.z + Math.cos(a) * k, q = R.inside({ x, z }, host.radius); if (Math.hypot(q.x - x, q.z - z) > 0.02) return Math.max(0, k - 0.15); } return d; }
  face() { const t = this.aimed; if (t) this.host.angle = angleTo(this.host, t); return t; }
  // Straight away from it, unless there is a wall. Then along the wall.
  away(t) { const a = angleTo(t, this.host), r = this.host.radius; return [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8].map(k => [Math.min(2, this.open(a + k, r, 2)) - Math.abs(k) * 0.35, a + k]).sort((x, y) => y[0] - x[0])[0][1]; }
  safeWay() { const { host } = this; for (const d of [0.6, 1.1, 1.7, 2.4, 3.2]) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, x = host.x + Math.sin(a) * d, z = host.z + Math.cos(a) * d; if (!this.inRed(x, z) && this.open(a, 0.3, d) >= d - 0.05) return a; } return null; }
  // The red warning and the rest afterwards are the same as always, so code can never make an attack unfair.
  *monsterHit(a) { const { host } = this, t = this.aimed; if (!t) { yield TICK; return; } for (let i = 0; i < 60 && host.wait > 0; i++) yield TICK; if (this.design.attacks.includes(a)) host.choose(a); if (this.power !== 'normal') this.strong(); host.straight = null; host.windup(t); yield 0.05; }
  strong() { const { host } = this, k = this.power === 'big' ? { windup: 1.5, damage: 1.6, rest: 1.4, blast: 1.25 } : { windup: 0.7, damage: 0.55, rest: 0.7, blast: 0.85 }; host.cfg = { ...host.cfg }; for (const p in k) if (host.cfg[p]) host.cfg[p] *= k[p]; host.cfg.damage = Math.max(1, Math.round(host.cfg.damage)); }
  *bossHit(a) { const { host } = this, L = host.cfg.moves[host.phase - 1], own = this.design.attacks, extra = a === 'angry' && host.phase === 2 ? L.filter(m => !own.some(k => BOSS_MOVES[k] === m)) : [], m = own.includes(a) ? BOSS_MOVES[a] : extra.length ? extra[Math.floor(Math.random() * extra.length)] : L[Math.floor(Math.random() * L.length)]; if (!host.target) { yield 0.1; return; } this.busy = true; yield* m(host); host.act2 = 'rest'; yield 0.9 / host.speed; host.act2 = ''; this.busy = false; }
}
