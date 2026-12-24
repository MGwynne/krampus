// Builds every MakeCode program in the guide with the real MakeCode compiler, then plays the first level in the real
// simulator. Needs the internet, so it is not part of "npm test". Run: npm run lesson   (SHOTS=dir also saves pictures)
import { launch } from './browser.mjs';
import { STEPS, program, pieces } from '../guide/lesson/steps.mjs';
import { IDEAS } from '../guide/lesson/ideas.mjs';
import { mkdirSync, writeFileSync } from 'node:fs'; import { spawn, execFile } from 'node:child_process';
const here = new URL('.', import.meta.url).pathname, work = `${process.env.WORK || here + '.lesson'}/`, cli = here + 'node_modules/makecode/makecode', sleep = ms => new Promise(r => setTimeout(r, ms));
const clear = Array(16).fill('. '.repeat(16)).join('\n'); let failed = 0; const say = (ok, name, more = '') => { if (!ok) failed++; console.log(ok ? '✔' : '✖', name, more); };
function project(name, code) {
  const dir = `${work}${name}/`; mkdirSync(dir, { recursive: true });
  const files = { 'main.ts': code, 'README.md': '', 'main.blocks': '<xml xmlns="http://www.w3.org/1999/xhtml"></xml>', 'tilemap.g.ts': `namespace myTiles {\n    //% blockIdentity=images._tile\n    export const transparency16 = img\`\n${clear}\n\`\n}\n` };
  files['pxt.json'] = JSON.stringify({ name, version: '0.0.1', description: '', dependencies: { device: '*', 'status-bar': 'github:jwunderl/pxt-status-bar#v0.4.2' }, files: Object.keys(files), preferredEditor: 'blocksprj', targetVersions: { target: '2.0.0' } });
  for (const [f, t] of Object.entries(files)) writeFileSync(dir + f, t); return dir;
}
const build = (name, code, again = true) => new Promise(done => execFile(process.execPath, [cli, 'build', '-j', '--always-built'], { cwd: project(name, code), timeout: 80000 }, (e, out, err) => { const ok = /Build OK/.test(out); if (!ok && again && !/error TS/.test(out + err)) return setTimeout(() => build(name, code, false).then(done), 1500);   // a download hiccup, not our code
  say(ok, `compiles: ${name}`, ok ? '' : (out + err).slice(-700)); done(); }));
