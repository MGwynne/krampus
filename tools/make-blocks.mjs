// Draws the guide's block pictures with MakeCode's own block drawer, so they look exactly like the editor.
// Needs the internet: node tools/make-blocks.mjs   ->   guide/blocks/*.png
import { launch } from '../tests/browser.mjs';
import { STEPS, pieces, MAP } from '../guide/lesson/steps.mjs';
import { IDEAS } from '../guide/lesson/ideas.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const out = new URL('../guide/blocks/', import.meta.url).pathname; mkdirSync(out, { recursive: true });
const START = ['vars', 'start', 'life', 'team'], NULLS = 'let elf: Sprite = null\nlet monster: Sprite = null\nlet swing: Sprite = null\nlet bar: StatusBarSprite = null\nlet faceX = 0\nlet faceY = 0';
const neat = c => c.split('\n').filter(l => !/^let \w+: \w+ = null$/.test(l)).join('\n').replace(/tiles\.createTilemap\([\s\S]*?TileScale\.Sixteen\)/, 'tilemap`level`');
// Each job: the code to draw, and the code it leans on ("before"). Only the pieces the code itself makes are kept.
const jobs = {}, stubs = 'function addGingerbread (col: number, row: number) {\n}\nfunction addPie (col: number, row: number) {\n}\nfunction addBar (hearts: number) {\n}\nfunction showStairs () {\n}';
const lean = code => [...NULLS.split('\n').filter(l => new RegExp(`\\b${l.split(/[ :]/)[1]}\\b`).test(code) && !code.includes(l.split(/[:=]/)[0])), ...stubs.split('\n}').map(f => f.trim() && f.trim() + '\n}').filter(f => f && code.includes(f.split(' ')[1]) && !code.includes(`function ${f.split(' ')[1]}`))].join('\n');
STEPS.forEach((s, i) => {
  const all = pieces(i + 1);
  for (const k of Object.keys(s.set)) if (!START.includes(k)) jobs[`${s.id}-${k}`] = { code: s.set[k] };
  if (START.some(k => s.set[k])) jobs[`${s.id}-start`] = { code: neat(START.filter(k => all[k]).map(k => all[k]).join('\n')), start: true };
});
const last = pieces(STEPS.length); jobs['ouch-bug'] = { code: last.ouch.replace('    pause(1000)\n', '') };
jobs['facing-four'] = { code: ['right', 'left', 'up', 'down'].map(k => last[k]).join('\n') };
for (const [k, v] of Object.entries(IDEAS)) jobs[`idea-${k}`] = { ...v, start: ['manyStart', 'test'].includes(k) };
for (const k of ['health-start', 'health-addGingerbread', 'health-addPie', 'ouch-start', 'pie-start', 'swing-start', 'swing-right', 'swing-left', 'swing-up', 'swing-down']) delete jobs[k];     // not shown on their own
for (const j of Object.values(jobs)) j.before ??= lean(j.code);
const b = await launch(), names = Object.keys(jobs), sizes = {}, only = process.argv.slice(2);
await Promise.all([0, 1, 2].map(async () => {
  const p = await b.newPage(); await p.setContent('<body></body>');
  await p.evaluate(() => new Promise((ok, no) => { const f = document.createElement('iframe'); f.src = 'https://arcade.makecode.com/--docs?render=1'; f.style.cssText = 'width:900px;height:600px'; addEventListener('message', e => { if (e.data?.source === 'makecode' && e.data.type === 'renderready') { window.f = f; ok(); } }); document.body.append(f); setTimeout(() => no(new Error('MakeCode did not answer')), 40000); }));
  while (names.length) {
    const name = names.shift(); if (only.length && !only.includes(name)) continue;
    const { code, before, start } = jobs[name], stub = [...before.matchAll(/^function (\w+)/gm)].map(m => m[1]);
    const r = await p.evaluate(({ code, name, MAP, stub, start }) => new Promise((ok, no) => {
      const h = async e => {
        const m = e.data; if (m?.source !== 'makecode' || m.type !== 'renderblocks' || m.id !== name) return; removeEventListener('message', h); if (!m.svg) return no(new Error('no picture for ' + name));
        const box = document.createElement('div'); box.style.cssText = 'position:absolute;left:0;top:0'; const doc = new DOMParser().parseFromString(m.svg.slice(m.svg.indexOf('<svg')).replace(/&nbsp;/g, '&#160;'), 'image/svg+xml'); if (doc.querySelector('parsererror')) return no(new Error('bad drawing: ' + name + doc.querySelector('parsererror').textContent.slice(0, 200))); box.append(document.importNode(doc.documentElement, true)); document.body.append(box);
        const svg = box.querySelector('svg'), canvas = svg.querySelector('.blocklyBlockCanvas'), tops = [...svg.querySelectorAll('.blocklyBlock')].filter(g => !g.parentNode.closest('.blocklyBlock'));
        const words = g => g.textContent.replace(/\s+/g, ' ').trim();
        for (const g of tops) { const w = words(g); if (!start && /^on start/.test(w) || w.length < 60 && stub.some(s => w.includes('function' + s) || w.includes('function ' + s))) g.remove(); }
        // the renderer cannot see our own room or the stairs tile, so draw them in
        const pic = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c.toDataURL(); };
        const room = pic(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); MAP.forEach((row, y) => [...row].forEach((v, x) => { g.fillStyle = { '#': '#d9a08f', '.': '#8d6f9a' }[v]; g.fillRect(x * 4, y * 4 + 8, 4, 4); })); });
        const door = pic(16, 16, g => { g.fillStyle = '#5c406c'; g.fillRect(0, 0, 16, 16); ['#e5cdc4', '#cbb0b4', '#a4839f', '#7d6088'].forEach((c, i) => { g.fillStyle = c; g.fillRect(2, 2 + i * 3, 12, 2); }); });
        const NS = 'http://www.w3.org/2000/svg', put = (el, href) => { const q = el.getBBox(), i = document.createElementNS(NS, 'image'); for (const [k, v] of Object.entries({ x: q.x + 1.5, y: q.y + 1.5, width: q.width - 3, height: q.height - 3, href, style: 'image-rendering:pixelated' })) i.setAttribute(k, v); el.after(i); return i; };
        // the picture square is the biggest square shape in the block that holds it
        const square = g => [...g.querySelectorAll('rect, image')].map(e => [e, e.getBBox()]).filter(([, q]) => q.width > 14 && Math.abs(q.width - q.height) < 3).sort((x, y) => y[1].width - x[1].width)[0]?.[0];
        const holder = f => [...svg.querySelectorAll('.blocklyBlock')].filter(f).at(-1), dump = g => g ? [...g.querySelectorAll('rect, image')].map(e => { const q = e.getBBox(); return `${e.tagName}.${e.getAttribute('class')} ${q.width}x${q.height}`; }).join(' | ') : 'no such block';
        if (code.includes('tilemap`level`')) { const g = holder(q => /^tilemap$/.test(words(q))), t = g && square(g); if (!t) return no(new Error(`no tilemap square: ${name}: ${dump(g)}`)); put(t, room); }
if (code.includes('stairLarge')) { const t = square(canvas); if (!t) return no(new Error(`no tile square: ${name}`)); put(t, door); }
        const left = tops.filter(g => g.isConnected); if (!left.length) return no(new Error('nothing left: ' + name));
        // stack what is left neatly, then crop to it
        let y = 0, wide = 0; if (name === 'facing-four') { let tall = 0; left.forEach((g, i) => { const q = g.getBBox(); g.setAttribute('transform', `translate(${2 - q.x + (i % 2) * 320} ${2 - q.y + (i > 1 ? q.height + 20 : 0)})`); tall = q.height * 2 + 20; wide = Math.max(wide, q.width + 320); }); y = tall + 26; } else for (const g of left) { const q = g.getBBox(); g.setAttribute('transform', `translate(${2 - q.x} ${y + 2 - q.y})`); y += q.height + 26; wide = Math.max(wide, q.width); }
        const w = Math.ceil(wide + 4), H = Math.ceil(y - 22), grey = words(canvas).match(/\w+\((\d|\))/); let up = left[0].parentNode; while (up && up !== svg) { up.removeAttribute('transform'); up = up.parentNode; }
        svg.setAttribute('viewBox', `0 0 ${w} ${H}`); svg.setAttribute('width', w * 2); svg.setAttribute('height', H * 2);
        const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg)); await i.decode(); box.remove();
        const c = document.createElement('canvas'); c.width = w * 2; c.height = H * 2; c.getContext('2d').drawImage(i, 0, 0); ok({ w, h: H, count: left.reduce((n, g) => n + 1 + g.querySelectorAll('.blocklyBlock:not(.blocklyShadow)').length, 0), grey: grey?.[0], text: words(canvas), png: c.toDataURL('image/png').split(',')[1] });
      }; addEventListener('message', h); f.contentWindow.postMessage({ type: 'renderblocks', id: name, code, options: { package: 'status-bar=github:jwunderl/pxt-status-bar#v0.4.2' } }, '*'); setTimeout(() => no(new Error('too slow: ' + name)), 40000);
    }), { code: `${before}\n${code}`, name, MAP, stub, start: !!start }).catch(e => ({ error: e.message.split('\n')[0] }));
    if (process.env.DUMP) console.log(r.text);
    if (r.grey) console.log('GREY CODE LEFT IN', name, r.grey);
    if (r.error) { console.log(r.error); process.exitCode = 1; continue; }
    writeFileSync(`${out}${name}.png`, Buffer.from(r.png, 'base64')); sizes[name] = [r.w, r.h, r.count];
  }
})); await b.close(); console.log(Object.entries(sizes).map(([k, v]) => `${k} ${v[0]}x${v[1]} (${v[2]} blocks)`).join(', '));
