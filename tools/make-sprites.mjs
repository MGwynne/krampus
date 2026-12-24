// Saves the game's characters and rooms as pictures you can upload to Scratch.
// Start the server (./play.sh), then: node tools/make-sprites.mjs
import { writeFileSync } from 'node:fs';
import { launch, BASE } from '../tests/browser.mjs';
const out = new URL('../guide/sprites/', import.meta.url).pathname, b = await launch();
const characters = async () => {
  const p = await b.newPage(); await p.goto(`${BASE}/sprites.html`); await p.waitForFunction(() => document.title === 'ready');
  const save = async (file, ...a) => writeFileSync(`${out}${file}.png`, Buffer.from((await p.evaluate(x => window.sprite(...x), a)).split(',')[1], 'base64'));
  for (const f of ['down', 'up', 'left', 'right']) for (const k of ['stand', 'walk1', 'walk2', 'attack']) await save(`elf-${f}-${k}`, 'elf', f, k);
  for (const m of ['grunt', 'sprite', 'nutcracker', 'pudding', 'turkey', 'gremlin', 'king', 'general', 'mimic', 'terror', 'krampus']) for (const [f, k] of [['down', 'stand'], ['left', 'stand'], ['right', 'stand'], ['down', 'attack']]) await save(`${m}-${k === 'attack' ? 'attack' : f}`, m, f, k);
  for (const m of ['chest', 'key', 'gift', 'heart', 'peppermint', 'pie']) await save(m, m); await save('chest-open', 'chest', 'down', 'open');
};
const rooms = async () => {
  const p = await b.newPage({ viewport: { width: 960, height: 720 } }); await p.goto(`${BASE}/?manual`);
  const shot = async (file, f, room, keep) => { await p.evaluate(([fl, r, all]) => { const k = window.krampus; k.jump(fl, r, 'snowball'); for (let i = 0; i < (all ? 215 : 70); i++) k.step(1 / 60); if (!all) { k.player.root.visible = false; k.enemies.forEach(e => { e.root.visible = false; }); document.getElementById('hud').style.visibility = 'hidden'; } else document.getElementById('hud').style.visibility = ''; for (const i of ['banner', 'toast']) document.getElementById(i).style.display = 'none'; document.getElementById('corner').style.visibility = all ? '' : 'hidden'; k.draw(0.02); }, [f, room, keep]); await p.waitForTimeout(250); await p.screenshot({ path: `${out}${file}.png` }); };
  for (let f = 1; f <= 5; f++) { await shot(`room-floor${f}`, f, ['hall', 'shop', 'pantry', 'larder', 'burrow'][f - 1]); await shot(`room-boss${f}`, f, 'boss'); }
  await shot('screenshot', 1, 'hall', true);
};
await Promise.all([characters(), rooms()]); await b.close();
