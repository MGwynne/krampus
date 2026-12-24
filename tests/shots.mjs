// Pictures for looking at:  node shots.mjs OUTDIR [models|rooms|all]
import { launch, BASE } from './browser.mjs';
const [out, what = 'all'] = process.argv.slice(2), errors = [], browser = await launch();
const watch = (page, name) => { page.on('pageerror', e => errors.push(`${name}: ${e.message}`)); page.on('console', m => m.type() === 'error' && errors.push(`${name}: ${m.text()}`)); };
const models = async () => {
  const page = await browser.newPage(); watch(page, 'gallery');
  for (const [name, m, extra = ''] of [['elf', 'elf'], ['floor1', 'grunt,sprite,king'], ['floor2', 'nutcracker,general'], ['floor3', 'pudding,mimic'], ['hidden', 'pudding', '&hidden=1'], ['floor4', 'turkey,terror'], ['floor5', 'gremlin,sproutling,krampus'], ['things', 'chest,key,gift,carrot,heart,peppermint,pie', '&view=front,top']]) {
    await page.setViewportSize({ width: 1200, height: 320 * m.split(',').length }); await page.goto(`${BASE}/gallery.html?m=${m}${extra}`);
    await page.waitForFunction(() => document.title === 'ready'); await page.screenshot({ path: `${out}/model-${name}.png` });
  }
};
const rooms = async floors => {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } }); watch(page, `floors ${floors}`);
  await page.goto(`${BASE}/?manual`);
  if (floors.includes(1)) { await page.evaluate(() => window.krampus.draw(0.02)); await page.screenshot({ path: `${out}/title.png` }); }
  for (const f of floors) for (const [room, name, steps] of [[null, 'start', 70], ['boss', 'boss', 260], ['boss', 'boss-fight', 460], [['guard', 'shop', 'pantry', 'cavern', 'roots'][f - 1], 'fight', 260], [['guard', 'switches', 'stove', 'maze', 'roots'][f - 1], 'room', 75]]) {
    await page.evaluate(([fl, r, n]) => { const k = window.krampus; k.jump(fl, r, 'snowball'); for (let i = 0; i < n; i++) { if (k.player) k.player.s.health = k.player.s.maxHealth; k.step(1 / 60); } document.getElementById('banner').classList.remove('on'); k.draw(0.02); }, [f, room, steps]);
    await page.waitForTimeout(350); await page.screenshot({ path: `${out}/floor${f}-${name}.png` });
  }
};
const extras = async () => {
  const page = await browser.newPage({ viewport: { width: 1180, height: 820 } }); watch(page, 'extras'); await page.goto(`${BASE}/?manual`);
  const scene = async (name, fn) => { await page.evaluate(`(${fn})(window.krampus, n => { for (let i = 0; i < n; i++) window.krampus.step(1 / 60); })`); await page.waitForTimeout(350); await page.screenshot({ path: `${out}/extra-${name}.png` }); };
  const show = "k.draw(0.02);";
  await scene('chest-exit', `(k, go) => { k.jump(1, 'boss'); go(70); k.levelUps = 0; k.boss.hurt(9999, 'magic', 0, 0); go(260); k.levelUps = 0; k.hud.open(null); k.state = 'playing'; go(100); k.player.x = -1.8; k.player.z = 1.7; go(3); ${show} }`);
  await scene('mimics-awake', `(k, go) => { k.jump(3, 'boss'); go(70); k.stats.health = k.stats.maxHealth = 9999; k.player.x = 3; k.player.z = 1; for (const x of [-4, -2]) k.addEnemy('pudding', x, 1).set('approach'); k.addEnemy('sproutling', 5, 2); k.addEnemy('gremlin', 6, 0); go(230); ${show} }`);
  await scene('facings', `(k, go) => { k.jump(2, 'boss'); go(70); [...k.enemies].forEach(e => k.scene.remove(e.root)); k.enemies = []; k.boss = null; ['grunt', 'nutcracker', 'turkey', 'gremlin', 'sprite'].forEach((t, r) => [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((a, c) => { const e = k.addEnemy(t, -7 + c * 2.2, -4 + r * 2); e.angle = a; e.set('rest'); e.t = -99; for (let i = 0; i < 40; i++) e.pose(1 / 60); })); k.player.x = 6; k.player.z = 0; ${show} }`);
  await scene('items', `(k, go) => { k.jump(4, 'maze', 'peppermint'); go(70); k.player.x = -1; k.player.z = 2; k.input.press('item'); go(20); k.stats.item = 'shield'; k.player.itemWait = 0; k.input.press('item'); go(8); k.dropHeart(1, 0); go(5); ${show} }`);
  await scene('levelup', `(k, go) => { k.jump(1, null, 'heart'); go(70); k.player.gainXp(100); go(5); ${show} }`);
  await scene('touch', `(k, go) => { document.getElementById('btn-touch').click(); k.jump(4, 'cavern', 'shield'); go(200); ${show} }`);
};
await Promise.all([what === 'extras' && extras(), what === 'extras' ? null : what !== 'rooms' && models(), !['models', 'extras'].includes(what) && rooms([1, 2]), !['models', 'extras'].includes(what) && rooms([3, 4, 5])]);
await browser.close(); console.log(errors.length ? errors.join('\n') : 'no page errors');