let port = 7200;
async function play(b, name, code, go, again = true) {
  const dir = project('play-' + name, code + `\ngame.onUpdateInterval(100, function () {\n    let s = "P " + game.runtime() + " " + Math.round(elf.x) + " " + Math.round(elf.y) + " " + info.life() + " " + info.score()\n    for (let m of sprites.allOfKind(SpriteKind.Enemy)) s += " " + Math.round(m.x) + "," + Math.round(m.y) + "," + (m.vx || m.vy ? 1 : 0)\n    console.log(s)\n})\n`), at = port++;
  const srv = spawn(process.execPath, [cli, 'serve', '--port', String(at)], { cwd: dir }); let out = ''; srv.stdout.on('data', d => { out += d; }); srv.stderr.on('data', d => { out += d; }); let p;
  try {
    for (let i = 0; i < 200 && !/Build (OK|failed)/.test(out); i++) await sleep(250);
    if (!/Build OK/.test(out)) throw new Error(out.slice(-400));
    p = await b.newPage({ viewport: { width: 760, height: 620 } }); const log = [];
    p.on('console', m => { const t = m.text().split('l>P ')[1]; if (t) { const [time, x, y, life, score, ...ms] = t.trim().split(' '); log.push({ t: +time, x: +x, y: +y, life: +life, score: +score, m: ms.map(q => { const [mx, my, v] = q.split(',').map(Number); return { x: mx, y: my, moving: !!v }; }) }); } });
    await p.goto(`http://127.0.0.1:${at}/`); for (let i = 0; i < 120 && !log.length; i++) await sleep(250); if (!log.length) throw new Error('the simulator said nothing');
    await p.mouse.click(300, 560);
    const shot = async n => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${n}.png`, clip: { x: 146, y: 66, width: 434, height: 326 } }); };
    const r = await go({ p, log, now: () => log.at(-1), shot, hold: async (k, ms) => { await p.keyboard.down(k); await sleep(ms); await p.keyboard.up(k); }, until: async (f, ms) => { for (let t = 0; t < ms; t += 50) { if (f(log.at(-1))) return true; await sleep(50); } return false; } });
    say(r === true, `plays: ${name}`, r === true ? '' : JSON.stringify(r));
  } catch (e) { if (again && /Build failed/.test(e.message)) { srv.kill(); await sleep(1500); return play(b, name, code, go, false); } say(false, `plays: ${name}`, e.message.slice(0, 400)); } finally { srv.kill(); await p?.close(); }
}
const pool = async (n, jobs) => { if (process.argv[3]) jobs = jobs.filter(j => String(j).includes(`'${process.argv[3]}'`)); await Promise.all(Array.from({ length: n }, async () => { while (jobs.length) await jobs.shift()(); })); };
const only = process.argv[2];
if (only !== 'play') await pool(4, [...STEPS.map((s, i) => () => build(`${i + 1}-${s.id}`, program(i + 1))), ...Object.entries(IDEAS).map(([k, v]) => () => build(`idea-${k}`, `${v.before}\n${v.code}\n`))]);
if (only !== 'build') {
  const b = await launch(), noPause = c => c.replace('    pause(1000)\n', '');
  // A small robot for the finished level: walk at the nearest monster, face it, swing.
  const fight = async g => {
    const t0 = Date.now(); let held = null, stuck = false; const want = async k => { if (k === held) return; if (held) await g.p.keyboard.up(held); held = k; if (k) await g.p.keyboard.down(k); };
    while (Date.now() - t0 < 60000 && g.now().m.length) { const s = g.now(), m = [...s.m].sort((a, c) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(c.x - s.x, c.y - s.y))[0], dx = m.x - s.x, dy = m.y - s.y; const k = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'ArrowRight' : 'ArrowLeft') : (dy > 0 ? 'ArrowDown' : 'ArrowUp'); if (Math.hypot(dx, dy) < 34) { await want(null); await g.hold(k, 25); await g.hold('z', 40); await sleep(60); } else { await g.hold(stuck ? (k.length > 9 ? 'ArrowUp' : 'ArrowRight') : k, 110); await sleep(110); const z = g.now(); stuck = !stuck && Math.hypot(z.x - s.x, z.y - s.y) < 2; } }
    await want(null); return g.now().m.length === 0;
  };
  await pool(3, [
    () => play(b, 'walk', program(1), async g => { const x = g.now().x; await g.hold('ArrowRight', 500); await sleep(200); await g.shot('walk'); return g.now().x > x + 15 || g.now(); }),
    () => play(b, 'room', program(2), async g => { await sleep(500); await g.shot('room'); await g.hold('ArrowLeft', 1500); await sleep(200); return g.now().x === 24 || g.now(); }),
    () => play(b, 'chase', program(3), async g => { const x = g.now().m[0].x; await sleep(2500); await g.shot('chase'); return g.now().m[0].x < x - 40 || g.now(); }),
    () => play(b, 'ouch', program(4), async g => { await g.until(s => s.life === 2, 9000); const a = g.now().t; await g.shot('ouch'); await g.until(s => s.life === 1, 4000); const gap = g.now().t - a; return gap > 850 && gap < 1300 || { gap }; }),
    () => play(b, 'ouch-without-pause', noPause(program(4)), async g => { await sleep(8000); const z = g.now(); return z.life === 3 && z.m[0].x - z.x < 22 || z; }),   // from 3 lives to Game Over between two reports
    () => play(b, 'hit', program(6), async g => { await g.until(s => s.m[0].x - s.x < 26, 9000); await g.p.keyboard.down('z'); await sleep(110); await g.shot('hit'); await g.p.keyboard.up('z'); await sleep(500); return g.now().score === 10 && !g.now().m.length || g.now(); }),
    () => play(b, 'two-gingerbreads', program(7), async g => { await sleep(2500); await g.shot('function'); return g.now().m.length === 2 || g.now(); }),
    () => play(b, 'pie', program(8), async g => { const xs = new Set(); for (let i = 0; i < 30; i++) { xs.add(Math.sign(g.now().m[2].x - (g.log.at(-3)?.m[2]?.x ?? 0))); await sleep(120); } await g.shot('pie'); return xs.has(1) && xs.has(-1) || [...xs]; }),
    () => play(b, 'whole-level', program(10).replace('info.setLife(3)', 'info.setLife(9)'), async g => {
      await sleep(1000); if (!await fight(g)) return { stillAlive: g.now() }; await sleep(500); const n = g.log.length; if (g.now().score !== 30) return g.now();
      const s = () => g.now(), to = { x: 216, y: 88 }; let turn = 0;           // now walk to the stairs, roughly, as a person would
      for (let i = 0; i < 80; i++) { const seen = g.log.length; await sleep(280); if (g.log.length === seen) break;   // reports stop at Game Over
        const dx = to.x - s().x, dy = to.y - s().y; const old = s(); await g.hold(Math.abs(dy) > 5 !== !!turn ? (dy > 0 ? 'ArrowDown' : 'ArrowUp') : (dx > 0 ? 'ArrowRight' : 'ArrowLeft'), 110); await sleep(110); if (Math.hypot(s().x - old.x, s().y - old.y) < 2) turn ^= 1; }
      await sleep(1200); await g.shot('win'); const size = g.log.length; await sleep(800); return g.log.length === size || { notFinished: s() };
    }),
    () => play(b, 'health-bars', program(9), async g => { await g.until(s => s.m[0].x - s.x < 62, 9000); await g.shot('health'); return g.now().m.length === 3 || g.now(); }),
    () => play(b, 'stairs-appear', `${program(10)}\nfor (let m of sprites.allOfKind(SpriteKind.Enemy)) m.destroy()\ninfo.setScore(30)\nelf.x = 176\n`, async g => { await sleep(900); await g.shot('stairs'); return !g.now().m.length || g.now(); }),
    () => play(b, 'brain-stops-to-warn', `${IDEAS.brain.before.replace('let elf: Sprite = null', 'let elf = sprites.create(img`2`, SpriteKind.Player)').replace('let monster: Sprite = null', 'let monster = sprites.create(img`4`, SpriteKind.Enemy)')}\nmonster.x = 150\n${IDEAS.brain.code}`, async g => { if (!await g.until(s => s.m[0].moving, 3000)) return 'never walked'; const t = g.now().t; await g.until(s => !s.m[0].moving, 5000); const w = g.now().t - t; return w > 1500 && w < 2600 || { w }; }),
  ]); await b.close();
}
console.log(failed ? `${failed} failed` : 'all good'); process.exit(failed ? 1 : 0);
