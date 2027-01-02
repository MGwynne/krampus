// Pip & Pom: nothing you have earned is ever lost. These tests need no browser: they play thousands of made-up histories against
// the real code in keep.js and store.js, with a pretend storage that can be full, damaged, or used by two pages at once.
import test from 'node:test'; import assert from 'node:assert/strict'; import { readdirSync, readFileSync } from 'node:fs';
class Box { constructor() { this.m = new Map(); this.max = Infinity; } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.get(k) ?? null; } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); }
  setItem(k, v) { v = String(v); let n = v.length + k.length; for (const [a, b] of this.m) if (a !== k) n += a.length + b.length; if (n > this.max) throw new Error('QuotaExceededError'); this.m.set(k, v); } }
const box = globalThis.localStorage = new Box(); Object.defineProperty(globalThis, 'localStorage', { value: box, configurable: true, writable: true });
const JS = new URL('../pip-and-pom/js/', import.meta.url), K = await import(new URL('keep.js', JS)), S = await import(new URL('store.js', JS)), C = await import(new URL('config.js', JS)), { FLOORS } = await import(new URL('floors.js', JS));
const dice = seed => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; }, pick = (r, L) => L[Math.floor(r() * L.length)], copy = o => JSON.parse(JSON.stringify(o));
const IDS = [...Object.keys(C.OUTFITS).filter(id => id !== 'plain').map(id => `outfit:${id}`), ...Object.keys(C.SPELLS).map(id => `spell:${id}`), 'weapon:wand', 'weapon:boomerang', 'weapon:staff', 'weapon:gravy', 'pet', 'friend'];
const has = (s, g) => { const [k, id] = g.split(':'); return k === 'pet' ? !!s.pet : k === 'friend' ? s.friend > 0 : s[{ outfit: 'outfits', spell: 'spells', weapon: 'weapons' }[k]].includes(id); };
const start = n => ({ floor: 0, best: 0, won: false, round: 0, stage: '', run: K.newRun(), stats: Array.from({ length: n }, K.newStats) });

test('joining: the order does not matter, and doing it twice changes nothing', () => {
  const r = dice(5), sort = e => JSON.stringify(Object.fromEntries(Object.entries(e).sort().map(([k, v]) => [k, Array.isArray(v) ? [...v].sort() : v]))), elf = () => { const s = K.newStats(); for (let i = 0; i < 6; i++) K.give(s, pick(r, IDS)); s.xp = Math.floor(r() * 900); s.sword += Math.floor(r() * 9); s.wait = 0.5 + r() / 2; if (r() < 0.2) delete s.power; return s; };
  for (let i = 0; i < 500; i++) { const a = elf(), b = elf(), c = elf(), J = K.joinElf; assert.equal(sort(J(a, b)), sort(J(b, a))); assert.equal(sort(J(J(a, b), c)), sort(J(a, J(b, c)))); assert.equal(sort(J(J(a, b), b)), sort(J(a, b))); }
});

