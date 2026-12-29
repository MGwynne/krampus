import { $, $$, ticks } from './deck.js';
import { ART, MORE, PALETTE } from './lesson/art.mjs';
import { LABS } from './lesson/who.mjs';
const PICS = { ...ART, ...MORE };
const paint = (c, name) => { c.width = c.height = 160; const g = c.getContext('2d'); PICS[name].forEach((row, y) => row.forEach((v, x) => { if (v !== '.') { g.fillStyle = PALETTE[v][1]; g.fillRect(x * 10, y * 10, 10, 10); } })); return c; };
const pic = name => paint(document.createElement('canvas'), name).toDataURL(), GINGER = pic('gingerbread'), SWING = pic('swing');
$$('canvas[data-art]').forEach(c => paint(c, c.dataset.art));
$$('[data-pic]').forEach(i => { i.setAttribute(i.tagName === 'IMG' ? 'src' : 'href', pic(i.dataset.pic)); });
const slides = $$('.slide'); $$('[data-to]').forEach(a => { a.href = `#${slides.findIndex(s => s.id === a.dataset.to) + 1}`; }); $('#home').onclick = () => { location.hash = slides.findIndex(s => s.id === 'map') + 1; };

// The code on the page is cut out of the real programs that the tests build and play.
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const colour = t => esc(t).replace(/(\/\/.*)|("[^"]*"|`[^`]*`)|\b(class|extends|constructor|super|this|new|let|function|return|if|else|for|of|as)\b|\b(\d+)\b/g, (m, note, text, word) => `<i class="${note ? 'note' : text ? 'text' : word ? 'word' : 'digit'}">${m}</i>`);
$$('pre[data-lab]').forEach(p => { const [id, parts] = p.dataset.lab.split(':'); p.innerHTML = colour(parts.split(',').map(k => { if (!LABS[id][k]) throw new Error(`no code: ${id} ${k}`); return LABS[id][k]; }).join('\n\n').replace(/img`[^`]*`/g, 'img`...`')); });

// ---- the name tags. Tags on the left, monsters on the right, and a string from each tag to the one it is tied to ----
const RED = '#ee3d5c', INK = '#1b1230', Y = [70, 200, 330], NTH = ['1st', '2nd', '3rd'];
function tags(svg, { made = 3, tied = [], was = [], gone = [], swing = false, team = false, height = 400 }) {
  let s = ''; const string = (y, to, old) => { const x = to < 0 ? 500 : 436, z = to < 0 ? Y[1] : Y[to]; s += `<path d="M232 ${y} C 320 ${y}, 340 ${z}, ${x - 12} ${z}" fill="none" stroke="${old ? '#9a93b3' : RED}" stroke-width="${old ? 4 : 6}" ${old ? 'stroke-dasharray="4 12"' : ''}/>`; if (old) s += `<g stroke="#9a93b3" stroke-width="6"><path d="M${x - 62} ${z - 13}l26 26M${x - 36} ${z - 13}l-26 26"/></g>`; else if (to >= 0) s += `<path d="M${x + 4} ${z}l-24 -13v26z" fill="${RED}"/>`; };
  if (team) s += `<rect x="424" y="6" width="140" height="388" rx="24" fill="#dce8ff" stroke="#4b7bec" stroke-width="6"/>`;
  for (let i = 0; i < made; i++) s += `<g opacity="${gone.includes(i) ? 0.18 : 1}"><image href="${GINGER}" x="445" y="${Y[i] - 48}" width="96" height="96" style="image-rendering:pixelated"/></g><text x="${team ? 578 : 552}" y="${Y[i] + 8}" font-size="28" fill="${gone.includes(i) ? '#9a93b3' : INK}">${gone.includes(i) ? 'gone!' : NTH[i]}</text>`;
  if (swing) s += `<image href="${SWING}" x="350" y="${Y[1] - 118}" width="80" height="80" style="image-rendering:pixelated"/>`;
  was.forEach(t => string(...t, true)); tied.forEach(([, y, to]) => { if (to !== 'swing' && to !== null) string(y, to); else if (to === 'swing') s += `<path d="M232 ${y} C 280 ${y}, 300 ${Y[1] - 100}, 336 ${Y[1] - 86}" fill="none" stroke="${RED}" stroke-width="6"/><path d="M352 ${Y[1] - 80}l-26 -1l11 -22z" fill="${RED}"/>`; });
  for (const [name, y, to] of tied) s += `<g><path d="M8 ${y - 28}h196l28 28l-28 28H8z" fill="${RED}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="208" cy="${y}" r="6" fill="#fff"/><text x="102" y="${y + 8}" font-size="${30}" fill="#fff" text-anchor="middle">${name}</text></g>${to === null ? `<text x="20" y="${y + 60}" font-size="21">tied to nobody</text>` : ''}`;
  svg.setAttribute('viewBox', `0 0 640 ${height}`); svg.innerHTML = s;
}
const G = 'gingerbread', WAS = n => Array.from({ length: n }, (_, i) => [200, i]);
const STILL = {
  1: { made: 1, tied: [[G, 200, 0]] }, 2: { made: 2, tied: [[G, 200, 1]], was: WAS(1) }, 3: { made: 3, tied: [[G, 200, 2]], was: WAS(2) },
  hit: { swing: true, tied: [['sprite', 70, 'swing'], ['otherSprite', 200, 1], [G, 330, 2]] },
  team: { team: true, tied: [[G, 330, 2]] },
  same: { tied: [['boss', 90, 1], ['otherSprite', 230, 1]] }, who: { tied: [['otherSprite', 90, 1], ['who', 230, 1]] },
  destroyed: { tied: [[G, 200, 2]], gone: [2] },
  keep1: { made: 1, tied: [[G, 70, 0], ['boss', 200, 0]], height: 270 }, keep3: { tied: [[G, 330, 2], ['boss', 120, 0]] },
  hit1: { tied: [['otherSprite', 70, 0], [G, 330, 2]] }, hit3: { tied: [['otherSprite', 200, 2], [G, 330, 2]] },
  v1: { team: true, tied: [['value', 200, 0]] }, v2: { team: true, tied: [['value', 200, 1]] }, v3: { team: true, tied: [['value', 200, 2]] },
};
$$('svg[data-tags]').forEach(q => tags(q, STILL[q.dataset.tags]));
{ // all three stay in the team, even without a name
  const q = $('svg[data-tags=team]'); q.innerHTML += `<rect x="8" y="42" width="232" height="56" rx="28" fill="#4169c9" stroke="${INK}" stroke-width="4"/><text x="124" y="78" font-size="21" fill="#fff" text-anchor="middle">array of Enemy</text><path d="M244 70h160" stroke="#4169c9" stroke-width="6"/><path d="M420 70l-24 -13v26z" fill="#4169c9"/><text x="330" y="54" font-size="20" text-anchor="middle">all of them</text>`;
}
{ // run the program one line at a time
  const LINES = ['set <b>gingerbread</b> to a new sprite &nbsp;(top)', 'set <b>gingerbread</b> to a new sprite &nbsp;(middle)', 'set <b>gingerbread</b> to a new sprite &nbsp;(bottom)', 'the elf swings at the <b>middle</b> one'];
  const SAY = ['Three new gingerbreads are coming, and there is one tag. It is tied to nobody yet.', 'The first one is here, and the tag is tied to it. So far, so good.', 'A second one! "set" untied the tag from the 1st, and tied it to the 2nd. The 1st is still in the game, but it has <b>no name</b>.', 'The tag moved again. Which one does <b>gingerbread</b> mean now?', 'Two more tags appear, just for this moment. Now choose what to destroy:', '<b>gingerbread</b> was tied to the 3rd one, so the 3rd one vanished. The one you hit is fine!', '<b>otherSprite</b> was tied to the one you hit. So that is the one that vanished. Fixed!'];
  let n = 0; const draw = () => {
    const made = Math.min(3, n), hit = n > 3, gone = n === 5 ? [2] : n === 6 ? [1] : [];
    tags($('#tag-toy'), { made, gone, swing: hit, tied: hit ? STILL.hit.tied : [[G, 200, n ? n - 1 : null]], was: hit ? [] : WAS(Math.max(0, n - 1)) });
    $('#tag-lines').innerHTML = LINES.map((l, i) => `<p class="${i === Math.min(n, 5) - 1 ? 'on' : i < n ? 'done' : ''}">${l}</p>`).join(''); $('#tag-say').innerHTML = SAY[n];
    $('#tag-buttons').innerHTML = n < 4 ? '<button data-n="next" class="on">Run the next line</button>' : n === 4 ? '<button data-n="5">destroy gingerbread</button><button data-n="6">destroy otherSprite</button>' : '<button data-n="4">Go back one, and try the other</button><button data-n="0">Start again</button>';
    $$('#tag-buttons button').forEach(b => { b.onclick = () => { n = b.dataset.n === 'next' ? n + 1 : Number(b.dataset.n); draw(); }; });
  }; draw(); window.fillTags = () => { n = 5; draw(); };
}
// ---- check yourself: every answer says why it is right or wrong ----
$$('.q').forEach(q => { const all = $$('button', q); all.forEach(b => { b.onclick = () => { const yes = 'yes' in b.dataset; b.classList.add(yes ? 'yes' : 'no'); $('.why', q).className = `why ${yes ? 'yes' : 'no'}`; $('.why', q).textContent = yes ? b.dataset.yes : `Not quite. ${b.dataset.no}`; if (yes) all.forEach(o => { o.disabled = o !== b; }); }; }); });
ticks($('#who-next'), 'guide-who');
