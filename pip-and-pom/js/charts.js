// ---------------------------------------------------------------------------
// charts.js: draws charts, with nothing but SVG. Each one gets its width and its numbers, and gives back a picture:
//   hbars  columns  lines  scatter  radar  segments  grid  clock (the week)  calendar  floorMap  fight  gauge
// Point at anything (or tap it) and a little label tells you more. The three colours next to each other were tested, so that
// people who see colours differently can tell them apart too. Red and blue are only for the corners of the ring.
// ---------------------------------------------------------------------------
export const BLUE = '#257de0', ORANGE = '#f47230', GREEN = '#00b894', RED = '#ec4647', GREY = '#a9a3bd', INK = '#2b2350', SOFT = '#5f5878', LINE = '#e6e2f0';
export const RAMP = ['#cce3fd', '#b6d5f8', '#9dc8f7', '#84b9f3', '#6aabf1', '#519ced', '#338ced', '#257de0', '#2370cd', '#1b64be', '#1757ac', '#0f4a96', '#0e3d7e'];
const NS = 'http://www.w3.org/2000/svg', KINDS = [BLUE, ORANGE, GREEN];
export const el = (tag, o = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(o)) e.setAttribute(k, v); e.append(...kids); return e; };
export const heat = k => RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.floor(k * RAMP.length)))];