// One pretend family: what they have really earned is kept apart, and compared with the game after everything that happens.
test('6000 things happen in 300 random histories, and nobody ever loses anything', () => {
  const seen = {};
  for (let h = 1; h <= 300; h++) {
    const r = dice(h * 7919), n = h % 2 + 1; box.clear(); box.max = Infinity; let mem = start(n), earned = mem.stats.map(() => new Set()), ever = mem.stats.map(() => new Set()), flags = new Set(), level = 1, stale = null, trouble = '';
    const log = [], save = () => { const w = K.writeSave(n, mem); if (w.ok) { K.refresh(mem.stats, w.save); Object.assign(mem, { won: w.save.won, darkWon: w.save.darkWon }); } return w.ok; }, open = () => { const s = K.loadSave(n); assert.ok(s, `history ${h}: the game is gone after ${log.slice(-4)}`); mem = s; };
    const fresh = () => { earned = mem.stats.map(() => new Set()); flags = new Set(); level = mem.stats[0].level; stale = null; trouble = ''; }; save();
    const happen = {
      earn() { const i = Math.floor(r() * n), g = pick(r, IDS); K.give(mem.stats[i], g); earned[i].add(g); ever[i].add(g); assert.ok(save()); },
      chest() { const i = Math.floor(r() * n), g = pick(r, IDS); K.mark(n, mem.run, `chest:1:${g}`, [0, 1].map(k => (k === i ? [g] : []))); earned[i].add(g); ever[i].add(g); open(); },                      // closed before it was picked up
      win() { const [id, flag] = pick(r, [['krampus', 'darkWon'], ['glitch', 'glitchWon'], ['spain', 'spainWon']]); K.mark(n, mem.run, id); mem[flag] = true; flags.add(flag); earned.forEach((e, i) => { e.add(K.REWARDS[id][0]); ever[i].add(K.REWARDS[id][0]); }); if (r() < 0.5) assert.ok(save()); else open(); },     // half of the time it is closed at once
      level() { mem.stats.forEach(s => { s.level++; s.xp = C.xpFor(s.level - 1); s.sword += 3; s.maxHealth += 20; }); level = mem.stats[0].level; assert.ok(save()); },
      reload() { open(); },
      oldPage() { if (!stale) { stale = copy(mem); return; } assert.ok(K.writeSave(n, stale).ok); stale = null; open(); },                         // a tab from long ago writes what it knows
      damaged() { if (trouble) return; const key = pick(r, [K.SAVES[n], K.EARNED, K.MILES]), t = S.get(key); if (!t) return; trouble = key; box.m.set(key, pick(r, ['', '{', 'null', '[]', t.slice(0, t.length >> 1), '{"stats":[]}', '42'])); if (key !== K.SAVES[n] && r() < 0.5) box.m.delete(key); open(); assert.ok(save()); trouble = ''; },
      gone() { box.m.delete(K.SAVES[n]); open(); assert.ok(save()); },
      strange() { const s = JSON.parse(S.get(K.SAVES[n])); Object.assign(s.stats[0], pick(r, [{ health: null }, { outfit: 'from-the-future' }, { xp: 'lots' }, { outfits: null }, { level: -3 }, { spell: 'x', weapon: 7 }, { wait: 0 }, { friend: null, pet: undefined }])); if (r() < 0.3) s.floor = 999; box.m.set(K.SAVES[n], JSON.stringify(s)); open(); assert.ok(save()); },
      oldGame() { const s = JSON.parse(S.get(K.SAVES[n])); delete s.run; s.stats.forEach(q => { q.outfits = q.outfits.slice(0, 2); q.spells = []; delete q.weapons; }); box.m.set(K.SAVES[n], JSON.stringify(s)); open(); assert.ok(save()); },   // an older version of the game had it for a while
      full() { const size = [...box.m].reduce((t, [a, b]) => t + a.length + b.length, 0); box.max = size + 5; const i = 0, g = pick(r, IDS); K.give(mem.stats[i], g); earned[i].add(g); ever[i].add(g); save(); box.max = Infinity; assert.ok(save()); },
      newGame() { if (r() < 0.6) return; mem = start(n); fresh(); assert.ok(save()); },
      cheat() { if (r() < 0.6) return; const s = K.loadSave(n), k = K.startOver(n, { ...s, darkWon: false, glitchWon: false, spainWon: false, stats: s.stats.map(q => ({ ...q, outfits: ['plain'], spells: [], weapons: ['sword'], pet: false, friend: 0, level: 1, xp: 0 })) }); assert.ok(k.ok); open(); fresh(); assert.deepEqual(mem.stats[0].outfits, ['plain']); },
      back() { if (r() < 0.8) return; assert.ok(K.bringBack(n)); open(); ever.forEach((e, i) => e.forEach(g => { if (g !== 'friend' || !mem.stats[i].friend) earned[i].add(g); })); },
      file() { const data = Object.fromEntries(S.keys().map(k => [k, S.get(k)])), out = K.joinFile(data); for (const [k, v] of Object.entries(out)) S.put(k, v); open(); },
    };
    for (let k = 0; k < 20; k++) {
      const what = pick(r, ['earn', 'earn', 'earn', ...Object.keys(happen)]); log.push(what); seen[what] = (seen[what] || 0) + 1; happen[what](); const s = K.loadSave(n), where = `history ${h}, step ${k}: ${log.join(' ')}`;
      assert.equal(s.stats.length, n, where); earned.forEach((e, i) => e.forEach(g => assert.ok(has(s.stats[i], g), `${g} lost by elf ${i}. ${where}`))); flags.forEach(f => assert.equal(s[f], true, `${f} lost. ${where}`)); assert.ok(s.stats[0].level >= level, `level ${s.stats[0].level} < ${level}. ${where}`); const back = K.lost(n); ever.forEach((e, i) => e.forEach(g => assert.ok(has(s.stats[i], g) || back[i].includes(g), `${g} cannot be brought back. ${where}`)));
      for (const q of s.stats) { assert.ok(C.OUTFITS[q.outfit] && q.outfits.includes(q.outfit) && q.outfits.every(o => C.OUTFITS[o]) && q.weapons.includes(q.weapon) && q.health >= 0 && q.maxHealth > 0 && q.wait > 0, where); } assert.ok(FLOORS[s.floor], where);
    }
  }
  for (const k of ['earn', 'chest', 'win', 'oldPage', 'damaged', 'gone', 'strange', 'oldGame', 'full', 'newGame', 'cheat', 'back', 'file']) assert.ok(seen[k] > 50, `${k} happened ${seen[k]} times`);
});

