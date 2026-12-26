// ---------------------------------------------------------------------------
// custom.js: turns a level from the Workshop into a floor, just like the ones in floors.js.
// The rooms are drawn here, in the same letters. They are never smaller than the rooms in the story.
// ---------------------------------------------------------------------------
import { SIZES, LIMITS, allBosses, allMonsters } from './parts.js';
import { THEMES } from './themes.js';

const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const SHORT = 3;                                   // three rooms across, then down, and back the other way
const place = i => { const down = Math.floor(i / SHORT), k = i % SHORT; return [down % 2 ? SHORT - 1 - k : k, down]; };

// Draw one room. The middle row and the middle column stay clear, because that is where the doors are.
export function drawRoom(W, H, { layout = 'open', amount = 2, boss = false }, seed) {
  const r = random(seed * 7919 + 13), map = Array.from({ length: H }, () => Array(W).fill('.')), cx = (W - 1) / 2, cz = (H - 1) / 2, lane = (c, q) => Math.abs(c - cx) < 2 || Math.abs(q - cz) < 2, round = (c, q) => ((c - cx) / (W / 2)) ** 2 + ((q - cz) / (H / 2)) ** 2;
  const put = (c, q, ch) => { if (map[q]?.[c] !== undefined && '.~'.includes(map[q][c]) && !lane(c, q)) map[q][c] = ch; }, ice = fn => map.forEach((row, q) => row.forEach((ch, c) => { if (ch === '.' && fn(c, q)) row[c] = '~'; }));
  for (const [c, q] of [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]]) put(c, q, 'O');
  if (layout === 'posts') for (let q = 2; q < H - 2; q += 3) for (let c = 3; c < W - 2; c += 4) put(c, q, 'O');
  if (layout === 'walls') for (const q of [Math.round(cz / 2), H - 1 - Math.round(cz / 2)]) for (const at of [Math.round(cx / 2), W - 1 - Math.round(cx / 2)]) for (const k of [-1, 0, 1]) put(at + k, q, 'O');
  if (layout === 'ring') for (let i = 0; i < 12; i++) { const a = (i + 0.5) * Math.PI / 6; put(Math.round(cx + Math.sin(a) * W * 0.32), Math.round(cz + Math.cos(a) * H * 0.31), 'O'); }
  if (layout === 'ice') ice((c, q) => round(c, q) < 0.65); if (layout === 'river') ice((c, q) => Math.abs(q - cz - Math.sin(c * 0.55) * (H * 0.2)) < 1.4 || Math.abs(c - cx - Math.sin(q * 0.7) * 2) < 0.8);
  // Then as many more things as you asked for. First with two tiles between them, and closer together when it gets full. They never touch, so nobody can be shut in.
  let left = amount; for (const gap of [2, 1]) for (let i = 0; i < W * H && left > 0; i++) { const c = Math.floor(r() * W), q = Math.floor(r() * H); if (lane(c, q) || c === 1 || q === 1 || c === W - 2 || q === H - 2 || '.~'.includes(map[q][c]) === false || (boss && round(c, q) < 0.55)) continue; let free = true; for (let b = -gap; b <= gap; b++) for (let a = -gap; a <= gap; a++) if ('oO'.includes(map[q + b]?.[c + a] ?? '.')) free = false; if (free) { put(c, q, r() < 0.45 ? 'o' : 'O'); left--; } }
  for (let i = 0; i < W * H / 40; i++) { const c = 1 + Math.floor(r() * (W - 2)), q = 1 + Math.floor(r() * (H - 2)); if (map[q][c] === '.') put(c, q, ','); }
  return map;
}

const NEXT = { e: 'w', w: 'e', s: 'n' };
export function makeFloor(level, designs) {
  const [W, H] = SIZES[level.size].at, cx = (W - 1) / 2, cz = (H - 1) / 2, find = (L, id) => L.find(q => q.id === id) || L[0], boss = find(allBosses(designs), level.boss), rooms = {}, doors = [];
  const list = [{ id: 'start', amount: 3 }, ...level.rooms.map((r, i) => ({ ...r, id: 'room' + (i + 1) })), { ...level.bossRoom, id: 'boss', boss: true }];
  list.forEach((q, i) => {
    const map = drawRoom(W, H, q, i + 1); if (i === 0) map[cz][Math.max(2, cx - 4)] = '@'; if (q.boss) map[cz][cx] = 'X'; else if (i) map[cz][cx] = 'k';
    if (i && LOOTED(q.chest)) { const [c, r] = [[W - 3, 2], [2, 2], [W - 3, H - 3], [2, H - 3]][i % 4]; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if ('oO'.includes(map[r + b][c + a])) map[r + b][c + a] = '.'; map[r][c] = 'h'; }
    const all = Object.entries(q.monsters || {}).flatMap(([id, n]) => { const d = allMonsters(designs).find(m => m.id === id); return d ? Array(n).fill(d) : []; }).slice(0, LIMITS.inRoom), [a, b] = [place(i - 1), place(i)], side = b[1] > a[1] ? 's' : b[0] > a[0] ? 'e' : 'w';
    rooms[q.id] = { at: b, boss: q.boss, map: map.map(row => row.join('')), look: q.look, things: q.things, chest: q.chest, prize: q.prize, monsters: all, seed: i + 1, enter: i ? NEXT[side] : '' }; if (i) doors.push([list[i - 1].id, side, q.id, ...(q.boss ? ['lock'] : [])]);
  });
  const helpers = allMonsters(designs).filter(m => level.rooms.some(r => r.monsters[m.id] > 0));
  return { mine: true, name: level.name, theme: level.theme, dark: !!THEMES[level.theme].dark, size: [W, H], boss, bossLine: 'The final boss!', helpers: helpers.length ? helpers : designs.monsters.slice(0, 1), minions: {}, danger: level.danger, intro: `Beat every room, then find ${boss.name}!`, rooms, doors };
}
const LOOTED = chest => chest && chest !== 'none';
// Where do the monsters stand at the beginning? Spread out, and not next to the door you come in by.
export function spots(world, room, count, { seed, enter }) {
  const from = { x: enter === 'w' ? room.x0 : enter === 'e' ? room.x1 : room.x, z: enter === 'n' ? room.z0 : room.z }, all = [], r = random(count * 31 + seed * 977 + 1); for (let z = room.z0 + 1; z < room.z1; z++) for (let x = room.x0 + 1; x < room.x1; x++) if (!world.blocked(x, z, 0.6) && Math.hypot(x - from.x, z - from.z) > 4.5 && !room.marks.some(m => m.ch === 'h' && Math.hypot(m.x - x, m.z - z) < 1.3)) all.push({ x, z });
  const out = []; for (let i = 0; i < count && all.length; i++) { let best = null, far = -1; for (let k = 0; k < 6; k++) { const s = all[Math.floor(r() * all.length)], d = Math.min(9, ...out.map(o => Math.hypot(o.x - s.x, o.z - s.z))); if (d > far) { far = d; best = s; } } out.push(best); } return out;
}
// Just one room of a level, to look at in the Workshop. It is exactly the room you will play in.
export const oneRoom = (level, designs, id) => { const f = makeFloor(level, designs), room = f.rooms[id]; return { floor: { ...f, only: true, rooms: { [id]: { ...room, at: [0, 0] } }, doors: [] }, room, seed: 11 + Object.keys(f.rooms).indexOf(id) }; };
// A level has no puzzle, so this one is already solved: every door opens when its room is clear.
export const noPuzzle = { solved: true, update() {}, icons: () => '', next: () => null };
