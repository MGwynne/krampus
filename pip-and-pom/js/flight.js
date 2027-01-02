// ---------------------------------------------------------------------------
// flight.js: how a rocket really flies. No drawing in here: rocket.js does that, and tests/pippom-rocket.test.mjs tries thousands of them.
// Everything is in tonnes, kilonewtons, metres and seconds, and the numbers are close to real ones:
//
//   push must be more than weight      weight = mass * 9.8. If not, it stands there and burns its fuel
//   how fast it can get                engine speed * ln(full / empty), for every stage, added up. This is the rocket equation (1903)
//   stages                             an empty tank is dead weight. Drop it, and the next engine has less to push
//   not falling over                   the wind pushes at one point, the weight sits at another. The wind's point must be BELOW it
//   staying up there                   space is 100 km up, and things still fall down from there. In orbit you go sideways so fast
//                                      (7.8 km every second) that the Earth curves away under you
// ---------------------------------------------------------------------------
export const G = 9.81, EARTH = 6371000, SPACE = 100000, ORBIT = 7800, AWAY = 10900, FUEL = 10, TANK = 0.6;
export const ENGINES = {
  pop: { name: 'Popper', text: 'Small and light', push: 200, mass: 0.5, fast: 2800 },
  roar: { name: 'Roarer', text: 'A good strong push', push: 520, mass: 2, fast: 2900 },
  thunder: { name: 'Thunder', text: 'HUGE push, but heavy', push: 1200, mass: 5, fast: 2900 },
  whisper: { name: 'Whisper', text: 'Hardly uses any fuel. Only good high up, where the air is thin', push: 150, mass: 0.5, fast: 4400, low: 0.4 },
};
// long: how long it is, shape: how wide at each height (0 is the bottom, 1 the tip)
export const NOSES = { curve: { name: 'Curved', text: 'Goes through the air like a fish through water. A bit heavier', drag: 0.18, mass: 0.35, long: 2.5, shape: t => 1 - t * t }, point: { name: 'Pointy', text: 'Light, and good', drag: 0.25, mass: 0.2, long: 2.1, shape: t => 1 - t }, round: { name: 'Round', text: 'Short and strong', drag: 0.45, mass: 0.2, long: 1, shape: t => Math.sqrt(1 - t * t) }, tower: { name: 'Rescue tower', text: 'A little rocket on top. If things go wrong, it pulls everybody away. Heavy!', drag: 0.35, mass: 0.6, long: 1.2, shape: t => 1 - t * 0.75 }, flat: { name: 'Flat', text: 'Very easy to make', drag: 1.3, mass: 0.1, long: 0.3, shape: () => 1.15 } };
// Who or what sits on top (tonnes)
export const TOPS = { cat: { icon: '🐈', name: 'Cat', mass: 0.6 }, elf: { icon: '🧝', name: 'Elf', mass: 1 }, scope: { icon: '🔭', name: 'Telescope', mass: 2.5 }, sleigh: { icon: '🎁', name: 'All the presents', mass: 5 } };
// wide: from the middle to the outside, tank: how long a tank is, drag: how much air is in the way
export const BODIES = { slim: { name: 'Slim', text: 'Little wind, but very long', wide: 0.8, tank: 2.1, drag: 0.7 }, normal: { name: 'Normal', text: 'In between', wide: 1.1, tank: 1.4, drag: 1 }, fat: { name: 'Fat', text: 'Short, but it pushes a lot of air out of the way', wide: 1.5, tank: 0.95, drag: 1.5 } };
export const MANY = [1, 2, 3, 5], PAINTS = { candy: 'Candy cane', space: 'Black and white', gold: 'Gold', forest: 'Fir tree', night: 'Night sky' };
export const FINS = { none: { name: 'None', lift: 0, drag: 0, mass: 0 }, small: { name: 'Small', lift: 5, drag: 0.04, mass: 0.2 }, big: { name: 'Big', lift: 9, drag: 0.12, mass: 0.7 }, swept: { name: 'Swept back', lift: 7, drag: 0.06, mass: 0.6 }, front: { name: 'Wings higher up', lift: 7, drag: 0.1, mass: 0.6, up: true } };
export const BOOSTERS = { small: { name: 'Small', push: 240, fuel: 6, mass: 0.8, fast: 2650, wide: 0.34, long: 3 }, big: { name: 'Big', push: 450, fuel: 12, mass: 1.6, fast: 2650, wide: 0.48, long: 4.6 } }, MOST = 5;
// The pieces of this rocket. A plan from before there was so much to choose has the ones in the middle
export const body = d => BODIES[d.body] || BODIES.normal, booster = d => BOOSTERS[d.kind] || BOOSTERS.big, motor = s => { const e = ENGINES[s.engine], n = s.n || 1; return { ...e, n, push: e.push * n, mass: e.mass * n }; }, load = d => (TOPS[d.top] || TOPS.elf).mass + NOSES[d.nose].mass;
// Where you can get to. A new part comes with the first three.
export const GOALS = [
  { id: 'ground', icon: '🧱', name: 'The launch pad', at: 0 }, { id: 'roof', icon: '🏠', name: 'Over the roof', at: 10 }, { id: 'clouds', icon: '☁️', name: 'The clouds', at: 2000, gift: 'Boosters, and more engines side by side' },
  { id: 'space', icon: '✨', name: 'Space', at: SPACE, gift: 'A second stage' }, { id: 'orbit', icon: '🛰️', name: 'Round and round the Earth', gift: 'A third stage' }, { id: 'moon', icon: '🌙', name: 'On the way to the Moon' }];
