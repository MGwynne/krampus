import { $, $$, ticks } from './deck.js';
import { ART, PALETTE } from './lesson/art.mjs';
import { MAP } from './lesson/steps.mjs';

const paint = (c, name, size) => { const g = c.getContext('2d'); ART[name].forEach((row, y) => row.forEach((v, x) => { if (v === '.') return; g.fillStyle = PALETTE[v][1]; g.fillRect(x * size, y * size, size, size); })); };
$$('canvas[data-art]').forEach(c => { c.width = c.height = 160; paint(c, c.dataset.art, 10); });

{ // the plan on squared paper
  let s = ''; const at = { '2,5': 'elf', '12,2': 'gingerbread', '12,9': 'gingerbread', '8,5': 'pie' };
  MAP.forEach((row, y) => [...row].forEach((v, x) => { s += `<rect x="${x * 32}" y="${y * 32}" width="31" height="31" fill="${v === '#' ? '#b8543f' : '#fff'}" stroke="#a9c1e0" stroke-width="1.5"/>`; }));
  MAP.forEach((_, y) => { s += `<text x="-14" y="${y * 32 + 22}" font-size="15" text-anchor="middle">${y}</text>`; }); [...MAP[0]].forEach((_, x) => { s += `<text x="${x * 32 + 16}" y="-9" font-size="15" text-anchor="middle">${x}</text>`; });
  for (const [k, n] of Object.entries(at)) { const [x, y] = k.split(',').map(Number), c = document.createElement('canvas'); c.width = c.height = 64; paint(c, n, 4); s += `<image href="${c.toDataURL()}" x="${x * 32 - 2}" y="${y * 32 - 2}" width="36" height="36" style="image-rendering:pixelated"/>`; }
  $('#plan-map').innerHTML = s;
}
{ // colour by dots
  let who = 'elf', only = null; const c = $('#dots'), g = c.getContext('2d'), S = 40, O = 36;
  const draw = () => {
    g.clearRect(0, 0, 680, 680); g.font = '700 16px Body, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 16; i++) { g.fillStyle = '#1b1230'; g.fillText(i + 1, O + i * S + S / 2, 18); g.fillText(i + 1, 16, O + i * S + S / 2); }
    ART[who].forEach((row, y) => row.forEach((v, x) => { g.globalAlpha = only && v !== only ? 0.13 : 1; g.fillStyle = v === '.' ? '#dfe7f3' : PALETTE[v][1]; g.fillRect(O + x * S, O + y * S, S, S); g.globalAlpha = 1; g.strokeStyle = '#b9c9e2'; g.strokeRect(O + x * S + .5, O + y * S + .5, S, S); }));
    g.strokeStyle = '#d8283f'; g.lineWidth = 3; g.beginPath(); g.moveTo(O + 8 * S, O); g.lineTo(O + 8 * S, O + 16 * S); g.moveTo(O, O + 8 * S); g.lineTo(O + 16 * S, O + 8 * S); g.stroke(); g.lineWidth = 1;
    $('#who').innerHTML = Object.keys(ART).map(n => `<button data-who="${n}" class="${n === who ? 'on' : ''}">${n}</button>`).join('');
    const used = [...new Set(ART[who].flat())].filter(v => v !== '.'); $('#palette').innerHTML = used.map(v => `<button data-col="${v}" class="${v === only ? 'on' : ''}"><i style="background:${PALETTE[v][1]}"></i>${PALETTE[v][0]}</button>`).join('');
    $$('[data-who]').forEach(b => { b.onclick = () => { who = b.dataset.who; only = null; draw(); }; }); $$('[data-col]').forEach(b => { b.onclick = () => { only = only === b.dataset.col ? null : b.dataset.col; draw(); }; });
  };
  window.drawDots = n => { who = n; only = null; draw(); }; draw(); document.fonts?.ready.then(draw);
}
ticks($('#next-steps'), 'guide-next');
