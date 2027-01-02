// ---------------------------------------------------------------------------
// dials.js: the numbers and graphs you can bring up while your rocket flies (rocket.js).
// It is one picture, drawn again a few times a second. On a page it lies on top, in a headset it hangs in the air.
// ---------------------------------------------------------------------------
import { GOALS, ORBIT, SPACE, booster, mass, push } from './flight.js';

const INK = '#eef1ff', SOFT = '#aab2dc', LINE = '#39407a', HEIGHT = '#c98500', SPEED = '#3987e5', SQUEEZE = '#d55181', one = n => n.toFixed(1);
const metres = m => (m < 1000 ? `${Math.round(m)} m` : m < 20000 ? `${one(m / 1000)} km` : `${Math.round(m / 1000).toLocaleString('en')} km`), fast = v => (Math.abs(v) < 1000 ? `${Math.round(v)} m/s` : `${one(v / 1000)} km/s`), clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
// The next round number: 1, 2 or 5 with noughts
export const round = v => { const k = 10 ** Math.floor(Math.log10(Math.max(v, 1e-9))); return [1, 2, 5, 10].find(n => n * k >= v * 0.999) * k; };

// Remembers the whole flight, a bit more roughly the longer it takes: [time, height, speed, squeeze]
export class Tape {
  constructor() { this.list = []; this.gap = 0; }
  add(f) { const last = this.list.at(-1); if (last && f.t - last[0] < this.gap) return; this.list.push([f.t, f.y, f.speed, f.felt]); if (this.list.length > 500) { this.list = this.list.filter((_, i) => i % 2 === 0); this.gap = Math.max(0.05, this.gap * 2, f.t / 400); } }
}
// Everything on the panel, as numbers and words. 'moon' and 'orbit' have no height to reach
export function readings(f, warp = 1) {
  const { d, q } = f, high = Math.max(0, f.y), next = GOALS.find(g => g.at !== undefined && f.high < g.at), m = mass(d, q), P = push(d, q, high);
  return {
    time: `T+ ${clock(f.t)}`, warp: warp > 1.5 ? `film ×${Math.round(warp)}` : '', next,
    tiles: [['Height', metres(high)], ['Speed', fast(f.speed)], ['Going up', fast(f.vy)], ['Going sideways', fast(f.vx)], ['Push ÷ weight', P ? one(P / (m * 9.81)) : 'engine off'], ['Rocket weighs', `${one(m)} t`], ['Wind pushes back', `${Math.round(f.drag)}`], ['Squeeze', `${one(f.felt)} ×`]],
    fuel: [...(q.side !== null ? [['Boosters', q.side / booster(d).fuel, true]] : []), ...d.stages.map((s, i) => [`Stage ${i + 1}`, q.left[i] / (s.tanks * 10), i === q.from, i < q.from])],
  };
}