// ------------------------------------------------------------- the words ---
export const num = n => (Math.abs(n) >= 10000 ? `${Math.round(n / 1000)}K` : Math.abs(n) < 10 && n % 1 ? n.toFixed(1) : Math.round(n).toLocaleString('en-GB'));
export const pct = n => `${Math.round(n)}%`;
export const clock = s => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
export const long = s => { const m = Math.round(s / 60); return s < 60 ? `${Math.round(s)} s` : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
let ruler; export const wide = (t, size = 13) => { ruler ??= document.createElement('canvas').getContext('2d'); ruler.font = `700 ${size}px Body, sans-serif`; return ruler.measureText(t).width; };
const cut = (t, most, size) => { if (wide(t, size) <= most) return t; let s = [...t]; while (s.length > 1 && wide(s.join('') + '…', size) > most) s.pop(); return s.join('').trimEnd() + '…'; };
const text = (x, y, t, o = {}) => el('text', { x, y, fill: SOFT, 'font-size': 13, ...o }, String(t));
// Round numbers for the side of a chart. For time: round minutes.
function steps(most, n, time) { most = most || 1; const raw = most / n, list = time ? [1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600, 7200, 18000, 36000] : null, p = 10 ** Math.floor(Math.log10(raw)), step = list ? list.find(q => q >= raw) || Math.ceil(raw / 36000) * 36000 : [1, 2, 5, 10].map(q => q * p).find(q => q >= raw * 0.999), out = []; for (let v = 0; v < most + step * 0.999; v += step) out.push(Math.round(v * 1e6) / 1e6); return out; }

// --------------------------------------------------------- the little label ---
let label = null; export const shut = () => { label?.remove(); label = null; };
function show(x, y, lines) {
  if (!label) { label = document.createElement('div'); label.id = 'chart-tip'; label.setAttribute('role', 'status'); document.getElementById('control').append(label); }
  label.replaceChildren(...lines.filter(Boolean).map((t, i) => { const q = document.createElement(i ? 'span' : 'b'); q.textContent = t; return q; })); const w = label.offsetWidth, h = label.offsetHeight; label.style.left = `${Math.max(6, Math.min(innerWidth - w - 6, x - w / 2))}px`; label.style.top = `${y - h - 14 < 6 ? y + 18 : y - h - 14}px`;
}
export function tip(e, lines) {
  const at = () => { const r = e.getBoundingClientRect(); show(r.x + r.width / 2, r.y, lines); }; e.classList.add('mark'); e.setAttribute('aria-label', lines.filter(Boolean).join(', ')); e.setAttribute('role', 'img'); e.setAttribute('tabindex', 0);
  e.addEventListener('pointermove', q => show(q.clientX, q.clientY, lines)); e.addEventListener('pointerdown', q => show(q.clientX, q.clientY, lines)); e.addEventListener('pointerleave', q => { if (q.pointerType === 'mouse') shut(); }); e.addEventListener('focus', at); e.addEventListener('blur', shut); return e;
}
const svg = (w, h, name) => el('svg', { width: w, height: h, viewBox: `0 0 ${w} ${h}`, role: 'group', 'aria-label': name || 'chart' });
// A bar with a round end, that stands square on its line.
const bar = (x, y, w, h, up, fill) => { const r = Math.min(4, up ? h : w, (up ? w : h) / 2); return el('path', { fill, d: up ? `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z` : `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z` }); };
const shape = (kind, x, y, r = 5) => kind === 'cross' ? el('path', { d: `M${x - r + 1},${y - r + 1}L${x + r - 1},${y + r - 1}M${x + r - 1},${y - r + 1}L${x - r + 1},${y + r - 1}`, stroke: SOFT, 'stroke-width': 2.5, 'stroke-linecap': 'round' }) : el('circle', { cx: x, cy: y, r, fill: kind, stroke: '#fff', 'stroke-width': 2 });
export function legend(items) { const d = document.createElement('div'); d.className = 'legend'; d.append(...items.map(([kind, name]) => { const s = document.createElement('span'), p = svg(16, 16, name); p.append(shape(kind, 8, 8)); s.append(p, name); return s; })); return d; }
function side(s, w, ticks, y, fmt, left) { for (const v of ticks) s.append(el('line', { x1: left, x2: w - 8, y1: y(v), y2: y(v), stroke: LINE }), text(left - 7, y(v) + 4, fmt(v), { 'text-anchor': 'end', class: 'tick' })); }
const under = (s, xs, x, h, room) => { let last = -1e9; xs.forEach((t, i) => { const at = x(i), half = wide(t) / 2 + 5; if (at - half < last || at + half > room + 4) return; last = at + half; s.append(text(at, h - 6, t, { 'text-anchor': 'middle', class: 'tick' })); }); };

// --------------------------------------------------------------- the charts ---
// Rows: { name, value, tip, from }. With "from" there are two dots and a line: how it was, and how it is.
export function hbars(w, rows, fmt = num) {
  const H = 32, two = rows.some(r => r.from !== undefined), left = Math.min(w * 0.42, Math.max(...rows.map(r => wide(r.name))) + 14), right = Math.max(...rows.map(r => wide(fmt(r.value)))) + 16, s = svg(w, rows.length * H + 4), most = Math.max(...rows.map(r => Math.max(r.value, r.from || 0)), 1e-9), base = left + (two ? 52 : 0), X = v => base + (w - base - right) * v / most;
  rows.forEach((r, i) => {
    const y = i * H + 7, g = el('g'), c = y + 9; g.append(el('rect', { x: 0, y: y - 7, width: w, height: H, fill: 'transparent' }), text(left - 8, y + 14, cut(r.name, left - 12), { 'text-anchor': 'end', fill: INK }));
    if (two) { const a = X(r.from ?? r.value), b = X(r.value); g.append(el('line', { x1: a, x2: b, y1: c, y2: c, stroke: GREY, 'stroke-width': 2 }), shape(GREY, a, c, 5), shape(BLUE, b, c, 6), text(b - 11, y + 14, fmt(r.value), { fill: INK, 'font-weight': 700, 'text-anchor': 'end' })); }
    else g.append(bar(left, y, Math.max(2, X(r.value) - left), 18, false, r.color || BLUE), text(Math.max(left + 2, X(r.value)) + 7, y + 14, fmt(r.value), { fill: INK, 'font-weight': 700 })); s.append(tip(g, [fmt(r.value), r.name, ...(r.tip || [])]));
  }); s.append(el('line', { x1: left, x2: left, y1: 0, y2: rows.length * H, stroke: GREY })); return s;
}
// Points: { x: 'name under it', y, tip, star }
export function columns(w, pts, { fmt = num, h = 190, time = false } = {}) {
  const most = Math.max(...pts.map(p => p.y), 1e-9), T = steps(most, 4, time), top = T.at(-1), left = Math.max(...T.map(v => wide(fmt(v)))) + 12, s = svg(w, h), Y = v => 16 + (h - 42) * (1 - v / top), band = (w - left - 8) / pts.length, thick = Math.max(1.5, Math.min(24, band - 2)); side(s, w, T, Y, fmt, left);
  const best = pts.findIndex(p => p.y === most); pts.forEach((p, i) => { const x = left + band * (i + 0.5), g = el('g'); g.append(el('rect', { x: x - band / 2, y: 0, width: band, height: h - 24, fill: 'transparent' })); if (p.y > 0) g.append(bar(x - thick / 2, Math.min(Y(0) - 1.5, Y(p.y)), thick, Math.max(1.5, Y(0) - Y(p.y)), true, BLUE)); s.append(tip(g, [fmt(p.y), p.long || p.x, ...(p.tip || [])])); if (i === best && p.y > 0) s.append(text(Math.max(left + 14, Math.min(w - 20, x)), Y(p.y) - 5, fmt(p.y), { 'text-anchor': 'middle', fill: INK, 'font-weight': 700 })); });
  s.append(el('line', { x1: left, x2: w - 8, y1: Y(0), y2: Y(0), stroke: GREY })); under(s, pts.map(p => p.x), i => left + band * (i + 0.5), h, w); return s;
}
// Lines: series { name, color, y: [...] }, xs the names under them, stars: where a record was broken.
export function lines(w, series, xs, { fmt = num, h = 200, time = false, stars = [], tips = [], most = 0 } = {}) {
  const top0 = most || Math.max(...series.flatMap(q => q.y.filter(v => v !== null)), 1e-9), T = steps(top0, 4, time), top = most || T.at(-1), left = Math.max(...T.map(v => wide(fmt(v)))) + 12, right = 34, s = svg(w, h), n = xs.length, X = i => left + 8 + (w - left - right - 8) * (n > 1 ? i / (n - 1) : 0.5), Y = v => 18 + (h - 44) * (1 - v / top); side(s, w, T.filter(v => v <= top), Y, fmt, left);
  for (const q of series) { const at = q.y.map((v, i) => [X(i), v]).filter(([, v]) => v !== null).map(([x, v]) => [x, Y(v)]); if (!at.length) continue; const d = at.map((p, i) => (i ? 'L' : 'M') + p.join()).join(''); if (series.length === 1 && at.length > 1) s.append(el('path', { d: `${d}L${at.at(-1)[0]},${Y(0)}L${at[0][0]},${Y(0)}Z`, fill: q.color, opacity: 0.1 })); s.append(el('path', { d, fill: 'none', stroke: q.color, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }), shape(q.color, ...at.at(-1), 5)); if (at.length < 25) for (const p of at) s.append(shape(q.color, ...p, 4)); s.append(text(at.at(-1)[0] + 9, at.at(-1)[1] + 4, fmt(q.y.findLast(v => v !== null)), { fill: INK, 'font-weight': 700 })); }
  for (const i of stars) s.append(text(X(i), Y(series[0].y[i]) - 8, '⭐', { 'text-anchor': 'middle', 'font-size': 13 })); under(s, xs, X, h, w);
  const hair = el('line', { y1: 12, y2: Y(0), stroke: SOFT, visibility: 'hidden' }), pad = el('rect', { x: left, y: 0, width: w - left, height: h - 22, fill: 'transparent', class: 'pad' }); s.append(hair, pad);
  const move = e => { const r = s.getBoundingClientRect(), i = Math.max(0, Math.min(n - 1, n > 1 ? Math.round((e.clientX - r.x - left - 8) / (w - left - right - 8) * (n - 1)) : 0)); hair.setAttribute('x1', X(i)); hair.setAttribute('x2', X(i)); hair.setAttribute('visibility', 'visible'); show(r.x + X(i), e.clientY, [...series.map(q => (q.y[i] === null ? '' : `${fmt(q.y[i])}${series.length > 1 ? ' ' + q.name : ''}`)), xs[i], ...(tips[i] || [])]); }; pad.addEventListener('pointermove', move); pad.addEventListener('pointerdown', move); pad.addEventListener('pointerleave', () => { hair.setAttribute('visibility', 'hidden'); shut(); }); return s;
}
// Dots: { x, y, kind: a colour or 'cross', tip }. The nearest one tells you about itself, so you need not hit it exactly.
export function scatter(w, pts, { x: A, y: B, h = 270 }) {
  const maxX = A.most || Math.max(...pts.map(p => p.x), 1), maxY = B.most || Math.max(...pts.map(p => p.y), 1), minX = Math.min(0, ...pts.map(p => p.x)), TY = steps(maxY, 4, B.time), top = B.most || TY.at(-1), TX = steps(maxX - minX, Math.max(3, Math.floor(w / 90)), A.time).map(v => v + (minX < 0 ? Math.floor(minX) : 0)), end = A.most || TX.at(-1), start = minX < 0 ? TX[0] : 0, fy = B.fmt || num, fx = A.fmt || num, left = Math.max(...TY.map(v => wide(fy(v)))) + 14;
  const s = svg(w, h), X = v => left + 10 + (w - left - 28) * (v - start) / (end - start || 1), Y = v => 30 + (h - 80) * (1 - v / top); side(s, w, TY.filter(v => v <= top), Y, fy, left); for (const v of TX) if (v <= end) s.append(text(X(v), h - 28, fx(v), { 'text-anchor': 'middle', class: 'tick' })); s.append(text(left, 15, `↑ ${B.name}`, { fill: INK }), text(w - 8, h - 8, `${A.name} →`, { 'text-anchor': 'end', fill: INK }));
  const ring = el('circle', { r: 9, fill: 'none', stroke: INK, 'stroke-width': 2, visibility: 'hidden' }); const said = []; for (const p of pts) { s.append(shape(p.kind || BLUE, X(p.x), Y(p.y))); if (p.name && !said.some(q => Math.abs(X(q.x) - X(p.x)) < 40 + wide(p.name) && Math.abs(Y(q.y) - Y(p.y)) < 15) && said.push(p)) s.append(text(X(p.x) + (X(p.x) > w - 90 ? -9 : 9), Y(p.y) + 4, p.name, { 'text-anchor': X(p.x) > w - 90 ? 'end' : 'start', fill: INK })); } s.append(ring);
  const pad = el('rect', { x: 0, y: 0, width: w, height: h, fill: 'transparent', class: 'pad' }), off = () => { ring.setAttribute('visibility', 'hidden'); shut(); }, move = e => { const r = s.getBoundingClientRect(), mx = e.clientX - r.x, my = e.clientY - r.y, near = pts.map(p => [Math.hypot(X(p.x) - mx, Y(p.y) - my), p]).sort((a, b) => a[0] - b[0])[0]; if (!near || near[0] > 36) { off(); return; } const [, p] = near; ring.setAttribute('cx', X(p.x)); ring.setAttribute('cy', Y(p.y)); ring.setAttribute('visibility', 'visible'); show(r.x + X(p.x), r.y + Y(p.y), p.tip || [`${fx(p.x)}, ${fy(p.y)}`]); }; pad.addEventListener('pointermove', move); pad.addEventListener('pointerdown', move); pad.addEventListener('pointerleave', off); s.append(pad); return s;
}
// The spider. Axes: names. Series: { name, color, v: 0 to 1 for each axis, say: what the label says }
export function radar(w, axes, series) {
  // No room for the words? Then only their pictures go round the web, and the words come under it.
  if (w < 440 && !axes.short) { const d = document.createElement('div'), p = document.createElement('p'); p.textContent = axes.join(' · '); d.append(radar(w, Object.assign(axes.map(t => t.split(' ')[0]), { short: axes }), series), p); return d; }
  const names = axes.short || axes, h = Math.min(340, w * 0.8), s = svg(w, h), cx = w / 2, cy = h / 2, R = Math.min(h / 2 - 30, w / 2 - (axes.short ? 30 : 92)), at = (i, k) => [cx + Math.sin(i / axes.length * 6.2832) * R * k, cy - Math.cos(i / axes.length * 6.2832) * R * k], ring = k => axes.map((_, i) => at(i, k).join()).join(' ');
  for (const k of [0.25, 0.5, 0.75, 1]) s.append(el('polygon', { points: ring(k), fill: 'none', stroke: LINE })); axes.forEach((t, i) => { const [x, y] = at(i, 1), [a, b] = at(i, 1.12), dx = a - cx; s.append(el('line', { x1: cx, y1: cy, x2: x, y2: y, stroke: LINE }), text(a, b + 4, t, { 'text-anchor': Math.abs(dx) < 8 ? 'middle' : dx > 0 ? 'start' : 'end', fill: INK })); });
  for (const q of series) s.append(el('polygon', { points: q.v.map((v, i) => at(i, Math.max(0.02, v)).join()).join(' '), fill: q.color, 'fill-opacity': 0.12, stroke: q.color, 'stroke-width': 2, 'stroke-linejoin': 'round' })); for (const q of series) q.v.forEach((v, i) => { const [x, y] = at(i, Math.max(0.02, v)), g = el('g'); g.append(el('circle', { cx: x, cy: y, r: 13, fill: 'transparent' }), shape(q.color, x, y)); s.append(tip(g, [q.say[i], `${q.name}: ${names[i]}`])); }); return s;
}
// One whole, cut into parts: { name, value, color, tip }
export function segments(w, parts, fmt = num) {
  const all = parts.reduce((t, p) => t + p.value, 0) || 1, s = svg(w, 34), L = parts.filter(p => p.value > 0); let x = 0; const room = w - 2 * (L.length - 1);
  for (const p of L) { const n = Math.max(3, room * p.value / all), t = fmt(p.value, all), g = el('g'); g.append(el('rect', { x, y: 2, width: n, height: 28, rx: 4, fill: p.color })); if (wide(t) + 16 < n) g.append(text(x + 8, 21, t, { fill: p.color === GREY ? '#0b0b0b' : '#fff', 'font-weight': 700 })); s.append(tip(g, [`${p.name}: ${fmt(p.value, all)}`, pct(100 * p.value / all), ...(p.tip || [])])); x += n + 2; } return s;
}
// A table of colours. cell(row, column) gives { k: 0 to 1, or null, text, tip }. "two" goes from red over grey to blue.
const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export const twoWay = k => (k < 0.5 ? mix('#efefef', RED, (0.5 - k) * 2) : mix('#efefef', BLUE, (k - 0.5) * 2));
const dark = c => [1, 3, 5].reduce((t, i, q) => t + parseInt(c.slice(i, i + 2), 16) * [0.3, 0.59, 0.11][q], 0) < 140;
export function grid(w, names, cell) {
  const left = Math.min(w * 0.3, Math.max(...names.map(n => wide(n))) + 12), n = names.length, size = Math.min(76, (w - left - 4) / n), H = Math.min(44, size), s = svg(w, H * n + 26); names.forEach((t, i) => { s.append(text(left - 8, 26 + H * i + H / 2 + 4, cut(t, left - 10), { 'text-anchor': 'end', fill: INK }), text(left + size * (i + 0.5), 16, cut(t, size - 4, 12), { 'text-anchor': 'middle', fill: INK, 'font-size': 12 })); names.forEach((_, j) => { const c = cell(i, j), g = el('g'), fill = c.k === null ? '#f5f3fa' : twoWay(c.k); g.append(el('rect', { x: left + size * j + 1, y: 26 + H * i + 1, width: size - 2, height: H - 2, rx: 4, fill })); if (c.text && size > 26) g.append(text(left + size * (j + 0.5), 26 + H * (i + 0.5) + 4, c.text, { 'text-anchor': 'middle', fill: dark(fill) ? '#fff' : '#0b0b0b', 'font-weight': 700 })); s.append(c.tip ? tip(g, c.tip) : g); }); }); return s;
}
// The week: seven rows of 24 hours. The more you played, the bigger the dot. cell(day, hour) gives { v, color, tip }
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export function week(w, cell) {
  const left = 40, all = DAYS.flatMap((_, d) => Array.from({ length: 24 }, (_, h) => ({ d, h, ...cell(d, h) }))), most = Math.max(...all.map(c => c.v), 1e-9), used = all.filter(c => c.v > 0).map(c => c.h), from = Math.min(6, ...used), to = Math.max(21, ...used), size = (w - left - 6) / (to - from + 1), H = Math.max(26, Math.min(38, size)), s = svg(w, H * 7 + 28);
  DAYS.forEach((t, d) => s.append(text(left - 8, H * (d + 0.5) + 5, t, { 'text-anchor': 'end', fill: INK }), el('line', { x1: left, x2: w - 6, y1: H * (d + 0.5), y2: H * (d + 0.5), stroke: LINE }))); for (let h = from; h <= to; h++) if (h % (size < 22 ? 4 : size < 34 ? 3 : 2) === 0) s.append(text(left + size * (h - from + 0.5), H * 7 + 20, h === 0 ? '12am' : h < 12 ? `${h}am` : h === 12 ? '12pm' : `${h - 12}pm`, { 'text-anchor': 'middle', class: 'tick' }));
  for (const c of all) if (c.v > 0) { const x = left + size * (c.h - from + 0.5), y = H * (c.d + 0.5), g = el('g'); g.append(el('rect', { x: x - size / 2, y: y - H / 2, width: size, height: H, fill: 'transparent' }), el('circle', { cx: x, cy: y, r: Math.max(3, Math.sqrt(c.v / most) * Math.min(size * 0.62, H / 2 - 1)), fill: c.color, stroke: '#fff', 'stroke-width': 1.5 })); s.append(tip(g, c.tip)); } return s;
}
// Every day of the last weeks as a little square. days: { '2026-12-24': value }
export function calendar(w, days, fmt, today) {
  const size = 19, n = Math.min(53, Math.floor((w - 40) / size)), s = svg(w, size * 7 + 24), end = new Date(`${today}T12:00:00`), dow = (end.getDay() + 6) % 7, most = Math.max(...Object.values(days), 1e-9); let month = -1; DAYS.forEach((t, d) => d % 2 === 0 && s.append(text(32, 22 + size * d + 14, t, { 'text-anchor': 'end', 'font-size': 12 })));
  for (let c = 0; c < n; c++) for (let d = 0; d < 7; d++) { const t = new Date(end); t.setDate(end.getDate() - dow - (n - 1 - c) * 7 + d); if (t > end) continue; const id = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`, v = days[id] || 0, x = 40 + c * size; if (d === 0 && t.getMonth() !== month) { if (c < n - 1) s.append(text(x, 14, t.toLocaleDateString('en-GB', { month: 'short' }), { 'font-size': 12 })); month = t.getMonth(); } const q = el('rect', { x, y: 22 + d * size, width: size - 2, height: size - 2, rx: 4, fill: v ? heat(v / most) : '#efecf6' }); s.append(v ? tip(q, [fmt(v), t.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })]) : q); } return s;
}
// A floor from above, with a colour on every square where something happened. cells: { '3,4': value }, squares of 2 by 2.
export function floorMap(w, floor, cells, say) {
  const [W, H] = floor.size || [15, 11], rooms = Object.entries(floor.rooms).map(([id, r]) => ({ id, r, x: r.at[0] * (W + 1) + 1, z: r.at[1] * (H + 1) + 1 })), x0 = Math.min(...rooms.map(r => r.x)) - 1, z0 = Math.min(...rooms.map(r => r.z)) - 1, x1 = Math.max(...rooms.map(r => r.x)) + W + 1, z1 = Math.max(...rooms.map(r => r.z)) + H + 1, k = Math.min(w / (x1 - x0), 560 / (z1 - z0)), ox = (w - (x1 - x0) * k) / 2, X = x => ox + (x - x0) * k, Z = z => (z - z0) * k, s = svg(w, (z1 - z0) * k), most = Math.max(...Object.values(cells), 1e-9);
  for (const { r, x, z } of rooms) { s.append(el('rect', { x: X(x - 0.6), y: Z(z - 0.6), width: (W + 0.2) * k, height: (H + 0.2) * k, rx: 6, fill: '#f3f0fa', stroke: '#cfc8e0' })); r.map?.forEach((row, j) => [...row].forEach((ch, i) => { if (/[oO#T]/.test(ch)) s.append(el('rect', { x: X(x + i - 0.35), y: Z(z + j - 0.35), width: k * 0.7, height: k * 0.7, rx: 2, fill: '#d9d3ea' })); })); }
  for (const [id, v] of Object.entries(cells)) if (v > 0) { const [a, b] = id.split(',').map(Number); s.append(tip(el('rect', { x: X(a * 2 - 0.5) + 1, y: Z(b * 2 - 0.5) + 1, width: k * 2 - 2, height: k * 2 - 2, rx: 4, fill: heat(Math.sqrt(v / most) * 0.999), 'fill-opacity': 0.88 }), say(v))); }
  for (const { id, r, x, z } of rooms) if (r.boss || id === 'start') s.append(text(X(x - 0.2), Z(z + 0.4) + 6, r.boss ? '👑' : '🚩', { 'font-size': 15 })); return s;
}
export function ramp(least, most) { const d = document.createElement('div'), i = document.createElement('i'); d.className = 'legend'; i.className = 'ramp'; i.style.background = `linear-gradient(90deg, ${RAMP.join()})`; d.append(least, i, most); return d; }
// One robot fight: how much health both had, and a mark where somebody used a gadget.
export function fight(w, o, icon) {
  const h = 230, left = 46, s = svg(w, h), secs = Math.max(1, (o.lines[0].length - 1) / 2), X = t => left + (w - left - 16) * Math.min(1, t / secs), Y = v => 14 + (h - 84) * (1 - v / 100), C = [RED, BLUE]; side(s, w, [0, 50, 100], Y, pct, left); steps(secs, Math.max(3, Math.floor(w / 110)), true).filter(t => t <= secs).forEach(t => s.append(text(X(t), h - 50, `${t} s`, { 'text-anchor': 'middle', class: 'tick' })));
  o.lines.forEach((L, i) => s.append(el('path', { d: L.map((v, k) => `${k ? 'L' : 'M'}${X(k / 2)},${Y(v)}`).join(''), fill: 'none', stroke: C[i], 'stroke-width': 2, 'stroke-linejoin': 'round' }))); [0, 1].forEach(i => { const y = h - 30 + i * 20; s.append(el('line', { x1: left, x2: w - 16, y1: y, y2: y, stroke: LINE }), shape(C[i], left - 14, y, 5)); });
  const hair = el('line', { y1: 12, y2: Y(0), stroke: SOFT, visibility: 'hidden' }), pad = el('rect', { x: left, y: 0, width: w - left, height: h - 66, fill: 'transparent', class: 'pad' }), move = e => { const r = s.getBoundingClientRect(), k = Math.max(0, Math.min(o.lines[0].length - 1, Math.round((e.clientX - r.x - left) / (w - left - 16) * secs * 2))); hair.setAttribute('x1', X(k / 2)); hair.setAttribute('x2', X(k / 2)); hair.setAttribute('visibility', 'visible'); show(r.x + X(k / 2), e.clientY, [`🔴 ${o.names[0]} ${o.lines[0][k]}%`, `🔵 ${o.names[1]} ${o.lines[1][k]}%`, `after ${k / 2} seconds`]); }; s.append(hair, pad); pad.addEventListener('pointermove', move); pad.addEventListener('pointerdown', move); pad.addEventListener('pointerleave', () => { hair.setAttribute('visibility', 'hidden'); shut(); });
  for (const [t, i, k] of o.dots) s.append(tip(text(X(t), h - 25 + i * 20, icon(k)[0], { 'text-anchor': 'middle', 'font-size': 15 }), [icon(k)[1], `${o.names[i]}, after ${num(t)} seconds`])); return s;
}
// Your guess, and what it really is, on one line.
export function guessLine(w, guess, real, most, fmt) { const s = svg(w, 74), X = v => 26 + (w - 52) * Math.min(1, v / most), a = X(guess), b = X(real); s.append(el('line', { x1: 26, x2: w - 26, y1: 38, y2: 38, stroke: LINE, 'stroke-width': 4, 'stroke-linecap': 'round' }), el('line', { x1: a, x2: b, y1: 38, y2: 38, stroke: GREY, 'stroke-width': 2 }), shape(GREY, a, 38, 7), shape(BLUE, b, 38, 8), text(Math.max(60, Math.min(w - 60, a)), 22, `Your guess: ${fmt(guess)}`, { 'text-anchor': 'middle' }), text(Math.max(50, Math.min(w - 50, b)), 64, `Really: ${fmt(real)}`, { 'text-anchor': 'middle', fill: INK, 'font-weight': 700 })); return s; }
export const COLORS = KINDS;