export const allowed = best => ({ boosters: best >= 2 ? 4 : 0, many: best >= 2 ? 5 : 1, stages: best >= 4 ? 3 : best >= 3 ? 2 : 1 });
export const FIRST = () => ({ top: 'elf', nose: 'flat', body: 'normal', fins: 'none', boosters: 0, kind: 'big', paint: 'candy', lean: false, stages: [{ tanks: 3, engine: 'pop', n: 1 }] });       // what stands there the first time. It does not fly: find out why!
export function tidy(d, best = 5) {
  const a = allowed(best), o = d && typeof d === 'object' ? d : {}, n = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v)) || lo)), S = (Array.isArray(o.stages) ? o.stages : []).slice(0, a.stages).map(s => ({ tanks: n(s?.tanks, 1, MOST), engine: Object.hasOwn(ENGINES, s?.engine) ? s.engine : 'pop', n: s?.n <= a.many && MANY.includes(s?.n) ? s.n : 1 })), from = (all, v, or) => (typeof v === 'string' && Object.hasOwn(all, v) ? v : or);
  return { top: from(TOPS, o.top, 'elf'), nose: from(NOSES, o.nose, 'flat'), body: from(BODIES, o.body, 'normal'), fins: from(FINS, o.fins, 'none'), kind: from(BOOSTERS, o.kind, 'big'), paint: from(PAINTS, o.paint, 'candy'), boosters: Math.min(a.boosters, n(o.boosters, 0, 4) & 6), lean: !!o.lean, stages: S.length ? S : FIRST().stages };
}
// What is still on the rocket. left: fuel in each stage (bottom first), side: fuel in each booster (null: dropped), from: the lowest stage still there
export const full = d => ({ from: 0, left: d.stages.map(s => s.tanks * FUEL), side: d.boosters ? booster(d).fuel : null });
export function mass(d, q = full(d)) { let m = load(d); for (let i = q.from; i < d.stages.length; i++) m += q.left[i] + d.stages[i].tanks * TANK + motor(d.stages[i]).mass; if (q.from === 0) m += FINS[d.fins].mass; if (q.side !== null) m += d.boosters * (booster(d).mass + q.side); return m; }
// high: how many metres up. An engine with "low" has only that part of its push down here in the thick air
export const thin = y => 1 - Math.exp(-y / 8000), strength = (e, y) => e.push * (e.low ? e.low + (1 - e.low) * thin(y) : 1);
export const push = (d, q = full(d), high = 0) => (q.left[q.from] > 0 ? strength(motor(d.stages[q.from]), high) : 0) + (q.side > 0 ? d.boosters * booster(d).push : 0);
export const ratio = (d, q, high) => push(d, q, high) / (mass(d, q) * G);
// Lengths, from the bottom up. An engine is 1.2 long, and whoever flies has 1.3, with the nose on top.
export function parts(d, q = full(d)) {
  const L = [], long = body(d).tank; let y = 0, one = 0; for (let i = q.from; i < d.stages.length; i++) { const s = d.stages[i]; L.push({ kind: 'engine', stage: i, y, h: 1.2, m: motor(s).mass }); y += 1.2; for (let k = 0; k < s.tanks; k++) { const f = Math.max(0, Math.min(FUEL, q.left[i] - k * FUEL)); L.push({ kind: 'tank', stage: i, y, h: long, m: TANK + f, full: f / FUEL }); y += long; } if (!i) one = y; } L.push({ kind: 'nose', y, h: 1.3 + NOSES[d.nose].long, m: load(d) });
  if (q.from === 0 && d.fins !== 'none') L.push({ kind: 'fins', y: FINS[d.fins].up ? one - 1.5 : 0, h: 1.4, m: FINS[d.fins].mass }); if (q.side !== null) L.push({ kind: 'booster', y: 0, h: booster(d).long, m: d.boosters * (booster(d).mass + q.side), full: q.side / booster(d).fuel }); return L;
}
// The middle of the weight, and the middle of the wind. steady: how far the wind's one is below. Above zero, it flies like an arrow
export function balance(d, q = full(d)) {
  const L = parts(d, q), all = L.reduce((n, p) => n + p.m, 0), heavy = L.reduce((n, p) => n + p.m * (p.y + p.h / 2), 0) / all, top = Math.max(...L.map(p => p.y + p.h)), W = [[d.nose === 'flat' ? 6 : 2, top - 1.4], [top * 0.12, top / 2], ...L.filter(p => p.kind === 'fins').map(p => [FINS[d.fins].lift, p.y + 0.6]), ...(q.side !== null ? [[d.boosters * 0.6, booster(d).long / 2]] : [])], lift = W.reduce((n, w) => n + w[0], 0), wind = W.reduce((n, w) => n + w[0] * w[1], 0) / lift; return { heavy, wind, top, steady: (heavy - wind) / ((heavy < wind ? 1 : 1.35) * body(d).wide) - (d.fins === 'none' && !q.from && q.side === null ? 0.8 : 0) };      // with nothing at all to hold on to the wind, even a barrel turns over
}
// How fast it could get in all, if nothing pulled or pushed it back (metres a second). One number for each piece of the flight
export function speeds(d) {
  const q = full(d), out = []; if (q.side !== null) { const B = booster(d), e = motor(d.stages[0]), t = B.fuel * B.fast / B.push, burn = Math.min(q.left[0], e.push / e.fast * t), P = e.push * Math.min(1, burn / (e.push / e.fast * t)) + d.boosters * B.push, gas = (burn + d.boosters * B.fuel) / t, a = mass(d, q); q.left[0] -= burn; q.side = 0; out.push(P / gas * Math.log(a / mass(d, q))); q.side = null; }
  for (; q.from < d.stages.length; q.from++) { const a = mass(d, q); q.left[q.from] = 0; out.push(ENGINES[d.stages[q.from].engine].fast * Math.log(a / mass(d, q))); } return out;
}
export const reach = d => speeds(d).reduce((a, b) => a + b, 0);
export const fuelPart = d => (d.stages.reduce((n, s) => n + s.tanks * FUEL, 0) + d.boosters * booster(d).fuel) / mass(d);
const air = y => (y > 140000 ? 0 : 1.225 * Math.exp(-y / 8000)), clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class Flight {
  constructor(d, { auto = false, rand = Math.random } = {}) { Object.assign(this, { d, q: full(d), auto, rand, t: 0, x: 0, y: 0, vx: 0, vy: 0, tilt: 0, spin: 0, gust: 0, high: 0, top: 0, squeeze: 0, felt: 1, drag: 0, stuck: 0, empty: 0, orbit: false, moon: false, over: '', log: [[0, 0, 0]], drops: [], start: ratio(d) }); }
  get speed() { return Math.hypot(this.vx, this.vy); }
  get burning() { return push(this.d, this.q) > 0; }
  // Is there something empty to drop? 'side': the boosters, 'stage': the lowest stage
  get canDrop() { const { q, d } = this; return q.side === 0 ? 'side' : q.left[q.from] <= 0 && q.from < d.stages.length - 1 ? 'stage' : ''; }
  drop() { const k = this.canDrop; if (!k) return ''; if (k === 'side') this.q.side = null; else this.q.from++; this.empty = 0; this.drops.push([this.t, k]); return k; }
  // steer: -1 (left) to 1 (right)
  step(dt, steer = 0) {
    if (this.over) return; const { d, q } = this, e = motor(d.stages[q.from]), side = booster(d); this.t += dt; const P = push(d, q, this.y), m = mass(d, q); if (q.left[q.from] > 0) q.left[q.from] = Math.max(0, q.left[q.from] - e.push / e.fast * dt); if (q.side > 0) q.side = Math.max(0, q.side - side.push / side.fast * dt);
    if (this.canDrop && (this.empty += dt) > (this.auto ? 1 : 20)) this.drop();
    const g = G * (EARTH / (EARTH + this.y)) ** 2 - this.vx * this.vx / (EARTH + this.y), v = this.speed, wind = air(this.y) * v * v / 2, drag = wind * (NOSES[d.nose].drag + (q.from ? 0 : FINS[d.fins].drag) + (q.side === null ? 0 : d.boosters * 0.08)) * 4 * body(d).drag / 1000, a = P / m;
    if (this.y <= 0 && P * Math.cos(this.tilt) <= m * G && this.vy <= 0) { this.stuck += dt; this.vy = 0; if (this.stuck > 7 || !P) this.end('heavy'); return; }
    // Which way it points: the wind turns it, the engine can push back a little, and so can you
    const way = v > 8 ? Math.atan2(this.vx, this.vy) : 0, off = Math.atan2(Math.sin(this.tilt - way), Math.cos(this.tilt - way)), w = Math.min(1.6, wind / 18000), B = balance(d, q); let want = 0;
    if (d.lean) { if (this.y < 45000) want = 1.25 * Math.min(1, Math.max(0, this.y - 400) / 45000) ** 0.55; else { const climb = clamp((150000 - this.y) * 0.014, -200, 1300), up = (climb - this.vy) / 9 + g; want = Math.acos(clamp(up / Math.max(a, 0.5), -0.2, 0.96)); } } want += steer * 0.3;
    this.gust += (-this.gust * 0.5 + (this.rand() - 0.5) * 5) * Math.sqrt(dt) * 0.5; const fix = clamp(2 * (want - this.tilt) - 2.4 * this.spin, -1, 1) * (P ? 0.3 : 0.02); this.spin += (fix - w * 1.5 * B.steady * Math.sin(off) + w * this.gust * 0.12 - this.spin * w * 0.7) * dt; this.tilt += this.spin * dt;
    this.vx += (a * Math.sin(this.tilt) - (v ? drag / m * this.vx / v : 0)) * dt; this.vy += (a * Math.cos(this.tilt) - g - (v ? drag / m * this.vy / v : 0)) * dt; this.x += this.vx * dt * EARTH / (EARTH + this.y); this.y += this.vy * dt; this.high = Math.max(this.high, this.y); this.top = Math.max(this.top, v); this.squeeze = Math.max(this.squeeze, a / G); this.drag = drag; this.felt = Math.hypot(a * Math.sin(this.tilt) - (v ? drag / m * this.vx / v : 0), a * Math.cos(this.tilt) - (v ? drag / m * this.vy / v : 0)) / G;
    if (this.t - this.log.at(-1)[0] >= 2) this.log.push([this.t, this.y, v]);
    if (Math.abs(off) > 1.1 && wind > 2500 && this.vy > -5) { this.end('flip'); return; } if (this.y > SPACE && this.vx >= ORBIT) this.orbit = true; if (this.orbit && this.vx >= AWAY) { this.moon = true; this.end('moon'); return; }
    if (this.orbit && !P && !this.canDrop) { this.end('orbit'); return; } if (this.y < 0) { this.y = 0; this.end('down'); return; } if (!P && !this.canDrop && this.vy < -30 && !this.orbit) this.end('down');
  }
  end(how) { this.over = how; this.log.push([this.t, this.y, this.speed]); }
  // How far it got: a number in GOALS
  get goal() { return this.moon ? 5 : this.orbit ? 4 : GOALS.findLastIndex(g => g.at !== undefined && this.high >= g.at); }
}
// What went wrong, and what to think about. Never which part to take.
export function why(f) {
  const { d } = f, r = f.start, T = n => n.toFixed(1); if (f.over === 'moon') return 'You left the Earth! Every stage dropped its empty tanks, so the last little engine had hardly anything left to push.'; if (f.over === 'orbit') return 'You are falling all the time, and you always miss! You go sideways so fast that the Earth curves away under you. To reach the Moon you need about 3 km/s more.';
  if (f.over === 'flip' && FINS[d.fins].up) return 'It turned over! You gave the wind something to push on, but where? Hold an arrow the wrong way round, and throw it.';
  if (f.over === 'heavy') return `It did not move! Push ÷ weight was ${T(r)}. The engine pushes up, the weight pulls down. Which one has to be bigger?`; if (f.over === 'flip' && balance(d).steady > 0.05) return 'It fell over! At the start 🔵 was below 🟡. But the fuel burns away. The tanks get light, the engine at the bottom stays heavy, and so 🟡 sinks lower and lower. It needs more feathers than you would think.'; if (f.over === 'flip') return 'It fell over! The wind pushed the top more than the bottom. An arrow has feathers at the BACK. Look at the two dots on your drawing: 🔵 should be below 🟡.';
  const space = f.high >= SPACE; if (space && !d.lean) return 'You were in SPACE! And then you fell down again. Going up is not enough. To stay, you have to go sideways, very, very fast.'; if (space) return `You were in space, going ${T(f.top / 1000)} km/s. To stay up there you need 7.8 km/s sideways. What is your rocket still carrying when the fuel is gone?`; if (r < 1.25) return `It went up, but so slowly that most of the fuel was only holding it up. Push ÷ weight was ${T(r)}.`;
  if (d.nose === 'flat') return 'Feel the wind when you hold a tray in front of you! Something is pushing a lot of air out of the way.'; return `The fuel was gone at ${T(f.top / 1000)} km/s. ${Math.round(fuelPart(d) * 100)}% of your rocket was fuel. Real rockets: about 90%!`;
}
