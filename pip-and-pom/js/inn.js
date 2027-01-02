// ---------------------------------------------------------------------------
// inn.js: the people you can talk to in the dungeon: shopkeepers, somebody who needs help, and somebody who will not let you past
// unless you talk him round. Gold comes from the baddies. When you try to persuade or trick somebody, you roll a die with twenty
// sides: it has to be as high as they say, and your class helps (a rogue is good at tricks, a cleric at being nice).
//
//   on the map:  V a shop   U somebody with a quest   W somebody to talk round   R a singer
// Gold and quests are in the player's own numbers (stats: gold, charm, quests), so they are saved with everything else.
// ---------------------------------------------------------------------------
import { pivot } from '../../game/js/models.js';
import { add, start, legs, arms, thing } from './models.js';
import { PEOPLE2, SMALL } from './creatures.js';
import { CLASSES, OUTFITS, ITEMS } from './config.js';
import { eyes, one, picture, pick } from './jobs.js';
import { throwDie } from './die.js';
import { sfx } from './audio.js';

const RED = 0xe2273b, GOLD = 0xffc93c, GREEN = 0x23a558, WHITE = 0xffffff, INK = 0x2a1a2e, BROWN = 0x8a5a34, IRON = 0xb9c4d6, SIDES = [-1, 1], PARTY = [0xff4b5c, GOLD, 0x4be07a, 0x4da6ff, WHITE];
// ------------------------------------------------------------- the people ---
function folk({ skin = 0xffd2ad, coat = 0x2f5fb0, trouser = 0x5a3a20, beard, hair = 0x8a4a26, hat, ears = 0.16, wide = 1, apron, tusks, cross = 0 }, more) {
  const m = start(), { p } = m; legs(p, { trouser, boot: INK, gap: 0.14 * wide, y: 0.25, big: wide }); add(p.body, 'cyl', [0.18 * wide, 0.3 * wide, 0.46, 16], coat, [0, 0.47, 0]); add(p.body, 'cyl', [0.27 * wide, 0.285 * wide, 0.07, 16], BROWN, [0, 0.37, 0]); add(p.body, 'box', [0.1, 0.09, 0.05], GOLD, [0, 0.37, 0.28 * wide]); if (apron) add(p.body, 'raw', [0.3 * wide, 0.34, 0.03], apron, [0, 0.42, 0.285 * wide], { rot: [-0.2, 0, 0] });
  arms(p, { sleeve: coat, cuff: WHITE, hand: skin, x: 0.26 * wide, y: 0.6, big: wide }); p.head = pivot(p.body, 0, 0.9, 0.03); add(p.head, 'sph', [0.26], skin, [0, 0, 0]); eyes(p.head, 0.1, 0.05, 0.22, 0.055, cross); add(p.head, 'sph', [0.06], skin, [0, -0.03, 0.26]); add(p.head, 'dome', [0.275, 1.4], hair, [0, 0.03, -0.03], { rot: [-0.35, 0, 0] }); for (const s of SIDES) { add(p.head, 'cone', [0.06, ears, 8], skin, [s * (0.24 + ears * 0.35), 0.0, 0], { rot: [0, 0, -s * 1.35], scale: [1, 1, 0.5] }); if (tusks) add(p.head, 'cone', [0.03, 0.11, 6], WHITE, [s * 0.08, -0.1, 0.24]); }
  if (beard) for (const [x, y, r] of [[0, -0.18, 0.17], [-0.14, -0.1, 0.11], [0.14, -0.1, 0.11], [0, -0.34, 0.12], [-0.07, -0.44, 0.07], [0.07, -0.44, 0.07]]) add(p.head, 'sph', [r], beard, [x, y, 0.12]); else add(p.head, 'raw', [0.1, 0.03, 0.03], 0x8a3a3a, [0, -0.12, 0.235]);
  if (hat === 'helmet') { add(p.head, 'dome', [0.29, 1.5], IRON, [0, 0.07, -0.01]); for (const s of SIDES) { add(p.head, 'cone', [0.07, 0.3, 8], 0xf3ecd8, [s * 0.3, 0.24, 0], { rot: [0, 0, -s * 0.55] }); } } if (hat === 'hood') { add(p.head, 'cone', [0.24, 0.42, 12], coat, [0, 0.24, -0.14], { rot: [-0.7, 0, 0] }); add(p.head, 'sph', [0.285], coat, [0, 0.03, -0.06]); } if (hat === 'feather') { add(p.head, 'cyl', [0.32, 0.3, 0.05, 18], RED, [0, 0.2, 0], { rot: [0, 0, 0.12] }); add(p.head, 'cyl', [0.18, 0.22, 0.14, 14], RED, [0, 0.27, -0.02]); add(p.head, 'cone', [0.05, 0.42, 5], WHITE, [-0.2, 0.42, -0.06], { rot: [-0.4, 0, 0.6], scale: [1, 1, 0.4] }); } more?.(p); return m;
}
const axe = p => { const h = p.weapon = pivot(p.armR, 0, -0.3, 0.02); add(h, 'cyl', [0.03, 0.03, 1], BROWN, [0, 0.15, 0.03]); for (const s of SIDES) add(h, 'cone', [0.17, 0.2, 4], IRON, [s * 0.1, 0.58, 0.03], { rot: [0, 0, s * 1.57], scale: [1, 1, 0.25] }); };
const lute = p => { const h = pivot(p.body, 0.02, 0.52, 0.34); h.rotation.z = -0.9; add(h, 'sph', [0.17], 0xc9803c, [0, 0, 0], { scale: [1, 1.2, 0.5] }); add(h, 'cyl', [0.05, 0.05, 0.02, 12], INK, [0, 0.03, 0.085], { rot: [Math.PI / 2, 0, 0] }); add(h, 'raw', [0.06, 0.45, 0.04], 0x5a3420, [0, 0.38, 0.02]); add(h, 'raw', [0.11, 0.1, 0.04], 0x5a3420, [0, 0.62, 0]); p.armL.rotation.z = -0.7; };
Object.assign(PEOPLE2, {
  brunhild: () => folk({ coat: 0xa83a2a, beard: 0xd9762a, hair: 0xd9762a, hat: 'helmet', wide: 1.2, apron: 0xf6ead0 }, p => { const k = p.weapon = pivot(p.armR, 0, -0.3, 0.1); add(k, 'cyl', [0.1, 0.09, 0.18, 12], BROWN, [0, 0, 0]); add(k, 'sph', [0.1], WHITE, [0, 0.11, 0], { scale: [1, 0.6, 1] }); }),
  kip: () => folk({ skin: 0xc9683a, coat: 0x6a8a4a, trouser: 0xc9683a, hair: 0xc9683a, ears: 0.1 }, p => { add(p.head, 'cone', [0.12, 0.3, 10], 0xc9683a, [0, -0.05, 0.3], { rot: [1.5, 0, 0] }); for (const s of SIDES) { add(p.head, 'cone', [0.045, 0.22, 6], 0xf3ecd8, [s * 0.13, 0.27, -0.08], { rot: [-0.5, 0, -s * 0.2] }); add(p.head, 'sph', [0.018], INK, [s * 0.04, 0.0, 0.43]); } for (let i = 0; i < 5; i++) add(p.body, 'sph', [0.08 - i * 0.012], 0xc9683a, [0, 0.28 - i * 0.02, -0.28 - i * 0.1]); }),                                  // a kobold
  grumble: () => folk({ skin: 0x7a9a5a, coat: 0x6a5a4a, hair: INK, wide: 1.35, tusks: true, cross: 0.35, hat: 'helmet' }, axe), fizz: () => folk({ coat: 0x7a2f8a, hair: 0xffd76a, ears: 0.3, hat: 'feather' }, lute), nigel: () => folk({ coat: 0x5a2f8a, beard: WHITE, hat: 'hood' }, p => { add(p.armR, 'cyl', [0.05, 0.05, 0.18], WHITE, [0, -0.22, 0.05]); add(p.armR, 'cone', [0.04, 0.12, 6], GOLD, [0, -0.07, 0.05], { glow: 1 }); }),
  // She used to bite. Then she found out that a shop is a much better way to get people to put gold in you.
  mimi: () => { const m = PEOPLE2.mimic(), { p } = m; p.lid.rotation.x = -0.75; const h = pivot(p.lid, 0.12, 0.3, 0.28); add(h, 'cyl', [0.27, 0.27, 0.03, 18], 0x7a2f8a, [0, 0, 0]); add(h, 'cyl', [0.17, 0.18, 0.15, 16], 0x7a2f8a, [0, 0.08, 0]); add(h, 'cyl', [0.185, 0.185, 0.04, 16], GOLD, [0, 0.03, 0]); for (const s of SIDES) add(p.body, 'cone', [0.12, 0.2, 4], RED, [s * 0.13, 0.36, 0.34], { rot: [0, 0, s * 1.57], scale: [1, 1, 0.5] }); add(p.body, 'sph', [0.06], RED, [0, 0.36, 0.35]); return m; },
  boris: () => PEOPLE2.skeleton(), ember: () => PEOPLE2.redDragon(), grix: () => PEOPLE2.goblin(),
});
Object.assign(SMALL, {
  counter: one(g => { add(g, 'raw', [1.9, 0.62, 0.55], BROWN, [0, 0.31, 0]); add(g, 'raw', [2.05, 0.08, 0.7], 0xb9793e, [0, 0.66, 0]); add(g, 'cyl', [0.09, 0.08, 0.17, 12], IRON, [-0.7, 0.78, 0.05]); add(g, 'sph', [0.09], WHITE, [-0.7, 0.88, 0.05], { scale: [1, 0.5, 1] }); add(g, 'sph', [0.11], RED, [-0.38, 0.8, 0]); add(g, 'cyl', [0.03, 0.04, 0.12, 8], RED, [-0.38, 0.92, 0]); add(g, 'sph', [0.11], 0x3d7be0, [0.42, 0.8, 0.04]); add(g, 'cyl', [0.03, 0.04, 0.12, 8], 0x3d7be0, [0.42, 0.92, 0.04]); for (let i = 0; i < 5; i++) add(g, 'cyl', [0.07, 0.07, 0.025, 10], GOLD, [0.74, 0.72 + i * 0.026, 0]); }),
});

