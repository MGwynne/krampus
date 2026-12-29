// Builds every MakeCode program in the guide with the real MakeCode compiler, then plays the first level in the real
// simulator. Needs the internet, so it is not part of "npm test". Run: npm run lesson   (SHOTS=dir also saves pictures)
import { launch } from './browser.mjs';
import { STEPS, program, pieces } from '../guide/lesson/steps.mjs';
import { IDEAS } from '../guide/lesson/ideas.mjs';
import { GROW, growProgram, FILES, OWN, EXTRA_TILES } from '../guide/lesson/grow.mjs';
import { OWN_FILES, SNIPS, STOMP, FEELING, MOOD, MONSTER, MONSTERS, CUSTOM } from '../guide/lesson/own.mjs';
import { LABS, lab, SHEET } from '../guide/lesson/who.mjs';
import { ART, MORE } from '../guide/lesson/art.mjs';
import { mkdirSync, writeFileSync } from 'node:fs'; import { spawn, execFile } from 'node:child_process';
const here = new URL('.', import.meta.url).pathname, work = `${process.env.WORK || here + '.lesson'}/`, cli = here + 'node_modules/makecode/makecode', sleep = ms => new Promise(r => setTimeout(r, ms));
const clear = Array(16).fill('. '.repeat(16)).join('\n'); let failed = 0; const say = (ok, name, more = '') => { if (!ok) failed++; console.log(ok ? '✔' : '✖', name, more); };
function project(name, code) {
  const dir = `${work}${name}/`; mkdirSync(dir, { recursive: true });
  const files = { ...(typeof code === 'string' ? { 'main.ts': code } : code), 'README.md': '', 'main.blocks': '<xml xmlns="http://www.w3.org/1999/xhtml"></xml>', 'tilemap.g.ts': `namespace myTiles {\n    //% blockIdentity=images._tile\n    export const transparency16 = img\`\n${clear}\n\`\n${EXTRA_TILES.map((n, i) => `    //% blockIdentity=images._tile\n    export const tile${i + 1} = img\`\n${({ ...ART, ...MORE })[n].map(q => q.join(' ')).join('\n')}\n\``).join('\n')}\n}\n` };
  files['pxt.json'] = JSON.stringify({ name, version: '0.0.1', description: '', dependencies: { device: '*', 'status-bar': 'github:jwunderl/pxt-status-bar#v0.4.2', 'arcade-sprite-data': 'github:microsoft/arcade-sprite-data#v0.2.1' }, files: Object.keys(files), preferredEditor: 'blocksprj', targetVersions: { target: '2.0.0' } });
  for (const [f, t] of Object.entries(files)) writeFileSync(dir + f, t); return dir;
}
const build = (name, code, again = true) => new Promise(done => execFile(process.execPath, [cli, 'build', '-j', '--always-built'], { cwd: project(name, code), timeout: 80000 }, (e, out, err) => { const ok = /Build OK/.test(out); if (!ok && again && !/error TS/.test(out + err)) return setTimeout(() => build(name, code, false).then(done), 1500);   // a download hiccup, not our code
  say(ok, `compiles: ${name}`, ok ? '' : (out + err).slice(-700)); done(); }));
let port = Number(process.env.PORT) || 7200;
const both = (code, more) => typeof code === 'string' ? code + more : { ...code, 'main.ts': code['main.ts'] + more };
async function play(b, name, code, go, again = true, extra = '""') {
  const dir = project('play-' + name, both(code, `\ngame.onUpdateInterval(100, function () {\n    let s = "P " + game.runtime() + " " + Math.round(elf.x) + " " + Math.round(elf.y) + " " + info.life() + " " + info.score()\n    for (let m of sprites.allOfKind(SpriteKind.Enemy)) s += " " + Math.round(m.x) + "," + Math.round(m.y) + "," + (m.vx || m.vy ? 1 : 0)\n    console.log(s)\n    console.log("Q " + ${extra})\n})\n`)), at = port++;
  const srv = spawn(process.execPath, [cli, 'serve', '--port', String(at)], { cwd: dir }); let out = ''; srv.stdout.on('data', d => { out += d; }); srv.stderr.on('data', d => { out += d; }); let p;
  try {
    for (let i = 0; i < 200 && !/Build (OK|failed)/.test(out); i++) await sleep(250);
    if (!/Build OK/.test(out)) throw new Error(out.slice(-400));
    p = await b.newPage({ viewport: { width: 760, height: 620 } }); const log = [], more = [];
    p.on('console', m => { const q = m.text().split('l>Q ')[1]; if (q !== undefined) more.push(q.trim()); const t = m.text().split('l>P ')[1]; if (t) { const [time, x, y, life, score, ...ms] = t.trim().split(' '); log.push({ t: +time, x: +x, y: +y, life: +life, score: +score, m: ms.map(q => { const [mx, my, v] = q.split(',').map(Number); return { x: mx, y: my, moving: !!v }; }) }); } });
    await p.goto(`http://127.0.0.1:${at}/`); for (let i = 0; i < 120 && !log.length; i++) await sleep(250); if (!log.length) throw new Error('the simulator said nothing');
    await p.mouse.click(300, 560);
    const shot = async n => { if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/${n}.png`, clip: { x: 146, y: 66, width: 434, height: 326 } }); };
    const r = await go({ p, log, now: () => log.at(-1), more: () => more.at(-1), shot, hold: async (k, ms) => { await p.keyboard.down(k); await sleep(ms); await p.keyboard.up(k); }, until: async (f, ms) => { for (let t = 0; t < ms; t += 50) { if (f(log.at(-1))) return true; await sleep(50); } return false; } });
    say(r === true, `plays: ${name}`, r === true ? '' : JSON.stringify(r));
  } catch (e) { if (again && /Build failed/.test(e.message)) { srv.kill(); await sleep(1500); return play(b, name, code, go, false, extra); } say(false, `plays: ${name}`, e.message.slice(0, 400)); } finally { srv.kill(); await p?.close(); }
}
const pool = async (n, jobs) => { if (process.argv[3]) jobs = jobs.filter(j => String(j).includes(process.argv[3])); await Promise.all(Array.from({ length: n }, async () => { while (jobs.length) await jobs.shift()(); })); };
const only = process.argv[2];
if (only !== 'play') await pool(4, [...STEPS.map((s, i) => () => build(`${i + 1}-${s.id}`, program(i + 1))), ...Object.entries(IDEAS).map(([k, v]) => () => build(`idea-${k}`, `${v.before}\n${v.code}\n`)), ...GROW.map((s, i) => () => build(`grow-${i + 1}-${s.id}`, growProgram(i + 1))), () => build('objects', { ...FILES, 'boss.ts': `${OWN.boss}\n` }), ...Object.entries({ stomp: STOMP, feeling: STOMP + FEELING, monsters: [STOMP, FEELING, MOOD, MONSTER, MONSTERS].join('\n') }).map(([k, c]) => () => build(`own-stage-${k}`, { 'main.ts': k === 'monsters' ? SNIPS.team.code : SNIPS.stomp.code, 'custom.ts': c })), ...Object.entries(SNIPS).filter(([, v]) => v.code).map(([k, v]) => () => build(`own-${k}`, { 'main.ts': v.code, 'custom.ts': CUSTOM })), () => build('own-game', OWN_FILES), ...Object.keys(LABS).map(k => () => build(`who-${k}`, lab(k))), ...Object.entries(SHEET).map(([k, v]) => () => build(`who-sheet-${k}`, `${v.before}\n${v.code}\n`))]);
if (only !== 'build') {
  const b = await launch(), noPause = c => c.replace('    pause(1000)\n', ''), grow = id => growProgram(GROW.findIndex(s => s.id === id) + 1);
  const calm = c => `${c}\nfor (let m of sprites.allOfKind(SpriteKind.Enemy)) m.setPosition(200, 150)\nfor (let m of sprites.allOfKind(SpriteKind.Enemy)) { m.follow(null); m.setVelocity(0, 0); sprites.setDataString(m, "state", "asleep") }`;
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
    () => play(b, 'ouch-without-pause', noPause(program(4)), async g => { await sleep(8000); const z = g.now(), full = g.log.filter(s => s.life === 3).at(-1), n = g.log.length; await sleep(500); return g.log.length === n && z.t - full.t < 300 && z.m[0].x - z.x < 22 || { z, full }; }),   // all 3 lives gone, and Game Over, in a blink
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
    // ---- "Your own blocks" ----
    () => play(b, 'own-game', OWN_FILES, async g => {
      const press = async k => { await g.hold(k, 60); await sleep(350); }; if (g.more() !== '2,4') return g.more(); await g.until(s => s.m[0].x - s.x < 48, 9000); await g.shot('own-game'); await press('z'); await sleep(700); const one = g.more(); await press('z'); await sleep(900); const two = g.more(); const life = g.now().life; await press('z');
      return one === '1,4' && two === '4' && g.now().life === life + 1 || { one, two, life, now: g.now() }; }, true, 'monsters.all().map(m => m.hearts).join(",")'),
    () => play(b, 'own-monsters-only-hurt-when-dashing', OWN_FILES, async g => { const seen = new Set(); let was = 3; for (let i = 0; i < 220 && g.now().life > 1; i++) { seen.add(g.more()); if (g.now().life < was) { was = g.now().life; seen.add('ouch'); } await sleep(60); } return ['walk', 'warn', 'dash', 'ouch'].every(w => seen.has(w)) || [...seen]; }, true, '["walk", "warn", "dash", "rest"][monsters.all()[0].mood]'),
    // ---- "Grow your game" ----
    ...['notes', 'table'].map(id => () => play(b, `grow-${id}`, grow(id), async g => { await g.until(s => s.m.filter(m => Math.hypot(m.x - s.x, m.y - s.y) < 90).length > 1, 6000); await g.shot(`grow-${id}`); if (g.now().m.length !== (id === 'notes' ? 3 : 4)) return g.now(); const drops = new Set(); let was = 6; await g.until(s => { if (s.life < was) { drops.add(was - s.life); was = s.life; } return s.life <= 2; }, 14000); return drops.has(2) || [...drops]; })),
    () => play(b, 'grow-pie-hurts-less', `${grow('notes')}\nfor (let m of sprites.allOfKind(SpriteKind.Enemy)) { if (m.vx == 50) { m.setVelocity(0, 0); m.setPosition(elf.x, elf.y) } else m.follow(null) }\n`, async g => { await sleep(700); return g.now().life === 5 || g.now(); }),
    () => play(b, 'grow-brain', grow('brain'), async g => { const seen = new Set(); for (let i = 0; i < 330 && seen.size < 7; i++) { for (const w of g.more().split(' ')) seen.add(w); if (g.more().includes('warn') && !seen.has('shot')) { seen.add('shot'); await g.shot('grow-brain'); } if (new Set(g.more().split(' ').slice(0, 2)).size === 2) seen.add('different'); await sleep(70); } return ['walk', 'warn', 'dash', 'rest', 'fly', 'different'].every(w => seen.has(w)) || [...seen]; }, true, 'sprites.allOfKind(SpriteKind.Enemy).map(m => sprites.readDataString(m, "state")).join(" ")'),
    () => play(b, 'grow-rooms', `${grow('rooms')}\nlet kills = 0\ngame.onUpdateInterval(3500, function () {\n    kills += 1\n    if (kills % 2 == 1) { for (let m of sprites.allOfKind(SpriteKind.Enemy)) m.destroy() } else tiles.placeOnTile(elf, tiles.getTileLocation(13, 5))\n})\n`, async g => { const seen = []; for (let i = 0; i < 360; i++) { const w = `${g.more()}:${g.now().m.length}`; if (seen.at(-1) !== w) seen.push(w); if (w === '1:4' && !seen.shot) { seen.shot = true; await sleep(1500); await g.shot('grow-rooms'); } await sleep(50); } const n = g.log.length; await sleep(700); return ['0:0', '1:4', '1:0'].every(w => seen.includes(w)) && !seen.some(w => +w[0] > 1) && g.log.length === n || { seen, ended: g.log.length === n }; }, true, 'room'),
    ...['bag', 'show', 'counts'].map(id => () => play(b, `grow-${id}`, `${calm(grow(id))}\ncontrol.runInParallel(function () {\ntiles.placeOnTile(elf, tiles.getTileLocation(5, 7))\npause(${id === 'bag' ? 6000 : 1500})\ntiles.placeOnTile(elf, tiles.getTileLocation(3, 9))\npause(300)\ntiles.placeOnTile(elf, tiles.getTileLocation(4, 9))\npause(300)\ntiles.placeOnTile(elf, tiles.getTileLocation(5, 1))\n})\n`, async g => { if (id === 'bag') { await g.shot('grow-bag'); await sleep(4500); } await sleep(3500); if (id !== 'bag') await g.shot(`grow-${id}`); const want = id === 'counts' ? 'cane,snowball,cookie 1,2,1' : 'cane,snowball,snowball,cookie'; return g.more() === want || g.more(); }, true, id === 'counts' ? 'bag.join(",") + " " + counts.join(",")' : 'bag.join(",")')),
    ...[['use', 'cane,cookie'], ['counts', 'cane,cookie 1,1'], ['objects', 'cane:1,cookie:1']].map(([id, want]) => () => play(b, `grow-${id}-throws-and-eats`, id === 'objects' ? { ...FILES, 'main.ts': `${FILES['main.ts']}for (let m of monsters) m.sprite.follow(null)\nfor (let m of monsters) m.until = 999999\n` } : `${calm(grow(id))}\nbag = ["cane"]\n${id === 'counts' ? 'counts = [1]\naddToBag("snowball")\naddToBag("snowball")\naddToBag("cookie")' : 'bag.push("snowball")\nbag.push("snowball")\nbag.push("cookie")\nshowBag()'}\n`, async g => {
      const press = async k => { await g.hold(k, 60); await sleep(350); }; await sleep(300); if (id === 'use') await press('x'); else await press('x'); await g.shot(`grow-${id}-pick`); await press('z'); if (id === 'use') await press('x'); await press('z'); await sleep(200); if (g.more() !== want) return { afterTwoBalls: g.more() };
      await press('x'); const life = g.now().life; await press('z'); await sleep(200); return g.now().life === life + 2 && !/cookie/.test(g.more()) && /cane/.test(g.more()) || { life, now: g.now(), bag: g.more() };
    }, true, id === 'objects' ? 'bag.map(i => i.name + ":" + i.count).join(",")' : id === 'counts' ? 'bag.join(",") + " " + counts.join(",")' : 'bag.join(",")')),
    () => play(b, 'grow-objects', { ...FILES, 'main.ts': FILES['main.ts'].replace('info.setLife(6)', 'info.setLife(60)') }, async g => { const four = g.now().m.length === 4; await g.until(s => s.m.filter(m => Math.hypot(m.x - s.x, m.y - s.y) < 90).length > 1, 6000); await g.shot('grow-objects'); return four && await fight(g) && g.more() === '0' && g.now().score === 40 || { four, now: g.now(), monsters: g.more() }; }, true, 'monsters.length'),
    // ---- "Which one did I hit?" : three monsters with 1, 2 and 3 hearts (top, middle, bottom). The elf stands next to the middle one. ----
    ...Object.keys(LABS).map(id => () => play(b, `who-${id}`, `${lab(id)}elf.setPosition(${{ boss: '118, 60', near: '60, 35' }[id] || '88, 60'})\ncontroller.moveSprite(elf, 0, 0)\n`, async g => {   // who-lab
      const here = () => [25, 60, 95].map(y => g.now().m.some(m => m.x > 100 && Math.abs(m.y - y) < 2) ? 1 : 0).join(''), left = [here()], hit = async k => { await g.hold(k, 60); await sleep(900); left.push(here()); };
      await sleep(400); left[0] = here(); await hit(['power', 'everybody', 'near', 'newest', 'everyone', 'shout', 'keep'].includes(id) ? 'x' : 'z'); await g.shot(`who-${id}`); await hit(['everybody', 'near'].includes(id) ? 'x' : 'z');
      if (id === 'boss') { for (let i = 0; i < 3; i++) await hit('z'); return g.now().score === 100 || { left, now: g.now() }; }
      if (id === 'tally') return g.now().score > 3 || g.now();   // one swing, and the stack ran again and again
      if (id === 'birth') return left[0] === '000' || { left };
      if (id === 'near') return g.more() === '25' || g.more(); if (id === 'read') return g.now().m.length === 2 && g.now().score === 10 || { left, now: g.now() };
      const want = { last: '111,110,110', func: '111,111,101', lastFixed: '111,101,101', newest: '111,110,110', everyone: '111,000,000', ouch: '111,111,111', shout: '111,111,111', keep: '111,111,111', shared: '111,111,111', badge: '111,111,111', talk: '111,111,111', many: '111,101,101', power: '111,101,101', named: '111,101,101', everybody: '111,011,001' }[id] || '111,111,101';
      return left.join(',') === want || { left, want, now: g.now() };
    }, true, id === 'near' ? '(nearest ? nearest.y : 0)' : '""')),
  ]); await b.close();
}
console.log(failed ? `${failed} failed` : 'all good'); process.exit(failed ? 1 : 0);