test('any single thing in the storage can be damaged or deleted, and everything is still there', () => {
  const setup = () => { box.clear(); const s = start(2); s.won = true; s.round = 4; IDS.forEach((g, i) => K.give(s.stats[i % 2], g)); s.darkWon = true; s.stats.forEach(q => { q.level = 12; q.xp = C.xpFor(11); q.sword = 60; }); assert.ok(K.writeSave(2, s).ok); K.setProgress({ ...K.BLANK(), steps: 3, krampus: true, ghost: true, best: { tower: 14, castle: 3 }, done: { sack: true, tower: true }, found: { camera: true, castle: true, advent: { 2027: [1, 2, 9] }, pillow: [4, 2], outfits: ['owl'] } }, ['easy', 'hard']); };
  setup(); const names = S.keys(), want = K.loadSave(2), P = K.readProgress(), B = K.readBeaten(); assert.ok(names.length >= 8, names.join());
  for (const k of names) for (const v of [null, '', '{', 'null', '[]', '{}', '"x"', '{"stats":[{}]}']) { setup(); const run = JSON.parse(S.get(K.SAVES[2])).run; if (v === null) box.m.delete(k); else box.m.set(k, v); const s = K.loadSave(2), why = `${k} = ${v}`; assert.ok(s, why); assert.equal(s.run, run, why);
    want.stats.forEach((q, i) => { for (const L of ['outfits', 'spells', 'weapons']) assert.deepEqual([...s.stats[i][L]].sort(), [...q[L]].sort(), why); assert.deepEqual([s.stats[i].level, s.stats[i].sword, s.stats[i].pet, s.stats[i].friend], [q.level, q.sword, q.pet, q.friend], why); }); assert.deepEqual([s.won, s.round, s.darkWon], [true, 4, true], why); const p = K.readProgress(); assert.deepEqual([p.steps, p.krampus, p.ghost, p.done, p.found.camera, p.found.castle], [3, true, true, P.done, true, true], why); if (v !== '{}' && v !== '{"stats":[{}]}') assert.deepEqual(p, P, why); assert.deepEqual(K.readBeaten(), B, why); }
});

test('two pages at once: what the extra games know is put together, and only goes up', () => {
  box.clear(); const a = { ...K.BLANK(), steps: 2, done: { duel: true }, best: { tower: 9 }, found: { ring: ['yeti'], advent: { 2027: [1] }, pillow: [3, 0] }, words: { luna: 3 } }, b = { ...K.BLANK(), steps: 1, krampus: true, done: { sack: true }, best: { tower: 4, sleigh: 80 }, found: { camera: true, ring: ['owl'], advent: { 2027: [2], 2028: [1] }, pillow: [1, 5] }, words: { luna: 2, sol: 1 } }; K.writeProgress(copy(a)); K.writeProgress(copy(b)); const p = K.readProgress();
  assert.deepEqual([p.steps, p.krampus, p.done, p.best, p.found.camera, [...p.found.ring].sort(), p.found.pillow, p.words], [2, true, { duel: true, sack: true }, { tower: 9, sleigh: 80 }, true, ['owl', 'yeti'], [3, 5], { luna: 2, sol: 1 }]); assert.deepEqual([[...p.found.advent[2027]].sort(), p.found.advent[2028]], [[1, 2], [1]]); K.writeBeaten(['easy']); K.writeBeaten(['hard']); assert.deepEqual(K.readBeaten(), ['easy', 'hard']); K.setProgress(K.BLANK(), []); assert.deepEqual([K.readProgress(), K.readBeaten()], [K.BLANK(), []]);
});