export class Dials {
  constructor() { this.canvas = document.createElement('canvas'); this.canvas.className = 'dials'; this.pen = this.canvas.getContext('2d'); }
  // w and h as you see it, sharp: how many dots for each
  draw(f, tape, warp, w, h, sharp = 1) {
    const c = this.canvas, W = Math.round(w * sharp), H = Math.round(h * sharp); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const p = this.pen; p.setTransform(sharp, 0, 0, sharp, 0, 0); p.clearRect(0, 0, w, h); p.fillStyle = '#12153ae6'; p.beginPath(); p.roundRect(0, 0, w, h, 16); p.fill();
    const R = readings(f, warp), L = [['height', HEIGHT], ['speed', SPEED], ['squeeze', SQUEEZE]], graph = (i, x, y, a, b) => this.graph(f, tape, L[i][0], L[i][1], x, y, a, b), pad = 12;
    if (h > w) {                                                            // a tall one, beside the rocket
      const tiles = 4 * 34, top = 30, side = 104; this.head(R, pad, 8, w - 2 * pad); this.tiles(R.tiles, pad, top, w - 2 * pad, tiles, 2); const y = top + tiles + 4; this.dial(f, w - side / 2 - pad + 6, y + 44, 34); this.fuel(R.fuel, pad, y, w - side - 2 * pad, 90); const at = y + 104, each = (h - at - 6) / 3; for (let i = 0; i < 3; i++) graph(i, pad, at + i * each, w - 2 * pad, each - 6);
    } else if (w > h * 2.6) {                                               // a low one: a phone on its side
      const left = Math.min(330, w * 0.44); this.head(R, pad, 8, left); this.tiles(R.tiles.slice(0, 6), pad, 28, left, h - 32, 3); const x = pad + left + 10, each = (w - x - 4) / 3; for (let i = 0; i < 3; i++) graph(i, x + i * each, 8, each - 10, h - 14);
    } else {                                                                // on top: a phone held upright
      this.head(R, pad, 8, w - 2 * pad); this.tiles(R.tiles.slice(0, 6), pad, 28, w - 2 * pad, 70, 3); const each = (w - 2 * pad + 8) / 3; for (let i = 0; i < 3; i++) graph(i, pad + i * each, 104, each - 8, h - 110);
    }
  }
  say(t, x, y, size, color = INK, align = 'left', bold = true) { const p = this.pen; p.font = `${bold ? 700 : 400} ${size}px Body, sans-serif`; p.fillStyle = color; p.textAlign = align; p.textBaseline = 'alphabetic'; p.fillText(t, x, y); }
  head(R, x, y, w) { this.say(R.time, x, y + 13, 15); this.say(R.warp || (R.next ? `next: ${R.next.icon} ${metres(R.next.at)}` : ''), x + w, y + 13, 12, SOFT, 'right'); }
  tiles(list, x, y, w, h, across) { const a = w / across, b = h / Math.ceil(list.length / across); list.forEach(([name, value], i) => { const X = x + i % across * a, Y = y + Math.floor(i / across) * b; this.say(name, X, Y + 11, Math.min(11, a / 9.2), SOFT, 'left', false); this.say(value, X, Y + 27, 15); }); }
  fuel(list, x, y, w, h) { const p = this.pen, b = Math.min(24, h / list.length); this.say('Fuel', x, y + 11, 11, SOFT, 'left', false); list.forEach(([name, full, now, gone], i) => { const Y = y + 18 + i * (b - 3); this.say(name, x, Y + 11, 11, now ? INK : SOFT, 'left', now); p.fillStyle = LINE; p.beginPath(); p.roundRect(x + 56, Y + 2, w - 60, 9, 4); p.fill(); if (full > 0.01 && !gone) { p.fillStyle = now ? '#ff9a3d' : '#a8683a'; p.beginPath(); p.roundRect(x + 56, Y + 2, Math.max(6, (w - 60) * full), 9, 4); p.fill(); } if (gone) this.say('dropped', x + 60, Y + 11, 10, SOFT, 'left', false); }); }
  // White: where the nose points. Blue: where it is really going
  dial(f, x, y, r) { const p = this.pen, hand = (a, c, w, l) => { const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l; p.strokeStyle = p.fillStyle = c; p.lineWidth = w; p.lineCap = 'round'; p.beginPath(); p.moveTo(x, y); p.lineTo(X, Y); p.stroke(); p.beginPath(); p.arc(X, Y, w * 1.3, 0, 7); p.fill(); }; p.fillStyle = '#1d2250'; p.beginPath(); p.arc(x, y, r, 0, 7); p.fill(); p.strokeStyle = LINE; p.lineWidth = 1.5; p.stroke(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, k = i % 3 ? 0.9 : 0.8; p.beginPath(); p.moveTo(x + Math.sin(a) * r * k, y - Math.cos(a) * r * k); p.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); p.stroke(); } if (f.speed > 8) hand(Math.atan2(f.vx, f.vy), SPEED, 5, r * 0.72); hand(f.tilt, INK, 2.5, r * 0.72); p.fillStyle = INK; p.beginPath(); p.arc(x - 38, y + r + 14, 3.5, 0, 7); p.fill(); this.say('nose', x - 31, y + r + 18, 11, SOFT, 'left', false); p.fillStyle = SPEED; p.beginPath(); p.arc(x + 4, y + r + 14, 3.5, 0, 7); p.fill(); this.say('flying', x + 11, y + r + 18, 11, SOFT, 'left', false); }
  // One line, from the launch until now. The thin lines across are where you dropped something
  graph(f, tape, what, color, x, y, w, h) {
    const p = this.pen, k = { height: 1, speed: 2, squeeze: 3 }[what], show = { height: metres, speed: fast, squeeze: v => `${one(v)} ×` }[what], list = [...tape.list, [f.t, Math.max(0, f.y), f.speed, f.felt]], most = Math.max({ height: 20, speed: 20, squeeze: 2 }[what], ...list.map(q => q[k])), marks = { height: GOALS.filter(g => g.at > 0).map(g => [g.at, g.icon]), speed: [[ORBIT, '🛰️']], squeeze: [[1, 'at home']] }[what].filter(([v]) => v <= most * 1.5 && v >= most * 0.16), top = round(Math.max(most * 1.04, ...marks.map(m => m[0]))), long = Math.max(10, f.t), y0 = y + 20, b = h - 24, X = t => x + t / long * (w - 6), Y = v => y0 + b - Math.max(0, v) / top * b;
    this.say({ height: 'Height', speed: 'Speed', squeeze: 'Squeeze' }[what], x, y + 12, 12); if (w > 130) this.say(show(list.at(-1)[k]), x + w, y + 12, 12, INK, 'right');
    p.lineWidth = 1; p.strokeStyle = LINE; for (const v of [0, 0.5, 1]) { p.beginPath(); p.moveTo(x, y0 + b * v); p.lineTo(x + w, y0 + b * v); p.stroke(); } if (b > 24) this.say(show(top), x + 2, y0 + 10, 10, SOFT, 'left', false);
    p.setLineDash([2, 3]); p.strokeStyle = SOFT; for (const [t] of f.drops) { p.beginPath(); p.moveTo(X(t), y0); p.lineTo(X(t), y0 + b); p.stroke(); } p.setLineDash([6, 4]); for (const [v, icon] of marks) { p.beginPath(); p.moveTo(x, Y(v)); p.lineTo(x + w, Y(v)); p.stroke(); this.say(icon, x + w, Math.max(y0 + 10, Y(v) - 3), 11, SOFT, 'right', false); } p.setLineDash([]);
    p.beginPath(); list.forEach((q, i) => (i ? p.lineTo(X(q[0]), Y(q[k])) : p.moveTo(X(q[0]), Y(q[k])))); p.strokeStyle = color; p.lineWidth = 2; p.lineJoin = p.lineCap = 'round'; p.stroke(); const e = list.at(-1); p.beginPath(); p.arc(X(e[0]), Y(e[k]), 4, 0, 7); p.fillStyle = color; p.fill(); p.strokeStyle = '#12153a'; p.lineWidth = 2; p.stroke();
  }
}
