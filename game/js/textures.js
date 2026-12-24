// ---------------------------------------------------------------------------
// textures.js: paints floors and walls onto canvases, so there are no image files.
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';

const PX = 96;                                   // pixels per tile
const css = (c, a = 1) => `rgba(${c >> 16 & 255},${c >> 8 & 255},${c & 255},${a})`;
const shade = (c, k) => { const f = v => Math.max(0, Math.min(255, Math.round(v * k))); return f(c >> 16 & 255) << 16 | f(c >> 8 & 255) << 8 | f(c & 255); };
function dice(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 16807 + 11) % 2147483647; return (s & 0xfffffff) / 0x10000000; }; }

function plate(x, X, Y, w, h, c, r, round = 9) {        // one raised stone or tile
  x.fillStyle = css(shade(c, 0.72)); x.beginPath(); x.roundRect(X, Y, w, h, round); x.fill();
  x.fillStyle = css(shade(c, 1.12)); x.beginPath(); x.roundRect(X, Y, w - 2, h - 4, round); x.fill();
  x.fillStyle = css(c); x.beginPath(); x.roundRect(X + 3, Y + 3, w - 7, h - 9, round * 0.8); x.fill();
  for (let i = 0; i < w * h / 380; i++) { x.fillStyle = css(shade(c, r() < 0.5 ? 0.86 : 1.12), 0.55); x.beginPath(); x.arc(X + 6 + r() * (w - 12), Y + 6 + r() * (h - 14), 0.7 + r() * 1.8, 0, 7); x.fill(); }
}
function crack(x, X, Y, len, r, color) {
  x.strokeStyle = color; x.lineWidth = 1.8; x.lineCap = 'round'; x.beginPath(); x.moveTo(X, Y); let a = r() * 6.28;
  for (let i = 0; i < 4; i++) { a += (r() - 0.5) * 1.4; X += Math.cos(a) * len / 4; Y += Math.sin(a) * len / 4; x.lineTo(X, Y); } x.stroke();
}
const PAINT = {
  stone(x, X, Y, S, c, r, t) {
    if (r() < 0.25) { plate(x, X + 2, Y + 2, S - 4, S / 2 - 4, c, r); plate(x, X + 2, Y + S / 2 + 2, S - 4, S / 2 - 4, shade(c, 0.96), r); } else plate(x, X + 2, Y + 2, S - 4, S - 4, c, r);
    if (r() < 0.28) crack(x, X + S * (0.3 + r() * 0.4), Y + S * (0.3 + r() * 0.4), S * 0.45, r, css(shade(c, 0.6), 0.8));
    if (t.moss && r() < 0.35) for (let i = 0; i < 16; i++) { x.fillStyle = css(shade(t.moss, 0.8 + r() * 0.5), 0.75); x.beginPath(); x.arc(X + r() * S * 0.4, Y + S - r() * r() * S * 0.4, 2 + r() * 4, 0, 7); x.fill(); }
    if (t.frost && r() < 0.4) { const gx = X + r() * S, gy = Y + r() * S, g = x.createRadialGradient(gx, gy, 0, gx, gy, S * 0.6); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(X, Y, S, S); }
  },
  wood(x, X, Y, S, c, r) {
    for (let i = 0; i < 3; i++) {
      const y = Y + i * S / 3, h = S / 3, k = shade(c, 0.9 + r() * 0.2);
      x.fillStyle = css(shade(k, 0.62)); x.fillRect(X, y, S, h); x.fillStyle = css(k); x.fillRect(X, y + 1.5, S, h - 3.5); x.fillStyle = css(shade(k, 1.14), 0.7); x.fillRect(X, y + 1.5, S, 2);
      x.strokeStyle = css(shade(k, 0.78), 0.7); x.lineWidth = 1.3;
      for (let j = 0; j < 3; j++) { const gy = y + 7 + j * (h - 10) / 3; x.beginPath(); x.moveTo(X, gy); x.bezierCurveTo(X + S * 0.3, gy + r() * 5 - 2, X + S * 0.6, gy - r() * 5 + 2, X + S, gy); x.stroke(); }
      if (r() < 0.16) { x.beginPath(); x.ellipse(X + S * (0.2 + r() * 0.6), y + h / 2, 6, 3.6, 0, 0, 7); x.fillStyle = css(shade(k, 0.6)); x.fill(); x.stroke(); }
      if (r() < 0.34) { const jx = X + S * (0.1 + r() * 0.8); x.fillStyle = css(shade(k, 0.55)); x.fillRect(jx, y, 2.5, h); for (const s of [-7, 9]) { x.beginPath(); x.arc(jx + s, y + h / 2, 1.8, 0, 7); x.fill(); } }
    }
  },
  tile(x, X, Y, S, c, r) {
    plate(x, X + 1.5, Y + 1.5, S - 3, S - 3, c, r, 6);
    x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 3; x.lineCap = 'round'; x.beginPath(); x.moveTo(X + 12, Y + 24); x.lineTo(X + 24, Y + 12); x.stroke();
    x.fillStyle = css(shade(c, 0.86)); x.save(); x.translate(X + S / 2, Y + S / 2); x.rotate(Math.PI / 4); x.fillRect(-8, -8, 16, 16); x.restore();
  },
  ice(x, X, Y, S, c, r, t) {
    PAINT.stone(x, X, Y, S, c, r, { frost: true });
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; for (let i = 0; i < 2; i++) { const a = X + r() * S * 0.6, b = Y + r() * S * 0.8; x.beginPath(); x.moveTo(a, b); x.lineTo(a + S * 0.3, b - S * 0.16); x.stroke(); }
    if (r() < 0.12) { x.save(); x.translate(X + S / 2, Y + S / 2); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2.4; for (let i = 0; i < 6; i++) { x.rotate(Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -S * 0.3); x.moveTo(-6, -S * 0.25); x.lineTo(0, -S * 0.18); x.lineTo(6, -S * 0.25); x.stroke(); } x.restore(); }
  },
};

