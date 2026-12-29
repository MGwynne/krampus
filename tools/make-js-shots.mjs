// Photographs the real MakeCode Arcade editor showing one program as blocks and as JavaScript, and what typed code turns into when you go back.
// Needs the internet: node tools/make-js-shots.mjs   ->   guide/blocks/js-*.png. Nothing is shared or published.
import { launch } from '../tests/browser.mjs';
import { lab } from '../guide/lesson/who.mjs';
const out = process.env.OUT || new URL('../guide/blocks/', import.meta.url).pathname, b = await launch(); let bad = 0; const check = (ok, name) => { if (!ok) bad++; console.log(ok ? '✔' : '✖', name); };
async function editor(name, go, high = 820) {
  const p = await b.newPage({ viewport: { width: 1300, height: high }, deviceScaleFactor: 2 }); await p.setContent('<body style="margin:0"></body>');
  await p.evaluate(() => {
    const f = document.createElement('iframe'), wait = {}; f.src = 'https://arcade.makecode.com/?controller=1&nocookiebanner=1'; f.style.cssText = 'width:100vw;height:100vh;border:0';
    window.send = m => new Promise(ok => { const id = 'q' + Math.random(); wait[id] = ok; f.contentWindow.postMessage({ type: 'pxteditor', id, response: true, ...m }, '*'); });
    addEventListener('message', e => { const m = e.data; if (m?.type === 'pxthost') { if (m.action === 'workspaceloaded') window.ready = true; if (m.id) f.contentWindow.postMessage({ type: 'pxthost', id: m.id, success: true, ...(m.action === 'workspacesync' ? { projects: [], editor: {} } : {}) }, '*'); } if (m?.type === 'pxteditor' && wait[m.id]) wait[m.id](m); });
    document.body.append(f);
  });
  await p.waitForFunction(() => window.ready, null, { timeout: 40000 }); await p.waitForTimeout(2500); const f = p.frames()[1];
  const files = { 'main.ts': lab(name), 'main.blocks': '<xml xmlns="http://www.w3.org/1999/xhtml"></xml>', 'README.md': '' }; files['pxt.json'] = JSON.stringify({ name: 'who', description: '', dependencies: { device: '*' }, files: Object.keys(files), preferredEditor: 'tsprj' });
  for (let i = 0; i < 2; i++) { await p.evaluate(text => window.send({ action: 'importproject', project: { text } }), files); await p.waitForTimeout(4000); }
  const blocks = async () => { p.evaluate(() => { window.send({ action: 'switchblocks' }); }); for (let i = 0; i < 24; i++) { await p.waitForTimeout(500); if (await f.evaluate(() => [...document.querySelectorAll('.blocklyBlockCanvas > .blocklyDraggable')].some(g => g.textContent.length > 12))) break; } await p.waitForTimeout(3000); };
  const typed = async () => { p.evaluate(() => { window.send({ action: 'switchjavascript' }); }); await p.waitForTimeout(4000); return f.evaluate(() => window.monaco?.editor.getModels().map(m => m.getValue()).find(t => /sprites\.onOverlap/.test(t)) || [...document.querySelectorAll('.view-line')].map(l => l.textContent).join('\n')); };
  // one stack of blocks on its own: hide the others, and cut round it
  const stack = async (pic, has) => { const q = await f.evaluate(has => { let r = null; for (const g of document.querySelectorAll('.blocklyBlockCanvas > .blocklyDraggable')) { const t = g.textContent.replace(/\s/g, ''); if (!r && t.includes(has)) { g.setAttribute('transform', 'translate(20,20)'); const q = g.getBoundingClientRect(); r = { x: q.x, y: q.y, width: q.width, height: q.height }; } else g.style.visibility = 'hidden'; } return r; }, has); if (!q) return check(false, `${pic}: no such stack`); await p.screenshot({ path: `${out}js-${pic}.png`, clip: { x: q.x - 6, y: q.y - 6, width: Math.min(q.width + 12, 1290 - q.x), height: Math.min(q.height + 12, high - 90 - q.y) } }); check(true, pic); };
  await go({ p, f, blocks, typed, stack, shot: (pic, clip) => p.screenshot({ path: `${out}js-${pic}.png`, clip }) }); await p.close();
}
await Promise.all([
  editor('last', async e => { await e.shot('typed', { x: 360, y: 0, width: 760, height: 560 }); await e.blocks(); await e.p.waitForTimeout(6000); await e.shot('blocks', { x: 360, y: 0, width: 760, height: 560 }); await e.shot('switch', { x: 520, y: 0, width: 440, height: 56 }); check(/sprites\.destroy\(gingerbread\)/.test(await e.typed()), 'plain blocks come back as the same code'); }),
  editor('data', async e => { await e.blocks(); await e.stack('grey', 'functionaddMonster'); check(/monster\.data\.hp = hearts/.test(await e.typed()), 'grey blocks keep the typing'); }, 1500),
  editor('objects', async e => { await e.blocks(); check(/class Monster/.test(await e.typed()), 'a class survives'); }),
  editor('extend', async e => { await e.blocks(); check(/class Monster extends Sprite/.test(await e.typed()), 'a class that extends Sprite survives'); }),
  editor('dict', async e => { await e.blocks(); await e.stack('broken', 'functionaddMonster'); const t = await e.typed(); console.log(t.split('\n').filter(l => /hp\[|key/.test(l)).join('\n')); check(!/hp\["m" \+ monster\.id\] = hearts/.test(t), 'the guide is right: blocks spoil the dictionary'); }, 1500),
].map(j => j.catch(e => check(false, e.message.split('\n')[0]))));
await b.close(); console.log(bad ? `${bad} bad` : 'all good'); process.exit(bad ? 1 : 0);
