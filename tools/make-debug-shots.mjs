// Loads the "name that moved" bug into the real MakeCode Arcade editor, turns on its debugger, and photographs what it says.
// Needs the internet: node tools/make-debug-shots.mjs   ->   guide/blocks/debug-*.png. Nothing is shared or published.
import { launch } from '../tests/browser.mjs';
import { lab } from '../guide/lesson/who.mjs';
const out = process.env.OUT || new URL('../guide/blocks/', import.meta.url).pathname, b = await launch(), p = await b.newPage({ viewport: { width: 1500, height: 900 }, deviceScaleFactor: 2 });
await p.setContent('<body style="margin:0"></body>');
await p.evaluate(() => {
  const f = document.createElement('iframe'), wait = {}; f.src = 'https://arcade.makecode.com/?controller=1&nocookiebanner=1'; f.style.cssText = 'width:100vw;height:100vh;border:0';
  window.send = m => new Promise(ok => { const id = 'q' + Math.random(); wait[id] = ok; f.contentWindow.postMessage({ type: 'pxteditor', id, response: true, ...m }, '*'); });
  addEventListener('message', e => { const m = e.data; if (m?.type === 'pxthost') { if (m.action === 'workspaceloaded') window.ready = true; if (m.id) f.contentWindow.postMessage({ type: 'pxthost', id: m.id, success: true, ...(m.action === 'workspacesync' ? { projects: [], editor: {} } : {}) }, '*'); } if (m?.type === 'pxteditor' && wait[m.id]) wait[m.id](m); });
  document.body.append(f);
});
await p.waitForFunction(() => window.ready, null, { timeout: 40000 }); await p.waitForTimeout(2500); const f = p.frames()[1];
const files = { 'main.ts': lab('last').replace('elf.setPosition(40, 60)', 'elf.setPosition(88, 60)'), 'main.blocks': '<xml xmlns="http://www.w3.org/1999/xhtml"></xml>', 'README.md': '' }; files['pxt.json'] = JSON.stringify({ name: 'who', description: '', dependencies: { device: '*' }, files: Object.keys(files), preferredEditor: 'tsprj' });
const stacks = () => f.evaluate(() => [...document.querySelectorAll('.blocklyBlockCanvas > .blocklyDraggable')].map(g => { const q = g.getBoundingClientRect(); return { t: g.textContent.replace(/\s+/g, ' '), x: q.x, y: q.y, width: q.width, height: q.height }; }));
for (let go = 0; go < 4; go++) { await p.evaluate(text => window.send({ action: 'importproject', project: { text } }), files); await p.waitForTimeout(3500 + go * 1500); await p.evaluate(() => window.send({ action: 'switchblocks' })); let ok = false; for (let i = 0; i < 12 && !ok; i++) { await p.waitForTimeout(500); ok = (await stacks()).some(s => s.t.length > 12); } if (ok) break; }
await p.waitForTimeout(4000);

const shot = (name, x, y, width, height) => p.screenshot({ path: `${out}debug-${name}.png`, clip: { x, y, width, height } });
await shot('bug', 30, 470, 295, 60);
await f.locator('.debug-button').locator('visible=true').first().click(); await p.waitForTimeout(3000);
// Put a breakpoint on "destroy gingerbread", inside the overlap stack.
const dot = await f.evaluate(() => { const g = [...document.querySelectorAll('.blocklyBlockCanvas .blocklyDraggable')].filter(g => g.textContent.replace(/\s/g, '') === 'gingerbreaddestroy').at(-1), c = g?.querySelector('.blocklyBreakpointSymbol')?.getBoundingClientRect(); return c && { x: c.x + c.width / 2, y: c.y + c.height / 2 }; });
if (!dot) throw new Error('no dot on "destroy gingerbread"'); await p.mouse.click(dot.x, dot.y); await p.waitForTimeout(800); const tool = async i => { await p.mouse.click([0, 405, 450, 490, 528][i], 88); await p.waitForTimeout(2500); }; await shot('tools', 352, 65, 230, 46); await shot('dot', 838, 98, 648, 174);
await tool(2);
await p.mouse.move(303, 371); await p.mouse.down(); await p.waitForTimeout(250); await p.mouse.up(); await p.waitForTimeout(3000);
await shot('stopped', 0, 64, 1500, 400);
const row = n => f.locator(`.varname[title="${n}"]`).first(), open = async n => { await row(n).click(); await p.waitForTimeout(1200); };
await open('otherSprite'); await shot('other', 352, 114, 230, 157); await open('otherSprite'); await open('gingerbread'); await shot('ginger', 352, 114, 230, 184);
const y = await f.evaluate(() => [...document.querySelectorAll('.debugvariables [role=listitem]')].map(r => r.textContent).filter(t => /^y:/.test(t))); console.log(y[0] === 'y:95' ? 'all good' : `gingerbread should be the newest one, at y 95, but it says ${y}`);
if (process.env.PROBE) { await f.locator('.exit-debugmode-btn').first().click(); await p.waitForTimeout(2500); await f.locator('[data-ns="advancedcollapsed"]').first().click(); await p.waitForTimeout(1000); console.log(await f.evaluate(() => [...document.querySelectorAll('.blocklyTreeLabel')].map(q => q.textContent).join(', '))); }
await b.close(); process.exit(y[0] === 'y:95' ? 0 : 1);
