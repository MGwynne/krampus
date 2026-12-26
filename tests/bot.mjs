// A robot player. It only uses the same inputs a person has: four directions, sword, item and F.
// It walks towards what it wants, steps out of red warning shapes, and hits what is in front of it.
export function installBot() {
  const k = window.krampus, DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const bot = window.bot = { dangers: [], deaths: 0, log: [] };
  const warn = k.fx.warn.bind(k.fx);
  k.fx.warn = (s, t, c) => { if (c !== 0x5bff9c) bot.dangers.push({ s, end: k.clock + t }); return warn(s, t, c); };
  const inShape = (s, x, z, pad = 0.5) => {
    const dx = x - s.x, dz = z - s.z;
    if (s.length) { const al = dx * Math.sin(s.angle) + dz * Math.cos(s.angle), ac = dx * Math.cos(s.angle) - dz * Math.sin(s.angle); return al > -pad && al < s.length + pad && Math.abs(ac) < s.width / 2 + pad; }
    const d = Math.hypot(dx, dz); if (d > s.r + pad) return false; if (!s.half || d < 0.7) return true;
    let a = Math.atan2(dx, dz) - s.angle; a = Math.atan2(Math.sin(a), Math.cos(a)); return Math.abs(a) < s.half + pad / d;
  };
  // Breadth-first search over the tiles: how many steps from every tile to the goal?
  const field = (gx, gz) => {
    const r = k.room, W = r.W, H = r.H, col = x => Math.round(x + (W - 1) / 2), row = z => Math.round(z + (H - 1) / 2), dist = Array.from({ length: H }, () => Array(W).fill(99));
    const bump = (c, q) => r.bumpers.some(b => Math.hypot(b.x - r.tileX(c), b.z - r.tileZ(q)) < b.r + 0.3), todo = [[col(gx), row(gz), 0]];
    while (todo.length) { const [c, q, d] = todo.shift(); if (c < 0 || q < 0 || c >= W || q >= H || dist[q][c] <= d || (d && (r.solid[q][c] || bump(c, q)))) continue; dist[q][c] = d; todo.push([c + 1, q, d + 1], [c - 1, q, d + 1], [c, q + 1, d + 1], [c, q - 1, d + 1]); }
    return (x, z) => { const c = col(x), q = row(z), d = dist[q]?.[c] ?? 99; let best = d >= 99 ? 99 : d + 0.2 * Math.hypot(x - r.tileX(c), z - r.tileZ(q)); for (const [a, b] of Object.values(DIR)) { const e = dist[q + b]?.[c + a]; if (e < 99) best = Math.min(best, e + Math.abs(x - r.tileX(c + a)) + Math.abs(z - r.tileZ(q + b))); } return best; };
  };
  const steer = (want, radius) => {
    const p = k.player, now = k.clock; bot.dangers = bot.dangers.filter(d => d.end > now - 0.1); for (const h of k.hazards?.hot ?? []) if (!h.seen) { h.seen = true; bot.dangers.push({ s: h.shape, end: now + h.time }); } let best = null, low = 1e9;
    for (const dir of [null, 'up', 'down', 'left', 'right']) {
      const [vx, vz] = dir ? DIR[dir] : [0, 0]; let x = p.x, z = p.z, cost = 0, near = 1e9;
      for (let i = 1; i <= 8; i++) {
        const t = i * 0.09; const nx = x + vx * 0.41, nz = z + vz * 0.41; if (!k.room.blocked(nx, nz, 0.33) && !k.room.bumpers.some(b => Math.hypot(b.x - nx, b.z - nz) < b.r + 0.3 && Math.hypot(b.x - nx, b.z - nz) < Math.hypot(b.x - x, b.z - z))) { x += vx * 0.41; z += vz * 0.41; }
        for (const d of bot.dangers) if (inShape(d.s, x, z)) cost += d.end - now < t + 0.15 ? 14 : 3;
        for (const s of k.items.shots) if (!s.friendly && Math.hypot(s.x + s.vx * t - x, s.z + s.vz * t - z) < 0.85) cost += 12;
        const w = want(x, z); near = Math.min(near, w); if (i === 1) cost += w * 1.6; if (i === 8) cost += near;
      }
      if (dir === bot.lastDir) cost -= 0.05;
      if (cost < low) { low = cost; best = dir; }
    }
    bot.lastDir = best; return best;
  };
  const inHit = (e, a) => Math.hypot(e.x - (k.player.x + Math.sin(a) * 0.95), e.z - (k.player.z + Math.cos(a) * 0.95)) < 0.85 + e.radius;
  const goTo = (x, z) => { const f = field(x, z); return steer((a, b) => f(a, b) * 1.4); };
  const at = (x, z, d) => Math.hypot(k.player.x - x, k.player.z - z) < d;
  // What should I do next on this floor? Returns {x, z, use} in this room, or a door to walk through.
  const plan = () => {
    const rooms = k.floor.rooms, st = k.floorState, pz = st.puzzle, P = k.floor.puzzle, here = k.roomId, mark = c => k.room.mark(c);
    const chestLeft = id => { const c = st.rooms[id]?.chest; return c && !c.open; };
    if (chestLeft(here)) return { ...st.rooms[here].chest, use: true };
    if (here === 'boss') return st.rooms.boss.exit ? { ...st.rooms.boss.exit, use: true } : null;
    if (P.type === 'key' && mark('K') && !pz.hasKey) return { ...mark('K'), use: true };
    if (P.type === 'key' && here === 'hall' && pz.hasKey && !pz.solved) { const d = k.room.doors.s; return { x: d.x, z: d.z - 1, use: true, near: 1.6 }; }
    if (!pz.solved && P.type === 'order' && mark('R')) return { ...mark(String(P.order[pz.done.length])), use: true };
    if (!pz.solved && P.type === 'recipe' && mark('P')) return { ...mark(pz.carrying ? 'P' : '1'), use: true };
    if (!pz.solved && P.type === 'all') { const m = ['1', '2', '3'].map(mark).find(m => m && !pz.done.includes(Number(m.ch))); if (m) return { ...m, use: true }; }
    const queue = [[here, null]], seen = new Set([here]);
    const open = d => !d.lock || pz.solved, todo = id => id !== 'boss' && !st.rooms[id]?.cleared, all = Object.keys(rooms).filter(id => id !== 'boss').every(id => st.rooms[id]?.cleared);
    while (queue.length) { const [id, first] = queue.shift(); if (id !== here && (todo(id) || chestLeft(id) || (all && (pz.solved || P.type !== 'key') && id === 'boss') || (P.type === 'key' && pz.hasKey && !pz.solved && id === 'hall'))) return { door: first }; for (const [dir, d] of Object.entries(rooms[id].doors)) if (open(d) && !seen.has(d.to)) { seen.add(d.to); queue.push([d.to, first || dir]); } }
    return null;
  };
  const think = () => {
    const p = k.player, live = k.enemies.filter(e => e.state !== 'dying'); let dir = null;
    if (live.length) {
      const e = live.reduce((a, b) => { const s = q => Math.hypot(q.x - p.x, q.z - p.z) + (q.isBoss && live.length > 1 ? 5 : 0); return s(a) < s(b) ? a : b; });
      const spots = Object.values(DIR).map(([a, b]) => [e.x + a * (e.radius + 0.75), e.z + b * (e.radius + 0.75)]).filter(([x, z]) => !k.room.blocked(x, z, 0.34)), fs = spots.sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z)).slice(0, 2).map(s => field(...s));
      const safe = !bot.dangers.some(d => inShape(d.s, p.x, p.z) && d.end > k.clock);
      if (inHit(e, p.angle)) { if (p.swingWait <= 0) k.input.press('attack'); k.input.release('attack'); }
      dir = steer((x, z) => (fs.length ? Math.min(...fs.map(f => f(x, z))) : 0), 0);
      if (safe && Math.hypot(e.x - p.x, e.z - p.z) < e.radius + 1.3 && !inHit(e, p.angle)) { const dx = e.x - p.x, dz = e.z - p.z; dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : (dz > 0 ? 'down' : 'up'); }
      if (p.s.jingle && p.jingleWait <= 0 && k.enemies.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < 3.4).length > (k.boss ? 0 : 1)) k.input.press('jingle');
      if (p.s.item && p.itemWait <= 0) { const line = Math.abs((e.x - p.x) * Math.cos(p.angle) - (e.z - p.z) * Math.sin(p.angle)) < 0.7 && (e.x - p.x) * Math.sin(p.angle) + (e.z - p.z) * Math.cos(p.angle) > 0.5; if (p.s.item === 'heart' ? p.s.health < p.s.maxHealth - 30 : p.s.item === 'shield' ? !safe : line && e.state !== 'hidden') k.input.press('item'); }
    } else if (k.room.cleared) {
      const h = k.pickups[0], g = h && p.s.health < p.s.maxHealth ? h : plan();
      if (g?.door) { const d = k.room.doors[g.door]; const v = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[g.door], along = v[0] ? Math.abs(p.z - d.z) : Math.abs(p.x - d.x); dir = Math.hypot(p.x - d.x, p.z - d.z) < 1.9 && along < 1.1 ? { n: 'up', s: 'down', e: 'right', w: 'left' }[g.door] : goTo(d.x - v[0], d.z - v[1]); }
      else if (g) { if (g.use && at(g.x, g.z, g.near || 1.3) && k.near && Math.hypot(k.near.x - g.x, k.near.z - g.z) < 1) { if (!(bot.wait > k.clock)) { bot.wait = k.clock + 0.4; k.input.press('use'); } } else dir = goTo(g.x, g.z); }
    }
    // Not moved for three seconds with nothing to fight? Do what a person does: try another way for a moment.
    if (live.length || !bot.spot || Math.hypot(p.x - bot.spot.x, p.z - bot.spot.z) > 0.3) bot.spot = { x: p.x, z: p.z, since: k.clock };
    else if (k.clock - bot.spot.since > 3) { bot.nudge = { dir: Object.keys(DIR)[Math.floor(Math.random() * 4)], end: k.clock + 0.5 }; bot.spot = null; }
    if (bot.nudge?.end > k.clock && !live.length) dir = bot.nudge.dir;
    k.input.held = dir ? [dir] : [];
  };
  // Play for some seconds; stops early when a menu needs an answer.
  bot.play = seconds => {
    for (let i = 0; i < seconds * 60; i++) {
      if (k.state === 'playing' && i % 4 === 0) think();
      const up = k.player?.rising > 0; k.step(1 / 60); if (up && !(k.player.rising > 0)) bot.santa = (bot.santa || 0) + 1;
      if (['cards', 'gameover', 'victory'].includes(k.state)) break;
    }
    return { state: k.state, floor: k.floorIndex + 1, room: k.roomId, hp: k.stats.health, max: k.stats.maxHealth, level: k.stats.level, time: Math.round(k.stats.time), enemies: k.enemies.map(e => `${e.type}:${e.state}:${e.hp}`), x: k.player.x, z: k.player.z };
  };
}
