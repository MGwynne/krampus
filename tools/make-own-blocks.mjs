// Loads "Your own blocks" into the real MakeCode Arcade editor and photographs what appears.
// Needs the internet: node tools/make-own-blocks.mjs   ->   guide/blocks/own-*.png. Nothing is shared or published.
import { launch } from '../tests/browser.mjs';
import { CUSTOM, GAME, OWN_FILES, SNIPS } from '../guide/lesson/own.mjs';
const out = process.env.OUT || new URL('../guide/blocks/', import.meta.url).pathname, b = await launch(); let bad = 0; const no = m => { bad++; console.log('✖', m); };
const EMPTY = '<xml xmlns="http://www.w3.org/1999/xhtml"></xml>', real = c => c.replace(/tiles\.setCurrentTilemap\([\s\S]*?TileScale\.Sixteen\)\)\n/, '').replace(/myTiles\.transparency16/g, 'sprites.dungeon.floorDark2');
async function editor() {
  const p = await b.newPage({ viewport: { width: 2300, height: 1500 }, deviceScaleFactor: 2 }); await p.setContent('<body style="margin:0"></body>');
  await p.evaluate(() => {
    const f = document.createElement('iframe'), wait = {}; f.src = 'https://arcade.makecode.com/?controller=1&nocookiebanner=1'; f.style.cssText = 'width:100vw;height:100vh;border:0';
    window.send = m => new Promise(ok => { const id = 'q' + Math.random(); wait[id] = ok; f.contentWindow.postMessage({ type: 'pxteditor', id, response: true, ...m }, '*'); });
    addEventListener('message', e => { const m = e.data; if (m?.type === 'pxthost') { if (m.action === 'workspaceloaded') window.ready = true; if (m.id) f.contentWindow.postMessage({ type: 'pxthost', id: m.id, success: true, ...(m.action === 'workspacesync' ? { projects: [], editor: {} } : {}) }, '*'); } else if (m?.type === 'pxteditor') wait[m.id]?.(m); }); document.body.append(f);
  });
  await p.waitForFunction(() => window.ready, null, { timeout: 40000 }); await p.waitForTimeout(2500); const f = p.frames()[1];
  const stacks = () => f.evaluate(() => [...document.querySelectorAll('.blocklyBlockCanvas > .blocklyDraggable')].filter(g => g.closest('.blocklySvg')).map(g => { const q = g.getBoundingClientRect(); return { t: g.textContent.replace(/\s+/g, ' '), x: q.x, y: q.y, width: q.width, height: q.height }; }));
  const load = async (main, custom, to = 'blocks') => {
    const files = { 'main.ts': real(main), 'main.blocks': EMPTY, 'README.md': '', 'custom.ts': custom }; files['pxt.json'] = JSON.stringify({ name: 'own blocks', description: '', dependencies: { device: '*' }, files: Object.keys(files), preferredEditor: 'tsprj' });
    for (let go = 0; go < 4; go++) {   // the first load in a new editor is sometimes lost, so look, and try again
      await p.evaluate(text => window.send({ action: 'importproject', project: { text } }), files); await p.waitForTimeout(3500 + go * 1500); if (to !== 'blocks') return;
      await p.evaluate(() => window.send({ action: 'switchblocks' })); let ok = false; for (let i = 0; i < 12 && !ok; i++) { await p.waitForTimeout(500); ok = (await stacks()).some(s => s.t.length > 12); } if (ok) break;
    }
    await f.addStyleTag({ content: '.blocklyMainBackground{fill:#e4eefb!important;stroke:none!important}.blocklySvg{background:#e4eefb!important}.blocklyScrollbarHorizontal,.blocklyScrollbarVertical,.blocklyFlyoutScrollbar{display:none!important}' });
  };
  const shot = (name, clip) => p.screenshot({ path: `${out}own-${name}.png`, clip });
  const stack = async (name, has) => { let q, was = ''; for (let i = 0; i < 30; i++) { q = (await stacks()).find(s => has.test(s.t)); const now = JSON.stringify(q || ''); if (q && now === was) break; was = now; await p.waitForTimeout(500); } if (!q) return no(`${name}: no such stack: ${(await stacks()).map(s => s.t).join(' || ')}`); if (q.x + q.width > 2300 || q.y + q.height > 1420) return no(`${name} is off the page`); const { t, ...clip } = q; clip.x -= 1; clip.y -= 1; clip.width += 2; clip.height += 2; await shot(name, clip); console.log('✔', name, Math.round(q.width), Math.round(q.height), t.slice(0, 170)); };
  const drawer = async name => { const l = (await f.evaluate(name => { const x = [...document.querySelectorAll('span, div')].filter(x => !x.children.length && x.textContent.trim() === name).map(x => x.getBoundingClientRect()).find(q => q.width); return x && { x: x.x + x.width / 2, y: x.y + x.height / 2 }; }, name)); if (!l) return no('no drawer called ' + name); await p.mouse.click(l.x, l.y); await p.waitForTimeout(1200); const box = await f.evaluate(() => { const q = [...document.querySelectorAll('.blocklyFlyout')].map(g => g.getBoundingClientRect()).filter(q => q.width > 20 && q.height > 20)[0], all = [...document.querySelectorAll('.blocklyFlyout .blocklyDraggable')].map(g => g.getBoundingClientRect()).filter(r => r.width); return q && { x: q.x, y: q.y, right: Math.max(...all.map(r => r.right)), bottom: Math.max(...all.map(r => r.bottom)) }; }); if (!box) return no(`drawer ${name} is empty`); await shot(`drawer-${name.toLowerCase()}`, { x: box.x, y: box.y, width: box.right - box.x + 20, height: box.bottom - box.y + 20 }); console.log('✔ drawer', name); await p.keyboard.press('Escape'); };
  return { p, f, load, stack, stacks, shot, drawer };
}
const only = process.argv.slice(2), jobs = {
  probe: async e => {   // what the editor does with typed code: grey block, or "Oops"?
    const T = { classNoStart: 'class Snowman {\n    hats: number\n    constructor() {\n        this.hats = 3\n    }\n}\nlet frosty = new Snowman()\ninfo.setScore(frosty.hats)', class: SNIPS.class, arrow: 'let twice = (n: number) => n * 2\ninfo.setScore(twice(4))', wrongType: 'krampus.stomp("very hard")', typo: 'krampus.stmop(4)', bracket: 'krampus.stomp(4' }, all = Object.entries(T), part = Number(process.env.PART || 0);
    for (const [n, c] of all.filter((_, i) => i % 2 === part)) { await e.load(c + '\n', CUSTOM, 'js'); await e.p.waitForTimeout(1500); e.p.evaluate(() => { window.send({ action: 'switchblocks' }); }); await e.p.waitForTimeout(3500); const o = await e.f.getByText('Stay in JavaScript').locator('visible=true').count(), why = await e.f.evaluate(() => (window.monaco?.editor.getModelMarkers({}) || []).map(m => m.message)); await e.p.screenshot({ path: `${process.env.LOOK}/pr-${n}.png`, clip: { x: 350, y: 0, width: 900, height: 620 } }); console.log(n, o ? 'OOPS' : 'converted', JSON.stringify(why)); if (o) await e.f.getByText('Stay in JavaScript').locator('visible=true').first().click({ timeout: 5000 }); } },
  game: async e => {
    await e.load(OWN_FILES['main.ts'], CUSTOM); for (const [n, has] of [['start', /hunts/], ['use', /use up/], ['next', /choose the next/], ['hit', /hurt by/], ['ouch', /dashing.*stomp/]]) await e.stack(n, has);
    const grey = (await e.stacks()).filter(s => /\w\((?!hex)[^)]*\)/.test(s.t.replace(/tiles\.createTilemap\S*.*?…/, ''))); if (grey.length) no(`grey code: ${grey.map(g => g.t)}`);
  },
  drawers: async e => {
    await e.load(OWN_FILES['main.ts'], CUSTOM); await e.stack('ouch', /dashing.*stomp/);
    const l = e.f.locator('.blocklyBlockCanvas text', { hasText: 'dashing' }).first(); await l.click({ force: true }); await e.p.waitForTimeout(700); const q = await l.boundingBox(); await e.shot('menu', { x: q.x - 330, y: q.y - 20, width: 480, height: 260 });
    await e.load(SNIPS.feel.code, CUSTOM); await e.f.addStyleTag({ content: '.blocklySvg > .blocklyWorkspace > .blocklyBlockCanvas{visibility:hidden}' });
    for (const n of ['Krampus', 'Monsters', 'Bag']) await e.drawer(n);
  },
  small: async e => { for (const [n, { code }] of Object.entries(SNIPS).filter(([, v]) => v.code)) { await e.load(code, CUSTOM); if (n === 'kind') await e.stack(n, /Boss/); else if (n === 'team') await e.stack(n, /all monsters/); else if (n === 'stomp') await e.stack(n, /stomp/); else await e.stack(n, { feel: /feels/, grey: /card\.count/ }[n]); if (n === 'grey') console.log((await e.stacks()).map(s => s.t)); } },
  oops: async e => {
    await e.load(SNIPS.stomp.code, CUSTOM, 'js'); await e.p.setViewportSize({ width: 1180, height: 820 }); await e.f.getByText('Explorer', { exact: true }).locator('visible=true').first().click(); await e.p.waitForTimeout(1000); await e.shot('explorer', { x: 12, y: 626, width: 332, height: 120 });
    await e.p.screenshot({ path: `${process.env.LOOK || out}/look-js.png` }); await e.f.locator('[aria-label*="ustom"], .explorer-add, .filemenu button, [title*="dd"]').locator('visible=true').first().click({ timeout: 5000 }).catch(x => no('no + button: ' + x.message.slice(0, 80))); await e.p.waitForTimeout(1000); await e.p.screenshot({ path: `${process.env.LOOK || out}/look-plus.png` }); await e.p.keyboard.press('Escape');
    await e.load(SNIPS.class + '\n', CUSTOM, 'js'); await e.p.evaluate(() => { window.send({ action: 'switchblocks' }); }); await e.f.getByText('Stay in JavaScript').locator('visible=true').first().waitFor({ timeout: 15000 }); await e.p.waitForTimeout(600); await e.p.screenshot({ path: `${process.env.LOOK || out}/look-oops.png` });
    const m = await e.f.locator('.common-modal, .ui.modal.active, [role=dialog]').locator('visible=true').first().boundingBox(); if (m) await e.shot('oops', m); console.log('✔ oops');
  } };
await Promise.all(Object.entries(jobs).filter(([k]) => only.length ? only.includes(k) : k !== 'probe').map(async ([k, f]) => { try { await f(await editor()); } catch (x) { no(`${k}: ${x.message.split('\n')[0]}`); } })); await b.close(); console.log(bad ? `${bad} bad` : 'all good'); process.exit(bad ? 1 : 0);
