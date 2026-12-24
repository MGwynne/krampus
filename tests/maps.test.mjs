// Checks the room maps without a browser: sizes, doors, and that everything can be reached.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOORS } from '../game/js/floors.js';

const BACK = { n: 's', s: 'n', e: 'w', w: 'e' };
const doorTiles = (map, dir) => { const W = map[0].length, H = map.length, c = (W - 1) / 2, r = (H - 1) / 2; return { n: [c, 0], s: [c, H - 1], e: [W - 1, r], w: [0, r] }[dir]; };

FLOORS.forEach((floor, i) => {
  const rooms = Object.entries(floor.rooms);
  test(`floor ${i + 1}: 4 to 6 rooms, one boss room, doors match up`, () => {
    assert.ok(rooms.length >= 4 && rooms.length <= 6);
    assert.equal(rooms.filter(([, r]) => r.boss).length, 1);
    for (const [id, r] of rooms) for (const [dir, d] of Object.entries(r.doors)) assert.equal(floor.rooms[d.to].doors[BACK[dir]]?.to, id, `${id} -${dir}-> ${d.to}`);
  });
  for (const [id, room] of rooms) test(`floor ${i + 1} ${id}: right shape, and every important spot can be reached`, () => {
    const { map } = room, W = map[0].length, H = map.length;
    assert.deepEqual([W, H], room.boss ? [21, 13] : [17, 11]);
    map.forEach(r => assert.equal(r.length, W, r));
    const solid = (c, r) => '#oOqxRPCK123'.includes(map[r]?.[c] ?? '#');
    const [dc, dr] = doorTiles(map, Object.keys(room.doors)[0]);
    const seen = new Set(), todo = [[Math.min(W - 2, Math.max(1, dc)), Math.min(H - 2, Math.max(1, dr))]];
    while (todo.length) { const [c, r] = todo.pop(), k = `${c},${r}`; if (seen.has(k) || solid(c, r)) continue; seen.add(k); todo.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]); }
    const near = (c, r) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => seen.has(`${c + a},${r + b}`));
    map.forEach((row, r) => [...row].forEach((ch, c) => { if (/[gsnptbXCKP123@c]/.test(ch)) assert.ok(near(c, r), `${ch} at ${c},${r} cannot be reached`); }));
    for (const dir of Object.keys(room.doors)) { const [c, r] = doorTiles(map, dir); assert.ok(near(c, r), `door ${dir} is blocked`); }
  });
});
test('each puzzle has its pieces somewhere on its floor', () => {
  const has = (f, ch) => Object.values(f.rooms).some(r => r.map.some(row => row.includes(ch)));
  for (const f of FLOORS) for (const ch of { key: 'K', order: '123R', recipe: '123P', all: '123' }[f.puzzle.type]) assert.ok(has(f, ch), `${f.name} needs ${ch}`);
});
