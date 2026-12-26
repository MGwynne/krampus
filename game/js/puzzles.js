// ---------------------------------------------------------------------------
// puzzles.js: one small puzzle per floor. Everything it needs to remember is in
// floorState.puzzle: { hasKey, step, done: [...], carrying, solved }
// ---------------------------------------------------------------------------
import * as T from '../lib/three.module.js';
import { add, pivot, outline, key, gift, ingredient } from './models.js';
import { train } from './themes.js';
import { view } from './actor.js';
import { carried } from './eyes.js';
import { sfx } from './audio.js';

const SWITCH_COLORS = { 1: 0xe2273b, 2: 0x2fae55, 3: 0x3d7be0 };
const COLOR_NAMES = { 1: 'Red', 2: 'Green', 3: 'Blue' };
const FOOD = { carrot: 'the carrot', milk: 'the milk', candy: 'the candy cane' };

export function setupPuzzle(game, room) {
  const before = room.group.children.length;
  buildPuzzle(game, room);
  room.group.children.slice(before).forEach(outline);
}
function buildPuzzle(game, room) {
  const { puzzle } = game.floor, st = game.floorState.puzzle, g = room.group;
  const busy = () => { if (room.cleared) return false; game.hud.toast('Defeat the monsters first!'); return true; };
  const pedestal = (m, color, top) => {
    const o = pivot(g, m.x, 0, m.z);
    add(o, 'cyl', [0.42, 0.48, 0.22, 16], 0x6b6478, [0, 0.1, 0]); add(o, 'cyl', [0.33, 0.36, 0.4, 16], 0x86809a, [0, 0.38, 0]);
    top = top ?? add(o, 'cyl', [0.27, 0.27, 0.16, 16], color, [0, 0.64, 0], { glow: 0.45 });
    room.bumpers.push({ x: m.x, z: m.z, r: 0.42 });
    return { o, top };
  };

  if (puzzle.type === 'key') {
    const m = room.mark('K');
    if (!m || st.hasKey) return;
    const box = gift(0x3d7be0, 0xffc93c, 0.6), k = key(); box.position.set(m.x, 0, m.z); k.position.set(m.x, 1.05, m.z); g.add(box, k);
    room.bumpers.push({ x: m.x, z: m.z, r: 0.4 });
    game.things.push({ x: m.x, z: m.z, label: 'Take key', tick: t => { k.rotation.y = t * 2; k.position.y = 1.05 + Math.sin(t * 3) * 0.08; },
      use() { if (busy()) return; st.hasKey = true; k.visible = false; this.gone = true; sfx('good'); game.fx.burst(m.x, 1, m.z, { n: 16, colors: [0xffc93c, 0xffffff] }); game.hud.toast('You found the big key! Now find the padlocked door.'); } });
  }

  if (puzzle.type === 'order') {
    const r = room.mark('R');
    if (!r) return;
    const t = pivot(g, r.x, 0, r.z); train(t, puzzle.order.map(n => SWITCH_COLORS[n]));
    const lamps = {};
    for (const n of [1, 2, 3]) {
      const m = room.mark(String(n)), { o, top } = pedestal(m, SWITCH_COLORS[n]);
      const lamp = add(o, 'tor', [0.4, 0.05], 0x5bff9c, [0, 0.62, 0], { rot: [Math.PI / 2, 0, 0], glow: 1.1 }); lamps[n] = lamp; lamp.visible = st.solved || st.done.includes(n);
      game.things.push({ x: m.x, z: m.z, label: COLOR_NAMES[n], tick: () => { top.position.y = lamp.visible ? 0.57 : 0.64; }, use() {
        if (st.solved || st.done.includes(n) || busy()) return;
        if (puzzle.order[st.done.length] === n) {
          st.done.push(n); lamp.visible = true; sfx('good');
          if (st.done.length === 3) game.solvePuzzle(); else game.hud.toast('Click! That was right. What comes next?');
        } else { st.done = []; Object.values(lamps).forEach(l => { l.visible = false; }); sfx('bad'); game.hud.toast('Clonk! Start again. Look at the wagons on the toy train...'); }
      } });
    }
    if (!st.solved) game.after(0.6, () => game.room === room && game.hud.toast('Three switches... and a toy train with coloured wagons. Hmm!'));
  }

  if (puzzle.type === 'recipe') {
    const pot = room.mark('P');
    if (!pot) return;
    st.carrying = null;
    const o = pivot(g, pot.x, 0, pot.z);
    add(o, 'cyl', [0.5, 0.36, 0.6, 20], 0x3f4452, [0, 0.42, 0]); add(o, 'tor', [0.5, 0.07], 0x59606e, [0, 0.72, 0], { rot: [Math.PI / 2, 0, 0] });
    const soup = add(o, 'cyl', [0.45, 0.45, 0.04, 20], 0x9b5cff, [0, 0.73, 0], { glow: 0.5 }), good = add(o, 'cyl', [0.45, 0.45, 0.05, 20], 0xff9a3c, [0, 0.73, 0], { glow: 0.6 });
    for (let i = 0; i < 5; i++) add(o, 'cone', [0.1, 0.24, 6], 0xff7a2a, [Math.sin(i * 1.26) * 0.3, 0.08, Math.cos(i * 1.26) * 0.3], { glow: 1 });
    const above = pivot(g); let shown = null;
    const show = kind => { if (shown) above.remove(shown); shown = kind ? ingredient(kind) : null; if (shown) above.add(shown); };
    game.things.push({ x: pot.x, z: pot.z, range: 1.6, get label() { return st.solved ? '' : st.carrying ? 'Drop it in' : 'Listen'; },
      tick: (t, dt) => { good.visible = st.solved; soup.visible = !st.solved; if (Math.random() < dt * 5) game.fx.burst(pot.x, 0.8, pot.z, { n: 1, colors: [st.solved ? 0xffc07a : 0xc9a4ff], speed: 0.4, up: 1.4, grav: 0.5, life: 0.9, spread: 0.3 }); above.position.set(game.player.x, 1.95 + Math.sin(t * 4) * 0.05, game.player.z); if (view.first) above.position.set(...carried(game.player)); above.rotation.y = t * 2; },
      use() {
        if (st.solved || busy()) return;
        if (!st.carrying) { game.hud.toast(puzzle.riddle, 7); return; }
        const right = st.carrying === puzzle.things[puzzle.answer]; st.carrying = null; show(null);
        if (right) { game.fx.burst(pot.x, 1, pot.z, { n: 30, colors: [0xff9a3c, 0xffe27a], up: 6 }); game.solvePuzzle(); }
        else { sfx('bad'); game.fx.burst(pot.x, 1, pot.z, { n: 26, colors: [0x555555, 0x2a2a2a], up: 4, grav: 2 }); game.hud.toast('Bleurgh! Not that one. Listen to the pot again.', 4); }
      } });
    for (const n of [1, 2, 3]) {
      const m = room.mark(String(n)), kind = puzzle.things[n], food = ingredient(kind); pedestal(m, 0, food); food.position.set(m.x, 1.0, m.z); g.add(food);
      game.things.push({ x: m.x, z: m.z, label: `Take ${FOOD[kind]}`, tick: t => { food.rotation.y = t * 1.5 + n; food.visible = st.carrying !== kind; },
        use() { if (st.solved || busy()) return; st.carrying = kind; show(kind); sfx('good'); game.hud.toast(`You picked up ${FOOD[kind]}. Take it to the pot!`); } });
    }
  }

  if (puzzle.type === 'all') {
    for (const n of [1, 2, 3]) {
      const m = room.mark(String(n));
      if (!m) continue;
      const crystal = puzzle.kind === 'crystal', { o } = pedestal(m, 0, new T.Group());
      const off = pivot(o, 0, 1.0, 0), on = pivot(o, 0, 1.0, 0);
      if (crystal) { add(off, 'gem', [0.34], 0xd23cff, [0, 0, 0], { glow: 0.45, scale: [0.85, 1.35, 0.85] }); add(o, 'tor', [0.62, 0.05], 0xffc93c, [0, 0.03, 0], { glow: 0.6, rot: [Math.PI / 2, 0, 0] }); add(off, 'box', [0.62, 0.7, 0.62, 0.1], 0xc4f0ff, [0, 0, 0], { opacity: 0.35 }); add(on, 'gem', [0.36], 0x5bff9c, [0, 0, 0], { glow: 0.9, scale: [0.85, 1.35, 0.85] }); }
      else { add(off, 'gem', [0.36], 0xc05cff, [0, 0, 0], { glow: 0.9 }); add(off, 'tor', [0.52, 0.045], 0xff2b45, [0, 0, 0], { glow: 1 }); add(on, 'gem', [0.16], 0x4a4452, [0, -0.25, 0]); }
      const fire = () => {
        if (st.done.includes(n) || busy()) return;
        st.done.push(n); sfx(crystal ? 'ice' : 'magic'); game.fx.bump(0.12); game.fx.ring(m.x, m.z, 2, crystal ? 0x7fffd0 : 0xc05cff, 0.5);
        game.fx.burst(m.x, 1, m.z, { n: 34, colors: crystal ? [0xc4f0ff, 0x7fffd0, 0xffffff] : [0xc05cff, 0xff2b45, 0xffffff], speed: 5, up: 4 });
        if (st.done.length === puzzle.count) game.solvePuzzle(); else game.hud.toast(crystal ? `A crystal glows! ${puzzle.count - st.done.length} to go.` : `A seal breaks! ${puzzle.count - st.done.length} to go.`);
      };
      game.things.push({ x: m.x, z: m.z, get label() { return st.done.includes(n) ? '' : crystal ? 'Melt crystal' : 'Break seal'; }, onSword: () => { if (room.cleared) fire(); }, use: fire,
        tick: t => { const d = st.done.includes(n); off.visible = !d; on.visible = d; off.rotation.y = t * (crystal ? 0.3 : 1.6); on.rotation.y = t; off.position.y = 1 + Math.sin(t * 2.4) * 0.05; } });
    }
  }
}

// One short line for the HUD: what is left to do on this floor?
export function goalText(floor, st) {
  const { puzzle } = floor;
  if (puzzle.type === 'key') return st.solved ? 'Find the Gingerbread King' : st.hasKey ? '🔑 Open the padlocked door' : 'Explore! A big key is hidden here';
  if (st.solved) return 'The way to the boss is open!';
  if (puzzle.type === 'order') return `Switches ${st.done.length}/3`;
  if (puzzle.type === 'recipe') return 'Feed the bubbling pot';
  return `${puzzle.kind === 'crystal' ? 'Crystals' : 'Seals'} ${st.done.length}/${puzzle.count}`;
}
