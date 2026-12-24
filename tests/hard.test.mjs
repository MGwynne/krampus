// Hard mode: more creatures, and each kind's clever trick (which must always warn first).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { launch, open, step, get, quiet } from './helpers.mjs';
let browser, page;
before(async () => { browser = await launch(); page = await open(browser); });
after(async () => { assert.deepEqual(page.errors, []); await browser.close(); });
const go = async (floor, room, mode) => { await get(page, (k, a) => { k.hud.open(null); k.jump(a[0], a[1], null, a[2]); }, [floor, room, mode]); await step(page, 0.7); };
// One creature and an elf who cannot be hurt; counts what the creature does for some seconds.
const watch = async (mode, type, { x = 1.2, moving = false, seconds = 6 } = {}) => {
  await go(1, null, mode); await quiet(page);
  return get(page, (k, a) => {
    const p = k.player, warns = [], states = [], w = k.fx.warn; Object.assign(p, { x: 0, z: 0, angle: Math.PI / 2 });
    k.fx.warn = function (s, ...r) { warns.push({ ...s }); return w.call(this, s, ...r); };
    const e = k.addEnemy(a.type, a.x, 0); e.x = a.x; e.z = 0; e.set('approach'); e.wait = 0;
    for (let i = 0; i < a.seconds * 60; i++) { Object.assign(p, { x: 0, z: 0, hurtWait: 9, angle: Math.PI / 2 }); if (a.moving) k.input.held = ['right']; k.step(1 / 60); if (states.at(-1) !== e.state) states.push(e.state); }
    delete k.fx.warn; k.input.held = []; return { warns, states: states.join(' ') };
  }, { type, x, moving, seconds });
};

test('Hard adds two creatures to every fighting room, all standing somewhere they can be reached', async () => {
  const r = await page.evaluate(async () => {
    const { FLOORS } = await import('/js/floors.js'), k = window.krampus, out = [];
    FLOORS.forEach((f, i) => { for (const id in f.rooms) { if (f.rooms[id].boss) continue; const n = {};
      for (const mode of ['normal', 'hard']) {
        k.jump(i + 1, id, null, mode); for (let s = 0; s < 42; s++) k.step(1 / 60);
        if (k.roomId !== id) k.enterRoom(id, null); n[mode] = k.enemies.length;
        const R = k.room, seen = new Set(), todo = [[Math.round(k.player.x + (R.W - 1) / 2), Math.round(k.player.z + (R.H - 1) / 2)]];
        while (todo.length) { const [c, q] = todo.pop(), key = `${c},${q}`; if (seen.has(key) || c < 0 || q < 0 || c >= R.W || q >= R.H || R.solid[q][c]) continue; seen.add(key); todo.push([c + 1, q], [c - 1, q], [c, q + 1], [c, q - 1]); }
        n[mode + 'Lost'] = k.enemies.filter(e => !seen.has(`${Math.round(e.x + (R.W - 1) / 2)},${Math.round(e.z + (R.H - 1) / 2)}`)).length;
      } out.push({ room: `${i + 1} ${id}`, ...n }); } });
    return out;
  });
  assert.ok(r.some(q => q.normal > 0));
  for (const q of r) { assert.equal(q.hard, q.normal + Math.min(2, q.normal), JSON.stringify(q)); assert.equal(q.hardLost, 0, JSON.stringify(q)); }
});
for (const type of ['grunt', 'nutcracker', 'pudding']) test(`a clever ${type} swings twice, with a warning each time`, async () => {
  const hard = await watch('hard', type), normal = await watch('normal', type);
  assert.match(hard.states, /windup rest/); assert.doesNotMatch(normal.states, /windup windup/);
  const swings = r => r.warns.length / r.states.split(' ').filter(s => s === 'windup').length;
  assert.ok(swings(hard) > 1.5, `hard ${swings(hard)}`); assert.equal(swings(normal), 1);
});
test('a clever turkey charges twice before it gets dizzy', async () => {
  assert.match((await watch('hard', 'turkey', { x: 3, seconds: 9 })).states, /attack approach windup attack rest/); assert.doesNotMatch((await watch('normal', 'turkey', { x: 3, seconds: 9 })).states, /attack approach/);
});
test('a clever pie sprite also aims ahead of a running elf, but not a still one', async () => {
  const far = r => r.warns.filter(w => w.x > 3).length;
  assert.ok(far(await watch('hard', 'sprite', { x: 5, moving: true })) > 0); assert.equal(far(await watch('hard', 'sprite', { x: 5 })), 0); assert.equal(far(await watch('normal', 'sprite', { x: 5, moving: true })), 0);
});
test('a clever gremlin leaps ahead of a running elf', async () => {
  const furthest = r => Math.max(...r.warns.map(w => w.x));
  assert.ok(furthest(await watch('hard', 'gremlin', { x: -2, moving: true })) > 1); assert.ok(furthest(await watch('normal', 'gremlin', { x: -2, moving: true })) < 0.5);
});
test('bosses call for help once at half health on Hard, and never on Normal', async () => {
  for (const [floor, helper] of [[1, 'grunt'], [3, 'sprite'], [4, 'sprite'], [5, 'sproutling']]) for (const mode of ['normal', 'hard']) {
    await go(floor, 'boss', mode); const r = await get(page, k => { const b = k.boss; b.set('fight'); b.hurt(b.maxHp / 2 + 1, 'magic', 0, 0); b.invincible = false; b.hurt(1, 'magic', 0, 0); return k.enemies.filter(e => !e.isBoss).map(e => e.type); });
    assert.deepEqual(r, mode === 'hard' ? [helper, helper] : []);
  }
});
