// Two robot players for Pip & Pom. They only use what people have: four directions and four buttons.
// They follow the golden arrow, step out of the red shapes, hit what is in front of them, and help each other up.
export function installBots() {
  const g = window.pippom, DIR = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, NAMES = Object.keys(DIR), bots = [{}, {}];
  const inShape = (s, x, z, pad = 0.5) => {
    const dx = x - s.x, dz = z - s.z; if (s.length) { const al = dx * Math.sin(s.angle) + dz * Math.cos(s.angle), ac = dx * Math.cos(s.angle) - dz * Math.sin(s.angle); return al > -pad && al < s.length + pad && Math.abs(ac) < s.width / 2 + pad; }
    return Math.hypot(dx, dz) < s.r + pad;
  };
  const blocksAt = () => (g.puzzle.blocks || []).map(b => ({ x: b.x, z: b.z, r: 0.62 }));
  // How many steps from every tile to the goal?
  const field = (gx, gz) => {
    const w = g.world, H = w.rows, W = w.cols, D = Array.from({ length: H }, () => Array(W).fill(99)), bumps = [...w.bumpers, ...blocksAt()], bump = (c, r) => bumps.some(b => Math.hypot(b.x - c, b.z - r) < b.r + 0.3), todo = [[Math.round(gx), Math.round(gz), 0]]; if (bump(...todo[0])) { const [[c, r]] = todo; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (!w.grid[r + j]?.[c + i] && !bump(c + i, r + j)) todo.push([c + i, r + j, Math.hypot(i, j)]); }
    for (let i = 0; i < todo.length; i++) { const [c, r, d] = todo[i]; if (c < 0 || r < 0 || c >= W || r >= H || D[r][c] <= d || (d && (w.grid[r][c] || bump(c, r)))) continue; D[r][c] = d; todo.push([c + 1, r, d + 1], [c - 1, r, d + 1], [c, r + 1, d + 1], [c, r - 1, d + 1]); }
    return (x, z) => { const c = Math.round(x), r = Math.round(z), d = D[r]?.[c] ?? 99; let best = d >= 99 ? 99 : d + 0.2 * Math.hypot(x - c, z - r); for (const [a, b] of Object.values(DIR)) { const e = D[r + b]?.[c + a] ?? 99; if (e < 99) best = Math.min(best, e + Math.abs(x - c - a) + Math.abs(z - r - b)); } return best; };
  };
  const steer = (p, bot, want) => {
    let best = null, low = 1e9; const bumps = [...g.world.bumpers, ...blocksAt()], now = g.clock;
    for (const dir of [null, ...NAMES]) {
      const [vx, vz] = dir ? DIR[dir] : [0, 0]; let x = p.x, z = p.z, cost = 0, near = 1e9;
      for (let i = 1; i <= 8; i++) {
        const t = i * 0.09, nx = x + vx * 0.38, nz = z + vz * 0.38; if (!g.world.blocked(nx, nz, 0.35) && !bumps.some(b => Math.hypot(b.x - nx, b.z - nz) < b.r + 0.34 && Math.hypot(b.x - nx, b.z - nz) < Math.hypot(b.x - x, b.z - z))) { x = nx; z = nz; }
        for (const d of g.dangers) if (inShape(d.s, x, z)) cost += d.end - now < t + 0.2 ? 14 : 3; for (const s of g.items.shots) if (!s.friendly && Math.hypot(s.x + s.vx * t - x, s.z + s.vz * t - z) < 0.8) cost += 12;
        const w = want(x, z); near = Math.min(near, w); if (i === 1) cost += w * 1.6; if (i === 8) cost += near;
      }
      if (dir === bot.last) cost -= 0.06; if (cost < low) { low = cost; best = dir; }
    }
    return bot.last = best;
  };
  const press = (i, a) => { g.input.press(i, a); g.input.of(i).release(a); };
  const goTo = (p, bot, x, z) => { const f = field(x, z); return steer(p, bot, (a, b) => f(a, b) * 1.4); };
  const think = i => {
    const p = g.players[i], bot = bots[i], hands = g.input.of(i); hands.release('use'); let dir = null; if (p.down) { hands.held = []; return; }
    const foes = g.enemies.filter(e => e.room === p.room && e.room.awake && e.state !== 'dying'), goal = g.findGoal(p);
    if (goal?.help && Math.hypot(goal.x - p.x, goal.z - p.z) < 1.5 && !p.near) { if (!hands.down('use')) hands.press('use'); dir = null; hands.held = ['use']; return; }
    if (foes.length && !goal?.help) {
      const e = foes.reduce((a, b) => { const s = q => Math.hypot(q.x - p.x, q.z - p.z) + (q.isBoss && foes.length > 1 ? 5 : 0); return s(a) < s(b) ? a : b; }), inHit = Math.hypot(e.x - (p.x + Math.sin(p.angle) * 0.95), e.z - (p.z + Math.cos(p.angle) * 0.95)) < 0.9 + e.radius, safe = !g.dangers.some(d => inShape(d.s, p.x, p.z));
      if (inHit && p.swingWait <= 0) press(i, 'attack'); const spots = Object.values(DIR).map(([a, b]) => [e.x + a * (e.radius + 0.7), e.z + b * (e.radius + 0.7)]).filter(([x, z]) => !g.world.blocked(x, z, 0.35)).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z)).slice(0, 2).map(s => field(...s));
      dir = steer(p, bot, (x, z) => spots.length ? Math.min(...spots.map(f => f(x, z))) : 0); if (safe && !inHit && Math.hypot(e.x - p.x, e.z - p.z) < e.radius + 1.3) { const dx = e.x - p.x, dz = e.z - p.z; dir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'right' : 'left') : (dz > 0 ? 'down' : 'up'); }
      const ahead = (e.x - p.x) * Math.sin(p.angle) + (e.z - p.z) * Math.cos(p.angle) > 0.5 && Math.abs((e.x - p.x) * Math.cos(p.angle) - (e.z - p.z) * Math.sin(p.angle)) < 0.7; if (p.s.item && p.itemWait <= 0 && (p.s.item === 'heart' ? p.s.health < p.maxHealth - 30 : p.s.item === 'shield' ? !safe : ahead)) press(i, 'item');
    } else if (goal) {
      if (goal.door && Math.abs(goal.x - p.x) + Math.abs(goal.z - p.z) < 3 && Math.min(Math.abs(goal.x - p.x), Math.abs(goal.z - p.z)) < 0.9) dir = { e: 'right', w: 'left', n: 'up', s: 'down' }[goal.side];
      else if (goal.block) {
        if (i === 0) { const b = goal.block, s = goal.spot, dx = s.x - b.x, dz = s.z - b.z, flat = Math.abs(dx) > 0.3, k = Math.sign(flat ? dx : dz), at = flat ? { x: b.x - k * 1.25, z: b.z } : { x: b.x, z: b.z - k * 1.25 }, off = flat ? Math.abs(p.z - b.z) : Math.abs(p.x - b.x), behind = flat ? (b.x - p.x) * k : (b.z - p.z) * k; dir = off < 0.45 && behind > 0.5 && behind < 1.8 ? (flat ? (k > 0 ? 'right' : 'left') : (k > 0 ? 'down' : 'up')) : goTo(p, bot, at.x, at.z); }
      } else if (goal.use && p.near && Math.hypot(p.near.x - goal.x, p.near.z - goal.z) < 1.95 && p.near.label(p) !== 'Locked') { if (!(bot.wait > g.clock)) { bot.wait = g.clock + 0.5; press(i, 'use'); } } else dir = goTo(p, bot, goal.x, goal.z);
    }
    // Stuck for three seconds? Do what a person does: try another way for a moment.
    if (foes.length || !bot.spot || Math.hypot(p.x - bot.spot.x, p.z - bot.spot.z) > 0.3) bot.spot = { x: p.x, z: p.z, since: g.clock }; else if (g.clock - bot.spot.since > 3) { bot.nudge = { dir: NAMES[Math.floor(Math.random() * 4)], end: g.clock + 0.5 }; bot.spot = null; }
    if (foes.length || !bot.home || Math.hypot(p.x - bot.home.x, p.z - bot.home.z) > 1.5) bot.home = { x: p.x, z: p.z, since: g.clock }; else if (g.clock - bot.home.since > 9) { bot.nudge = { dir: NAMES[Math.floor(Math.random() * 4)], end: g.clock + 1.2 }; bot.home = null; }      // or going to and fro on the same spot
    if (bot.nudge?.end > g.clock && !foes.length) dir = bot.nudge.dir; if (dir && p.dizzy > 0) dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[dir]; hands.held = dir ? [dir] : []; if (foes.length && p.s.friend && p.friendWait <= 0) press(i, 'friend'); if (p.s.jingle && p.jingleWait <= 0 && foes.filter(e => Math.hypot(e.x - p.x, e.z - p.z) < 3.4).length > (g.boss?.room === p.room ? 0 : 1)) press(i, 'jingle');
  };
  const stats = window.bots = { cards: 0, down: 0, revived: 0, time: 0, only: null };
  stats.play = (seconds, until) => {
    for (let n = 0; n < seconds * 60; n++) {
      for (const i of g.players.keys()) if (g.hud.menus[i]) { g.hud.menus[i].at = Math.floor(Math.random() * g.hud.menus[i].cards.length); stats.cards++; press(i, 'attack'); }
      if (g.desk && !g.desk.over && n % 30 === 0) { const D = g.desk; if (D.page.fire) { D.close(); D.page.fire({ hit: 'tower', far: D.page.q.along, text: '' }, 45, 5, x => x * 0.3); } else D.win('The robot knows!'); }      // a page with a sum on it
      if (g.state === 'playing' && n % 5 === 0) for (const i of g.players.keys()) if (stats.only === null || stats.only === i) think(i); const was = g.players.map(p => p.down), floor = g.floorIndex; g.step(1 / 60); if (g.state === 'playing') stats.time += 1 / 60;
      if (g.floorIndex === floor) g.players.forEach((p, i) => { if (p.down && !was[i]) stats.down++; if (!p.down && was[i] && p.downTime < 25 && g.state === 'playing') stats.revived++; });
      if (until === 'floor' && g.floorIndex !== floor) break; if (g.state === 'victory' || g.open === 'fallen') break;
    }
    return { state: g.state, open: g.open, floor: g.floorIndex + 1, time: Math.round(stats.time), cards: stats.cards, down: stats.down, revived: stats.revived, rooms: g.players.map(p => p.room.id), at: g.players.map(p => [p.x.toFixed(1), p.z.toFixed(1)].join()), hp: g.stats.map(s => Math.round(s.health)), level: g.stats.map(s => s.level), goal: g.goalOf.map(q => q && [q.x, q.z, q.side || '', !!q.use, !!q.block].join()), foes: g.enemies.filter(e => e.room.awake).map(e => `${e.type}:${e.state}:${e.hp}`), solved: g.puzzle.solved, outfits: g.stats.map(s => s.outfits.length - 1) };
  };
}
