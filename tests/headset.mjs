// The tests of both games in a headset use this. Meta's own simulator (iwer) pretends to be a Quest 3, so the real WebXR code runs, hands and all.
import test, { before, after } from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { launch, BASE } from './browser.mjs';
const SIM = createRequire(import.meta.url).resolve('iwer').replace(/\/(lib|build)\/.*$/, '/build/iwer.min.js'), SHOTS = process.env.SHOTS;
let b; before(async () => { b = await launch(); }); after(() => b.close());
// game: the name of the game on the page (window.krampus). folder: where it lives.
export const checks = (game, folder) => (name, path, fn, { sim = true, store } = {}) => test(name, async () => {
  const c = await b.newContext({ viewport: { width: 1000, height: 1000 } }), p = await c.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text()) && errors.push(m.text())); p.setDefaultTimeout(8000);
  if (store) await p.addInitScript(s => { if (!localStorage.getItem('seeded')) { localStorage.setItem('seeded', 1); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); } }, store);
  if (sim) { await p.addInitScript({ path: SIM }); await p.addInitScript(() => { const d = window.quest = new IWER.XRDevice(IWER.metaQuest3); d.installRuntime({ forceInstall: true }); d.stereoEnabled = false; d.position.set(0, 1.6, 0); d.controllers.right.position.set(0.25, 1.25, -0.4); d.controllers.left.position.set(-0.25, 1.25, -0.4); }); }
  p.frames = (n = 3) => p.evaluate(async n => { const r = window.game.renderer, at = r.info.render.frame, t = performance.now(); while (r.info.render.frame < at + n && performance.now() - t < 6000) await new Promise(ok => setTimeout(ok, 8)); }, n);
  p.run = async s => { await p.evaluate(s => { for (let i = 0; i < s * 60; i++) game.step(1 / 60); }, s); await p.frames(); };
  p.press = async (side, id) => { await p.evaluate(([s, i]) => quest.controllers[s].updateButtonValue(i, 1), [side, id]); await p.frames(); await p.evaluate(([s, i]) => quest.controllers[s].updateButtonValue(i, 0), [side, id]); await p.frames(); };
  p.stick = async (side, x, y) => { await p.evaluate(([s, x, y]) => quest.controllers[s].updateAxes('thumbstick', x, y), [side, x, y]); await p.frames(); };
  // Point the right hand at a button of the floating menu, as a person would.
  p.aim = async name => { await p.frames(); const ok = await p.evaluate(name => { const v = game.vr, s = v.spots.find(s => s.name.includes(name)); if (!s) return v.spots.map(s => s.name).join(', ') || 'no buttons'; const m = v.menu.mesh, at = m.position.clone().set(((s.l + s.w / 2) / 1024 - 0.5) * 1.5, (0.5 - (s.t + s.h / 2) / 1024) * 1.5, 0).applyQuaternion(m.quaternion).add(m.position), h = quest.controllers.right, from = at.clone().set(h.position.x, h.position.y, h.position.z), q = m.quaternion.clone().setFromUnitVectors(at.clone().set(0, 0, -1), at.clone().sub(from).normalize()); h.quaternion.set(q.x, q.y, q.z, q.w); return true; }, name); assert.equal(ok, true, `${name}: ${ok}`); await p.frames(); };
  p.choose = async name => { await p.aim(name); await p.waitForTimeout(420); await p.press('right', 'trigger'); };
  p.shot = async name => { if (SHOTS) { await p.frames(); await p.screenshot({ path: `${SHOTS}/vr-${name}.png` }); } };
  p.enter = async (id = '#btn-vr') => { if (id) await p.click(id); else await p.evaluate(() => { game.vr.start(); }); await p.waitForFunction(() => game.vr?.on); await p.frames(); };
  try { await p.goto(`${BASE}/${folder}/${path}`); await p.waitForFunction(([g, sim]) => window[g] && (!sim || window[g].vr), [game, sim]); await p.evaluate(g => { window.game = window[g]; }, game); await fn(p); assert.deepEqual(errors, []); } finally { await c.close(); }
});

