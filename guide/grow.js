import { $, $$, ticks } from './deck.js';
import { ART, MORE, PALETTE } from './lesson/art.mjs';
import { FILES as GROWN, OWN } from './lesson/grow.mjs';
import { CUSTOM } from './lesson/own.mjs';
const FILES = { ...GROWN, 'custom.ts': CUSTOM };
const PICS = { ...ART, ...MORE };
const paint = (c, name) => { c.width = c.height = 160; const g = c.getContext('2d'); PICS[name].forEach((row, y) => row.forEach((v, x) => { if (v !== '.') { g.fillStyle = PALETTE[v][1]; g.fillRect(x * 10, y * 10, 10, 10); } })); return c; };
const pic = name => paint(document.createElement('canvas'), name).toDataURL();
$$('canvas[data-art]').forEach(c => paint(c, c.dataset.art));

// Jump by name, so links still work when slides move.
const slides = $$('.slide'), go = id => { location.hash = slides.findIndex(s => s.id === id) + 1; };
$$('[data-to]').forEach(a => { a.href = `#${slides.findIndex(s => s.id === a.dataset.to) + 1}`; }); $('#home').onclick = () => go('map');

// The code on the page is cut out of the real program that the tests build and play.
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const colour = t => esc(t).replace(/(\/\/.*)|("[^"]*"|`[^`]*`)|\b(interface|class|extends|constructor|super|this|new|let|const|function|return|if|else|for|of|namespace|export|true|false)\b|\b(\d+)\b/g, (m, note, text, word, num) => `<i class="${note ? 'note' : text ? 'text' : word ? 'word' : 'digit'}">${m}</i>`);
$$('pre[data-file]').forEach(p => {
  const all = FILES[p.dataset.file], a = all.indexOf(p.dataset.from), z = p.dataset.to === 'END' ? all.length : all.indexOf(p.dataset.to, a + 1); if (a < 0 || z < 0) throw new Error(`code not found: ${p.dataset.from}`);
  let t = all.slice(a, z).trimEnd().replace(/img`[^`]*`/g, 'img`...`'); const pad = t.match(/^ */)[0].length; t = t.split('\n').map(l => l.slice(Math.min(pad, l.search(/\S|$/)))).join('\n'); p.innerHTML = `<b>${p.dataset.file}</b>${colour(t)}`;
});
$$('pre[data-own]').forEach(p => { p.innerHTML = colour(OWN[p.dataset.own]); });

{ // the table of monsters: a name finds a column
  const names = ['gingerbread', 'pie', 'nutcracker'], rows = { names: names.map(n => `"${n}"`), pictures: names.map(n => `<img src="${pic(n)}" alt="">`), speeds: [30, 0, 15], hearts: [2, 1, 4], damages: [2, 1, 3] };
  const draw = n => {
    $('#who-row').innerHTML = names.map((w, i) => `<button data-n="${i}" class="${i === n ? 'on' : ''}">${w}</button>`).join(''); $$('#who-row button').forEach(b => { b.onclick = () => draw(Number(b.dataset.n)); });
    $('#columns').innerHTML = `<span></span>${names.map((_, i) => `<em class="${i === n ? 'on' : ''}">${i}</em>`).join('')}${Object.entries(rows).map(([k, v]) => `<b>${k}</b>${v.map((x, i) => `<span class="${i === n ? 'on' : ''}">${x}</span>`).join('')}`).join('')}`;
    $('#who-say').innerHTML = `<b>find index of "${names[n]}"</b> says <b>${n}</b>. So look at number ${n} in <b>every</b> list: speed ${rows.speeds[n]}, hearts ${rows.hearts[n]}, damage ${rows.damages[n]}.`;
  }; draw(0);
}
{ // a bag to play with
  let bag = ['cane'], chosen = 0, say = 'Pick something up.';
  const acts = { 'pick up snowball': () => { bag.push('snowball'); say = 'Added to the <b>end</b> of the list.'; }, 'pick up cookie': () => { bag.push('cookie'); say = 'Added to the <b>end</b> of the list.'; }, 'B: next': () => { chosen += 1; say = `chosen is now ${chosen}.`; if (chosen >= bag.length) { say = `chosen was ${chosen}, but there is no number ${chosen}. Back to 0!`; chosen = 0; } }, 'A: use': () => { if (bag[chosen] === 'cane') { say = 'Swish! The cane stays.'; return; } say = `You used the ${bag[chosen]}. Number ${chosen} was removed, so everything after it moved down one.`; bag.splice(chosen, 1); chosen = 0; } };
  const draw = () => { $('#bag-list').innerHTML = colour(`bag = [${bag.map(b => `"${b}"`).join(', ')}]\nbag.length = ${bag.length}\nchosen = ${chosen}`); $('#bag-show').innerHTML = bag.map((b, i) => `<span class="${i === chosen ? 'on' : ''}"><img src="${pic(b)}" alt="${b}"><em>${i}</em></span>`).join(''); $('#bag-say').innerHTML = say; $$('#bag-buttons button').forEach((b, i) => { b.disabled = i < 2 && bag.length >= 6; }); };
  $('#bag-buttons').innerHTML = Object.keys(acts).map(a => `<button>${a}</button>`).join(''); $$('#bag-buttons button').forEach(b => { b.onclick = () => { acts[b.textContent](); draw(); }; });
  window.fillBag = () => { bag = ['cane', 'snowball', 'snowball', 'cookie']; chosen = 1; say = 'The second snowball is number 2. The cookie is number 3.'; draw(); }; draw();
}
ticks($('#grow-next'), 'guide-grow');
$('#copy-own').onclick = async () => {
  let ok = true; try { await navigator.clipboard.writeText(CUSTOM); } catch { const t = document.createElement('textarea'); t.value = CUSTOM; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
  $('#copy-say').textContent = ok ? 'Copied! Now paste it into custom.ts.' : 'Your browser said no. Try another one.';
};