// ---------------------------------------------------------------- the dice ---
// What your class adds to the die.
export const GOOD = { fighter: { scare: 4, nice: 1 }, wizard: { trick: 2, nice: 2, scare: 1 }, cleric: { nice: 4 }, rogue: { trick: 4, scare: 1 }, master20: { nice: 3, trick: 3, scare: 3 } };
const HOW = { nice: ['💬', 'Ask nicely'], trick: ['🎭', 'Play a trick'], scare: ['😠', 'Look scary'] };
export const bonus = (p, how) => (GOOD[p.outfit]?.[how] || 0) + (p.s.charm ? 5 : 0);
// Rolls where everybody can see it. A 20 always works, and a 1 never does.
export function attempt(job, p, who, { how, need }, win, lose) {
  const { game: g } = job, add = bonus(p, how), n = g.dieIs || 1 + Math.floor(Math.random() * 20); p.rolling = true; p.s.charm = false; g.hud.toast(p.i, `🎲 You need ${need}. ${add ? `You get ${add} extra!` : 'Good luck!'}`, 2);
  throwDie(g, p, { x: who.x + (p.x - who.x) * 0.35, y: 2.5, z: who.z + (p.z - who.z) * 0.35 }, n, () => {
    g.after(1.1, () => { p.rolling = false; }); const ok = n === 20 || (n > 1 && n + add >= need), sum = add ? `${n} + ${add} = ${n + add}` : `${n}`; g.fx.text(who.x, 3.9, who.z, `🎲 ${sum}`, ok ? 'heal' : 'hurt'); sfx(ok ? 'solve' : 'no'); if (ok) g.fx.explosion(who.x, who.z, 1.1, PARTY); g.after(0.5, () => { if (g.state !== 'playing') return; g.hud.toast(p.i, n === 20 ? '🎲 A NATURAL 20! It could not go better!' : n === 1 ? '🎲 A 1! Oh dear, oh dear.' : ok ? `🎲 ${sum}. It worked!` : `🎲 ${sum}. Not enough!`, 2.5); (ok ? win : lose)(n); });
  }, { size: 0.72 });
}
// ---------------------------------------------------------------- talking ---
export const gold = p => p.s.gold || 0; const pay = (p, n) => { p.s.gold = gold(p) - n; sfx('coin'); p.game.save(); };
export const earn = (p, n, say = true) => { p.s.gold = gold(p) + n; if (say) { sfx('coin'); p.game.fx.text(p.x, 2.2, p.z, `+${n} 🪙`, 'xp'); } };
function talk(job, p, name, words, cards) { job.game.hud.choose(p.i, { title: name, sub: words, cards: [...cards, { icon: '👋', name: 'Goodbye', text: '', fn() {} }], onPick: c => c.fn(), onClose: () => {} }); }
// What is for sale. Mystery boxes are a mystery.
const WARES = {
  cocoa: { icon: '☕', name: 'Hot chocolate', text: 'You feel all better', cost: 5, buy: p => p.heal(999) }, charm: { icon: '🍀', name: 'Lucky charm', text: '+5 on your next roll', cost: 7, no: p => p.s.charm, buy: p => { p.s.charm = true; } },
  item: { icon: '🎒', name: 'Magic item', text: 'Another one for your pocket', cost: 9, buy(p) { const id = pick(Object.keys(ITEMS).filter(k => k !== p.s.item)); p.game.drop('item', p.x, p.z + 0.8, { id }); } },
  box: { icon: '🎁', name: 'Mystery box', text: 'No, she will not tell you', cost: 8, buy(p) { const g = p.game, n = Math.random(); g.fx.explosion(p.x, p.z, 1.2, PARTY); sfx('chest'); if (n < 0.3) { earn(p, 20); g.hud.toast(p.i, '🎁 20 pieces of gold! What a bargain!', 3); } else if (n < 0.65) { g.drop('star', p.x + 0.8, p.z); g.drop('heart', p.x - 0.8, p.z); g.hud.toast(p.i, '🎁 A star and a heart!', 3); } else { g.hud.toast(p.i, pick(['🎁 It is a sock. Only one.', '🎁 It is a SMALLER box. It is empty.', '🎁 It is a picture of the shopkeeper. She looks nice.']), 3.5); } } },
  suit: { icon: '👕', name: 'A class costume', text: 'One that you have not got', cost: 45, no: p => !CLASSES.some(id => !p.s.outfits.includes(id)), buy(p) { const id = CLASSES.find(k => !p.s.outfits.includes(k)), g = p.game; g.award(`class:${id}`, g.stats.map((_, i) => (i === p.i ? [`outfit:${id}`] : []))); p.wear(id); g.hud.toast(p.i, `${OUTFITS[id].icon} Now you are a ${OUTFITS[id].name}!`, 4); } },
};
function shop(job, npc, p) {
  const { game: g } = job, off = npc.off?.[p.i], price = w => Math.max(1, Math.round(w.cost * (off ?? 1))); talk(job, p, `${npc.name}   🪙 ${gold(p)}`, pick(npc.lines), [
    ...npc.sells.filter(k => !WARES[k].no?.(p)).map(k => { const w = WARES[k]; return { icon: w.icon, name: w.name, text: `${price(w)} 🪙. ${w.text}`, fn() { if (gold(p) < price(w)) { sfx('no'); g.hud.toast(p.i, `You need ${price(w) - gold(p)} more gold. Baddies always have some!`, 3); return; } pay(p, price(w)); w.buy(p); g.save(); g.after(1.2, () => { if (!g.hud.menus[p.i] && Math.hypot(p.x - npc.x, p.z - npc.z) < 2.4) shop(job, npc, p); }); } }; }),
    ...(off === undefined ? [{ icon: '🎲', name: 'Ask for a discount', text: `Roll 12 or more${extra(p, 'nice')}`, fn: () => attempt(job, p, npc, { how: 'nice', need: 12 }, n => { (npc.off ??= {})[p.i] = n === 20 ? 0.25 : 0.5; g.hud.toast(p.i, n === 20 ? `"For YOU? Almost nothing!"` : '"Oh, all right. Half price. Do not tell anybody!"', 3.5); }, n => { (npc.off ??= {})[p.i] = n === 1 ? 1.25 : 1; g.hud.toast(p.i, n === 1 ? '"The CHEEK of it! Now it costs MORE!"' : '"Ha! Nice try. No."', 3.5); }) }] : [])]);
}
const extra = (p, how) => { const b = bonus(p, how); return b ? `. You get +${b}` : ''; };
// The quests: bring me so many of these. Baddies drop them.
export const QUESTS = {
  socks: { n: 4, from: ['goblin', 'goblinSling'], icon: '🧦', gold: 20, ask: 'The goblins took ALL of my socks! My feet are so cold. Will you get 4 of them back?', wait: 'Have you got my socks yet? Brrr.', thanks: 'My SOCKS! They even washed them! ...No. They did not.' },
  bones: { n: 3, from: ['eyebat', 'mimic'], icon: '🦴', gold: 24, ask: 'I lost my head. Then I found it again. But I am still 3 bones short! The flying eyes and the mimics have got them.', wait: 'I am still wobbly. 3 bones, please!', thanks: 'Ooh, that is my funny bone! Ha ha! Ha ha ha!' },
  candles: { n: 3, from: ['hoodie', 'lich', 'skeleton'], icon: '🕯️', gold: 28, ask: 'Our club meets tonight, and nobody brought candles! Can you get me 3? The others down here have plenty.', wait: 'Ommm... candles... ommm... 3 of them...', thanks: 'Wonderful! Now we can see the biscuits.' },
};
const log = p => (p.s.quests ??= {});
function questing(job, npc, p) {
  const { game: g } = job, id = npc.quest, q = QUESTS[id], at = log(p)[id]; if (at === undefined) { talk(job, p, npc.name, `"${q.ask}"`, [{ icon: '❗', name: 'I will help!', text: `${q.icon} ${q.n}, for ${q.gold} 🪙`, fn() { log(p)[id] = 0; sfx('good'); g.hud.toast(p.i, `❗ New quest: find ${q.n} ${q.icon}`, 4); g.save(); } }]); return; }
  if (at === 'done') { g.hud.toast(p.i, `"${pick(['You are a hero. I tell everybody.', 'Good luck down there!', 'I have named my pet rock after you.'])}"`, 3.5); return; } if (at < q.n) { g.hud.toast(p.i, `"${q.wait}"  ${q.icon} ${at} / ${q.n}`, 4); return; }
  reward(p, id); g.hud.toast(p.i, `"${q.thanks}"`, 4.5); g.fx.explosion(npc.x, npc.z, 1.3, PARTY); npc.hop = 1.5;
}
function reward(p, id) { const q = QUESTS[id]; log(p)[id] = 'done'; earn(p, q.gold); p.gainXp(60); sfx('solve'); p.game.save(); }
// A baddie is beaten in the dungeon: gold for everybody, and maybe something that somebody is looking for.
export function loot(game, e) {
  const n = e.isBoss ? 15 : e.cfg.xp ? 1 + Math.floor(Math.random() * 3) : 0; if (n) { sfx('coin'); game.fx.text(e.x, 1.7, e.z, `+${n} 🪙`, 'xp'); for (const p of game.players) earn(p, n, false); }
  for (const p of game.players) for (const [id, q] of Object.entries(QUESTS)) { const at = log(p)[id]; if (!(at < q.n) || !q.from.includes(e.type)) continue; log(p)[id] = at + 1; game.hud.toast(p.i, `${q.icon} ${at + 1} / ${q.n}${at + 1 === q.n ? '  That is all of them! Take them back.' : ''}`, 3); sfx(at + 1 === q.n ? 'solve' : 'good'); }
}
// Somebody in the way. Talk him round, or pay. If it goes wrong he is cross for a bit, and then you can try again.
function talkRound(job, npc, p) {
  const { game: g } = job; if (npc.won) { g.hud.toast(p.i, npc.after, 4); return; } if (npc.cross > 0) { g.hud.toast(p.i, pick(npc.grumpy), 3); return; } const win = () => { npc.won = true; npc.hop = 1.2; npc.win(p); }, lose = n => { npc.cross = n === 1 ? 20 : 10; g.hud.toast(p.i, n === 1 ? npc.worst : pick(npc.grumpy), 4); };
  talk(job, p, npc.name, npc.ask, [...Object.keys(HOW).map(how => ({ icon: HOW[how][0], name: HOW[how][1], text: `Roll ${npc.need[how]} or more${extra(p, how)}`, fn: () => { g.hud.toast(p.i, npc.say[how], 2); attempt(job, p, npc, { how, need: npc.need[how] }, win, lose); } })), ...(npc.price ? [{ icon: '🪙', name: npc.gift || 'Pay him', text: `${npc.price} 🪙. You have ${gold(p)}`, fn() { if (gold(p) < npc.price) { sfx('no'); g.hud.toast(p.i, `You need ${npc.price - gold(p)} more gold.`, 3); return; } pay(p, npc.price); win(); } }] : [])]);
}
const SONGS = ['🎵 "Oh, the goblin king has a golden crown, but he wears it upside down, down, down!"', '🎵 "Never pat a chest that blinks at you, or you will be the biscuit number two!"', '🎵 "The Eye Demon has eleven eyes, and cries eleven times when it cries!"', '🎵 "If a lich falls down, then hear my song: break the green jewel before too long!"', '🎵 "Roll a one and off you run, roll a twenty and you have plenty!"'];
const CHEST = job => (p, npc) => { const { game: g } = job, m = { x: npc.x - 1.9, z: npc.z, room: npc.room }; npc.box.visible = false; job.world.bumpers = job.world.bumpers.filter(b => b !== npc.boxed); g.addChest(m, ['item', 'heart', 'star'], true); g.players.forEach(q => earn(q, 12)); };
// Who lives where. One line for each floor of the dungeon: see floors.js for the letters.
const PEOPLE = {
  riddles: {
    V: { model: 'brunhild', name: '🧔 Brunhild\'s Inn', label: 'Look at the menu', sells: ['cocoa', 'charm', 'item', 'box'], counter: true, lines: ['"Welcome to the Sleepy Dragon! Wipe your feet. And your beard."', '"Everything is fresh. The soup is from last week, but it was fresh THEN."', '"No swords on the table, please."'] },
    U: { model: 'kip', name: '🦎 Kip the Kobold', quest: 'socks' }, R: { model: 'fizz', name: '🎵 Fizz the Bard', sings: true },
    W: { model: 'grumble', name: '👹 Grumble the Guard', label: 'Talk to the guard', size: 1.3, chest: true, need: { nice: 11, trick: 13, scare: 15 }, price: 15, ask: '"Grr. This is MY chest. I mean... the boss\'s chest. Nobody opens it. Why should I let YOU?"', say: { nice: '"Please? You have got a very kind face..."', trick: '"Look behind you! A three-headed monkey!"', scare: '"RAAAAR!"' }, grumpy: ['"Grr. I am thinking. It hurts. Come back in a bit."', '"Hmpf! No. Ask me again later."'], worst: '"That is the WORST one I ever heard! I need to lie down. Go away!"', after: '"My mum says you seem nice. Take what you like."' },
  },
  beam: {
    V: { model: 'mimi', name: '🎩 Mimi\'s Travelling Shop', label: 'Look in the shop', size: 1.4, sells: ['cocoa', 'item', 'charm', 'suit', 'box'], lines: ['"Do come in! I mean, not IN. I do not do that any more."', '"I only bite if you do not pay. Hee hee. A joke! ...Mostly."', '"Yes, I am a chest. Yes, with teeth. Would you like to buy something?"'] },
    U: { model: 'boris', name: '💀 Boris', quest: 'bones', size: 1.1 }, R: { model: 'fizz', name: '🎵 Fizz the Bard', sings: true },
  },
  pairs: {
    V: { model: 'brunhild', name: '🧔 The Sleepy Ghost Inn', label: 'Look at the menu', sells: ['cocoa', 'charm', 'item', 'suit', 'box'], counter: true, lines: ['"This is my OTHER inn. It is quieter. Everybody is dead."', '"Two heads for the price of one! No, wait. That is the monster next door."'] },
    U: { model: 'nigel', name: '🕯️ Brother Nigel', quest: 'candles' },
    W: { model: 'grix', name: '👺 Grix', label: 'Talk to the goblin', size: 1.25, chest: true, need: { nice: 12, trick: 12, scare: 14 }, price: 18, ask: '"Grix found this chest. Grix sat on it ALL day. Grix does not know how to open it. But it is GRIX\'S!"', say: { nice: '"Shall we share it, Grix?"', trick: '"Your mum is calling you, Grix!"', scare: '"I am a very small DRAGON!"' }, grumpy: ['"Grix says NO. Grix says it again: NO."', '"Grix is not talking to you. Starting... now."'], worst: '"HA HA HA! Grix has hiccups now. Hic! Go away. Hic!"', after: '"Grix and elf are FRIENDS! Grix never had one."' },
  },
  hush: {
    R: { model: 'fizz', name: '🎵 Fizz the Bard', sings: true },
    W: { model: 'ember', name: '🐲 Ember', label: 'Talk to the little dragon', size: 0.85, need: { nice: 11, trick: 14, scare: 17 }, price: 20, gift: 'Give a present', ask: '"The big dragon is my grandma. She is very cross since Dungeon Master Santa took her teddy. Why should I help you?"', say: { nice: '"We will get the teddy back. Promise!"', trick: '"I am a dragon too. I am only... very short."', scare: '"Roar?"' }, grumpy: ['"Hmm. I need to think about that. *puff*"', '"Grandma says I must not talk to snacks."'], worst: '"*Achoo!* ...Sorry. Is that your hat that is on fire?"', after: '"When you fight HIM, look up! I will be there!"', win(p) { const { game: g } = p; g.players.forEach(q => { log(q).ember = true; }); g.save(); g.hud.toastAll('🐲 Ember is your friend! She will help you in the last fight.', 5); } },
  },
};
// ----------------------------------------------------- the big story ---
// Dungeon Master Santa tore the last page out of the story book. Every boss has a piece of it, and every piece is one line.
export const PAGE = ['When all the dice have had their day,', 'and all the chests are shut away,', 'when every eye is shut up tight,', 'and liches go to bed at night,', 'when two heads think the same as one,', 'and dragons dream of cake and sun,', 'then pull a chair up, everyone:', 'the story has only just begun.'];
const TALE = {
  riddles: { pages: ['"Ah! Heroes! At last! I am Gnorbert, and I look after the Story Book. Every Christmas there ever was is written in it."', '"But Dungeon Master Santa has torn out the LAST PAGE. Without a last page, Christmas cannot finish. It cannot even start! It is just... stuck."', '"He ripped it into pieces, and gave one to each of his monsters. The first one is in the goblin caves, just through there."'], ask: '"Will you get the Last Page back?"', cards: [['⚔️', 'We will!', '"Oh, well SAID! I got a tingle in my beard."'], ['💰', 'What do we get?', '"Gold! Fame! And a hat. Mostly the hat."'], ['🚽', 'Is there a toilet?', '"...In forty years, nobody has ever asked me that. No."']] },
  chests: { pages: ['"You have got the first piece! Hold it up to the candle. There is a line of writing on it..."', '"The next piece was locked in the treasure room, so that it would be safe. In a chest."', '"The trouble is: which one? Some of the chests down here are MIMICS. They look like chests. They are not chests. They are teeth."'], ask: '"How will you tell them apart?"', cards: [['👀', 'We will watch them', '"Clever! They cannot keep their eyes shut for long."'], ['🤪', 'We will ask them', '"They do always say yes..."'], ['🥪', 'With a sandwich', '"That is how I lost my last sandwich."']] },
  beam: { pages: ['"Two pieces! The story is waking up. Can you feel it? No? That may be my tummy."', '"Somebody is reading over our shoulder. It is the EYE DEMON. It has eleven eyes, and it has read every book in the world. It tells everybody how they end!"', '"It is keeping the third piece so that nobody else can read it. But it cannot stand bright light."'], ask: '"Are you ready to be looked at?"', cards: [['😎', 'We were born ready', '"I wish I was. I was born with a beard."'], ['🫣', 'Can we shut our eyes?', '"You can. It will not."'], ['🛒', 'We need to go shopping', '"Then go next door. Mimi only bites people who do not pay."']] },
  brew: { pages: ['"This is the library of VEXAMON THE LICH. Shhh! He has been reading in here for eight hundred years."', '"He did not want to go to bed until he had read one more page. And then one more. And now he is a skeleton, and he STILL will not go to bed."', '"He thinks that the Last Page is the last page for him, too. That is why he will not give it back."'], ask: '"Do YOU ever read one more page?"', cards: [['📖', 'Every night', '"Hmm. Let me look at your elbows. ...No, still skin. Good."'], ['😇', 'Never, ever', '"Your nose is getting longer."'], ['🔦', 'With a torch', '"I did not hear that."']] },
  pairs: { pages: ['"Four pieces! But now it gets quiet. Too quiet. Apart from the shouting."', '"That is the DEMOGORGON. Demi wants to eat the next piece. Gorgon wants to draw on it. They have been arguing since Tuesday. I do not know which Tuesday."', '"There is an inn on the left, if you want something warm first."'], ask: '"Which head will you talk to?"', cards: [['⬅️', 'The left one', '"Demi likes that. Gorgon is going to sulk."'], ['➡️', 'The right one', '"Gorgon likes that. Demi is going to sulk."'], ['🤝', 'Both of them', '"At the same time? Nobody has ever tried that!"']] },
  hush: { pages: ['"Can you smell burning? It is not me this time."', '"This is the lair of CINDERCLAW, the oldest dragon in the world. She used to guard the Story Book. She was its best friend."', '"Then the Dungeon Master took her teddy. He told her that YOU did it. That is why she is so angry, and why she sleeps on the sixth piece."'], ask: '"Her little granddaughter is over there. You might talk to her."', cards: [['🐲', 'A LITTLE dragon?', '"About the size of a sofa. A sofa that is on fire."'], ['🧸', 'We will find the teddy', '"I knew that you were good ones."'], ['🧯', 'Have you got a bucket?', '"I have got a hat. It has a hole in it."']] },
  dice: { pages: ['"Six pieces. This is it. This is the table where the whole game is played. We are very, very small, and he is very, very big."', '"I have got something to tell you. He was my friend. We used to play every Thursday: he told the story, and I was a wizard called Keith."', '"Then everybody got too busy. So he made a story with nobody else in it. And that is when it all went wrong."'], ask: '"Get the last piece. But... be a bit nice to him, if you can."', cards: [['❤️', 'We will', '"Thank you. I have something in my eye. It is the other eye."'], ['⚔️', 'AFTER we bonk him', '"Yes. After is fine."'], ['🧙', 'Keith?!', '"It is a very good name for a wizard!"']] },
};
const CHAPTERS = Object.keys(TALE);
// Page after page, and then you answer. "then" is what comes afterwards.
export function tell(job, p, then) {
  const T = TALE[job.cfg.type], { game: g } = job, name = '📖 Gnorbert', go = k => { job.reading = p.i; if (k < T.pages.length) { g.hud.choose(p.i, { title: name, sub: T.pages[k], cards: [{ icon: '➡️', name: 'Go on...', text: '' }, { icon: '⏩', name: 'I know this story', text: '' }], onPick: c => (c.icon === '➡️' ? go(k + 1) : go(T.pages.length)), onClose: () => {} }); return; } g.hud.choose(p.i, { title: name, sub: T.ask, cards: T.cards.map(([icon, n, text]) => ({ icon, name: n, text: '', say: text })), onPick: c => { g.hud.toast(p.i, `📖 ${c.say}`, 4); then?.(); }, onClose: () => then?.() }); }; go(0);
}
// The quest book: the pieces of the page, and who is waiting for what.
export function book(job, p) {
  const n = CHAPTERS.indexOf(job.cfg.type), side = Object.entries(QUESTS).filter(([id]) => log(p)[id] !== undefined).map(([id, q]) => `${q.icon} ${log(p)[id] === 'done' ? 'done!' : `${log(p)[id]} / ${q.n}`}`); return { lines: n ? PAGE.slice(0, n).join(' ') : 'No pieces yet.', sub: `📜 The Last Page: ${n} of 7 pieces. ${n ? `"${PAGE.slice(0, n).join(' ')}..."` : ''} ${side.length ? `  Helping people: ${side.join('   ')}` : ''}` };
}
export function piece(job) { const n = CHAPTERS.indexOf(job.cfg.type), { game: g } = job; if (n > 5) return; g.after(2.8, () => { sfx('solve'); g.hud.toastAll(`📜 Piece ${n + 1} of the Last Page! "${PAGE[n]}"`, 6); }); }
const MARK = { ask: '❗', give: '❓' };
export function settle(job) {
  const L = PEOPLE[job.cfg.type] || {}, { game: g, world: w } = job; job.folk = [];
  // somebody forgot to bring the things back: then they are fetched
  for (const p of g.players) for (const [id, q] of Object.entries(QUESTS)) if (log(p)[id] >= q.n && !Object.values(L).some(o => o.quest === id)) { reward(p, id); g.after(3, () => g.hud.toast(p.i, `📦 A parcel! "${q.thanks}" +${q.gold} 🪙`, 5)); }
  for (const [ch, o] of Object.entries(L)) { const m = w.mark(ch); if (!m) continue; const body = PEOPLE2[o.model](), npc = { ...o, x: m.x, z: m.z, room: m.room, body, cross: 0, hop: 0, t: m.x };
    job.spot({ ...m }, body.root, p => (p.rolling ? '' : o.label || (o.sings ? 'Listen to the song' : `Talk to ${o.name.split(' ')[1]}`)), p => { if (p.rolling) return; npc.look = p; if (o.sells) shop(job, npc, p); else if (o.quest) questing(job, npc, p); else if (o.sings) { sfx('drum1'); g.hud.toast(p.i, pick(SONGS), 6); npc.hop = 2; g.players.forEach(q => { if (q.room === m.room) q.heal(10); }); } else talkRound(job, npc, p); }, { size: o.size || 1.15, r: o.counter ? 0.3 : 0.5, range: o.counter ? 2.3 : 1.9, early: true });
    if (o.counter) { job.put(thing('counter'), m.x, m.z + 0.85); for (const k of [-0.7, 0, 0.7]) w.bumpers.push({ x: m.x + k, z: m.z + 0.85, r: 0.36 }); }
    if (o.chest) { npc.box = job.put(thing('realchest'), m.x - 1.9, m.z); npc.box.scale.setScalar(1.25); npc.boxed = { x: m.x - 1.9, z: m.z, r: 0.5 }; w.bumpers.push(npc.boxed); const open = CHEST(job); npc.win = p => open(p, npc); }
    if (o.quest) { npc.sign = {}; for (const k of Object.values(MARK)) { npc.sign[k] = job.put(picture(k, 0.75), m.x, m.z, 2.2); npc.sign[k].visible = false; } } job.folk.push(npc); }
}
export function live(job, dt) {
  const { game: g } = job; for (const n of job.folk || []) {
    n.t += dt; n.cross = Math.max(0, n.cross - dt); n.hop = Math.max(0, n.hop - dt); const { root, p } = n.body, who = g.players.filter(q => q.room === n.room).sort((a, b) => Math.hypot(a.x - n.x, a.z - n.z) - Math.hypot(b.x - n.x, b.z - n.z))[0]; root.position.y = Math.abs(Math.sin(n.hop * 9.4)) * 0.28; if (who) { const a = Math.atan2(who.x - n.x, who.z - n.z), d = Math.atan2(Math.sin(a - root.rotation.y), Math.cos(a - root.rotation.y)); root.rotation.y += d * Math.min(1, dt * 5); } if (p.head) { p.head.rotation.z = Math.sin(n.t * 1.7) * 0.07; } if (p.armR?.rotation) p.armR.rotation.x = n.hop > 0 ? -2.4 : Math.sin(n.t * 1.3) * 0.08 - 0.15; if (n.sings && p.armR) p.armR.rotation.x = -0.8 + Math.sin(n.t * 7) * 0.15; if (p.wingL) { p.wingL.rotation.y = -0.4 - Math.sin(n.t * 3) * 0.2; p.wingR.rotation.y = -p.wingL.rotation.y; }
    if (n.sign) { const s = g.players.map(q => log(q)[n.quest]), q = QUESTS[n.quest], give = s.some(v => v >= q.n), want = s.some(v => v === undefined); n.sign['❓'].visible = give; n.sign['❗'].visible = !give && want; for (const o of Object.values(n.sign)) o.position.y = 2.15 + Math.sin(n.t * 3) * 0.1; }
  }
  // Ember keeps her promise.
  const B = g.boss; if (job.cfg.type === 'dice' && !job.helped && B && B.state === 'fight' && g.players.some(q => log(q).ember)) { job.helped = true; g.after(2.5, () => { if (B.state !== 'fight') return; const e = PEOPLE2.ember(), side = B.x > B.room.x ? 1 : -1; sfx('roar'); g.hud.toastAll('🐲 "Leave my friends ALONE!" It is Ember!', 3.5); g.fx.play(e.root, 2.6, k => { const x = B.room.x + side * (9 - k * 18); e.root.position.set(x, 2 + Math.sin(k * 3.14) * 0.9, B.z + 1); e.root.rotation.y = -side * 1.57; e.p.wingL.rotation.z = Math.sin(k * 40) * 0.5; e.p.wingR.rotation.z = -e.p.wingL.rotation.z; if (Math.abs(x - B.x) < 3) g.fx.burst(x - side * 0.8, 1.7, B.z + 0.8, { n: 4, colors: [0xff8a1f, 0xffe27a, RED], speed: 3, up: 1 }); }); g.after(1.3, () => { if (B.state === 'fight') { const was = B.invincible; B.invincible = false; B.hurt(Math.min(B.hp - 1, B.maxHp * 0.1), 'item', B.x - side, B.z); B.invincible = was; sfx('boom'); } }); }); }
}
export const purse = g => '🪙' + g.players.map(p => gold(p)).join(' | ');