test('a full device: the oldest spare copies make room, and the game is still saved', () => {
  box.clear(); const s = start(1); K.writeSave(1, s); box.m.set(S.COPIES, JSON.stringify(Array.from({ length: 6 }, (_, i) => ({ when: i, why: 'day', data: { x: 'x'.repeat(4000) } })))); box.max = [...box.m].reduce((t, [a, b]) => t + a.length + b.length, 0) + 10; for (const g of IDS) { K.give(s.stats[0], g); assert.ok(K.writeSave(1, s).ok, g); } box.max = Infinity; const L = S.json(S.get(S.COPIES), []); assert.ok(L.length >= 3 && L.length < 6 && L[0].when === 0, `${L.length} copies left`); assert.ok(IDS.every(g => has(K.loadSave(1).stats[0], g)));
});

test('saves from every older version open with everything in them', () => {
  const old = [
    { floor: 3, stats: [{ health: 80, maxHealth: 120, sword: 20, power: 1, wait: 1, tough: 0, xp: 300, level: 4, item: 'bomb', friend: 1, outfit: 'master', outfits: ['plain', 'explorer', 'master'] }] },                                              // the first one: no magic, no weapons, no pet
    { floor: 0, best: 4, won: true, stats: [{ health: 200, maxHealth: 200, sword: 40, power: 1.2, wait: 0.85, tough: 2, xp: 3000, level: 12, item: null, friend: 2, outfit: 'toy', outfits: ['plain', 'toy'], jingle: true }] },
    { floor: 0, best: 4, won: true, round: 5, darkWon: true, darkBest: 3, found: true, stats: [{ health: 200, maxHealth: 200, sword: 40, power: 1, wait: 1, tough: 0, xp: 9000, level: 18, item: null, friend: 1, outfit: 'plain', outfits: ['plain', 'owl'], weapon: 'wand', weapons: ['sword', 'wand'], spells: ['ice'], spell: 'ice', mana: 125, pet: true, petAway: true }] },     // the Krampus suit is missing: this is what the cheat page did
  ]; for (const s of old) { box.clear(); box.m.set(K.SAVES[1], JSON.stringify(s)); const g = K.loadSave(1), q = g.stats[0], w = s.stats[0]; for (const L of ['outfits', 'weapons', 'spells']) for (const id of w[L] || []) assert.ok(q[L].includes(id), id); for (const k of ['health', 'maxHealth', 'sword', 'power', 'wait', 'tough', 'level', 'item', 'friend', 'outfit']) assert.equal(q[k], w[k], k); assert.equal(g.floor, s.floor); if (s.darkWon) assert.ok(q.outfits.includes('krampus') && q.petAway && q.spell === 'ice' && q.weapon === 'wand'); }
});

test('a costume from a newer version is not shown, but it is remembered for later', () => {
  box.clear(); const s = start(1); s.stats[0].outfits.push('rocketboots', 'owl'); assert.ok(K.writeSave(1, s).ok); const q = K.loadSave(1).stats[0]; assert.deepEqual([q.outfits.includes('rocketboots'), q.outfits.includes('owl')], [false, true]); assert.ok(K.writeSave(1, K.loadSave(1)).ok); assert.ok(JSON.parse(S.get(K.EARNED))[1].who[0].outfits.includes('rocketboots'));
});