const done = (c, repeat) => {
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
};

// The whole floor of a room as one picture.
export function paintFloor(theme, W, H, seed, isDoor, boss) {
  const c = document.createElement('canvas'); c.width = W * PX; c.height = H * PX;
  const x = c.getContext('2d'), r = dice(seed + 1);
  x.fillStyle = css(theme.grout); x.fillRect(0, 0, c.width, c.height);
  for (let row = 0; row < H; row++) for (let col = 0; col < W; col++) {
    const list = theme.floor, color = theme.paint === 'tile' ? list[(row + col) % 2] : list[Math.floor(r() * list.length)];
    PAINT[theme.paint](x, col * PX, row * PX, PX, color, r, theme);
    if (isDoor(col, row)) { x.fillStyle = css(theme.rug, 0.45); x.fillRect(col * PX, row * PX, PX, PX); }
  }
  if (boss) medallion(x, c.width / 2, c.height / 2, PX * 4.1, theme);
  // soft shadow where the floor meets the walls
  for (const [x0, y0, x1, y1] of [[0, PX, 0, PX * 1.9], [0, c.height - PX, 0, c.height - PX * 1.6], [PX, 0, PX * 1.7, 0], [c.width - PX, 0, c.width - PX * 1.7, 0]]) {
    const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(10,8,30,.42)'); g.addColorStop(1, 'rgba(10,8,30,0)'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  }
  return done(c);
}
function medallion(x, X, Y, R, theme) {           // the boss arena: a woven rug with a snowflake star
  const ring = (r, c, a = 1) => { x.fillStyle = css(c, a); x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
  ring(R + 8, 0x140a14, 0.35); ring(R, theme.rug); ring(R * 0.94, 0xffc93c); ring(R * 0.91, shade(theme.rug, 0.72)); ring(R * 0.7, 0xffc93c); ring(R * 0.675, theme.rug);
  x.save(); x.translate(X, Y);
  for (let i = 0; i < 24; i++) { x.rotate(Math.PI / 12); x.fillStyle = i % 2 ? '#fff6e8' : css(0xffc93c); x.beginPath(); x.moveTo(0, -R * 0.89); x.lineTo(R * 0.05, -R * 0.805); x.lineTo(0, -R * 0.72); x.lineTo(-R * 0.05, -R * 0.805); x.fill(); }
  for (let i = 0; i < 8; i++) { x.rotate(Math.PI / 4); x.fillStyle = i % 2 ? css(0xffc93c, 0.95) : '#fff6e8'; const L = i % 2 ? 0.44 : 0.62; x.beginPath(); x.moveTo(0, -R * L); x.lineTo(R * 0.085, -R * 0.16); x.lineTo(0, 0); x.lineTo(-R * 0.085, -R * 0.16); x.fill(); }
  x.restore(); ring(R * 0.11, theme.rug); ring(R * 0.07, 0xffc93c);
  x.globalAlpha = 0.07; x.strokeStyle = '#000'; x.lineWidth = 1.5; for (let i = -R; i < R; i += 6) { const w = Math.sqrt(R * R - i * i); x.beginPath(); x.moveTo(X - w, Y + i); x.lineTo(X + w, Y + i); x.stroke(); } x.globalAlpha = 1;
}

// A repeating 2 x 2 tile picture for the walls.
const walls = new Map();
export function wallMaterial(theme) {
  if (walls.has(theme)) return walls.get(theme);
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), r = dice(77), list = theme.wall;
  x.fillStyle = css(shade(list[0], 0.55)); x.fillRect(0, 0, S, S);
  if (theme.paint === 'wood') for (let i = 0; i < 8; i++) {           // upright planks
    const k = shade(list[i % list.length], 0.92 + r() * 0.16), X = i * 32; x.fillStyle = css(k); x.fillRect(X + 1.5, 0, 29, S); x.fillStyle = css(shade(k, 1.18), 0.6); x.fillRect(X + 1.5, 0, 3, S);
    x.strokeStyle = css(shade(k, 0.78), 0.7); for (let j = 0; j < 3; j++) { x.beginPath(); x.moveTo(X + 9 + j * 7, 0); x.bezierCurveTo(X + 6 + j * 7 + r() * 6, 90, X + 6 + j * 7 + r() * 6, 170, X + 9 + j * 7, S); x.stroke(); }
  } else {
    const rows = theme.paint === 'tile' ? 8 : 4, h = S / rows, w = rows === 8 ? 64 : 128;      // bricks or big stone blocks
    for (let i = 0; i < rows; i++) for (let X = i % 2 ? -w / 2 : 0; X < S; X += w) { const q = dice(i * 9 + (X + S) % S); plate(x, X + 2, i * h + 2, w - 4, h - 4, list[Math.floor(q() * list.length)], q, 6); }
  }
  const m = new T.MeshLambertMaterial({ map: done(c, true) });
  walls.set(theme, m);
  return m;
}