test('a file from a friend, from before runs had names, is not mixed with your game, and yours can be brought back', () => {
  box.clear(); const s = start(1); K.give(s.stats[0], 'outfit:dragon'); s.stats[0].level = 20; K.writeSave(1, s); const out = K.joinFile({ [K.SAVES[1]]: JSON.stringify({ floor: 1, best: 1, stats: [{ health: 50, maxHealth: 100, sword: 12, level: 2, xp: 60, outfit: 'master', outfits: ['plain', 'master'] }] }) }); for (const [k, v] of Object.entries(out)) S.put(k, v); const q = K.loadSave(1).stats[0]; assert.deepEqual([q.level, q.outfits], [2, ['plain', 'master']]); assert.deepEqual(K.lost(1), [['outfit:dragon']]); assert.ok(K.bringBack(1)); assert.ok(K.loadSave(1).stats[0].outfits.includes('dragon') && K.loadSave(1).stats[0].level === 2);
});

test('what was found before there were records can be brought back too', () => {
  box.clear(); K.setProgress({ ...K.BLANK(), found: { outfits: ['owl', 'moth', 'gone-from-the-game'], spells: ['ice'], weapons: ['wand'], friends: ['cat'] } }, []); K.writeSave(1, start(1)); assert.deepEqual([...K.lost(1)[0]].sort(), ['outfit:moth', 'outfit:owl', 'pet', 'spell:ice', 'weapon:wand']); assert.ok(K.bringBack(1)); assert.deepEqual(K.lost(1), [[]]); assert.ok(K.loadSave(1).stats[0].outfits.includes('moth'));
});

test('a milestone on its own is enough: the win, the suit and the extra games all come back from it', () => {
  for (const [id, flag, suit] of [['krampus', 'darkWon', 'krampus'], ['glitch', 'glitchWon', 'glitch'], ['spain', 'spainWon', 'sombrero'], ['dinner', 'dinnerWon', 'pudding'], ['dungeon', 'dungeonWon', 'master20'], ['maths', 'mathsWon', 'infinity']]) { box.clear(); const s = start(2); K.writeSave(2, s); K.mark(2, s.run, id); const q = K.loadSave(2); assert.equal(q[flag], true); assert.ok(q.stats.every(e => e.outfits.includes(suit))); }
  box.clear(); K.writeProgress({ ...K.BLANK(), steps: 2, krampus: true, ghost: true, done: { tower: true }, found: { camera: true } }); K.writeBeaten(['normal']); for (const k of [K.EXTRAS, K.EXTRAS + S.TWIN, K.BEATEN]) S.del(k); const p = K.readProgress(); assert.deepEqual([p.steps, p.krampus, p.ghost, p.done, p.found, K.readBeaten()], [2, true, true, { tower: true }, { camera: true }, ['normal']]);
});

test('no item is ever renamed or taken out of the game: that would take it away from somebody', () => {
  const EVER = { OUTFITS: 'plain explorer master reindeer snowman ginger guardian toy pirate clock frost dragon unicorn lantern mushroom bramble moth owl krampus robot sock jet arcade glitch flame blizzard tornado storm ghost king sombrero santa firenado snowstorm blueflame gold chef stinky blanket pudding fighter wizard cleric rogue master20 double roller infinity', SPELLS: 'missile ice sleep fire bolt time giant' }; for (const [k, L] of Object.entries(EVER)) { for (const id of L.split(' ')) assert.ok(C[k][id], `${id} is gone from ${k}`); for (const id of Object.keys(C[k])) assert.ok(L.split(' ').includes(id), `${id} is new: add it to this list`); }
  for (const L of Object.values(K.REWARDS)) for (const g of L) assert.ok(C.OUTFITS[g.split(':')[1]], g);
});

test('there is one place for each job: only store.js touches the storage, only keep.js reads and writes a saved game, only give() gives', () => {
  for (const f of readdirSync(JS)) { const t = readFileSync(new URL(f, JS), 'utf8'); if (f !== 'store.js') assert.ok(!/localStorage|indexedDB/.test(t), `${f} touches the storage`); if (f !== 'keep.js') { assert.ok(!/['"`]pip-and-pom-(save|extras|earned|milestones|beaten|times)/.test(t), `${f} knows the name of a saved game`); assert.ok(!/\.(outfits|spells|weapons)\.push\(/.test(t), `${f} gives something without give()`); assert.ok(!/\bs\.pet = true/.test(t) || ['mask.js', 'game.js'].includes(f), `${f} gives a pet without give()`); } }
});
