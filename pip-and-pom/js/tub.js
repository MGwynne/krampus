// ---------------------------------------------------------------------------
// tub.js: the washing tub in Santa's castle. Put two elemental suits in, and see what comes out!
// Three of the mixes make a new suit (they are in config.js: look for "mix"). The others make something silly.
// Your old suits always come out again too, nice and clean.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { add, pivot } from '../../game/js/models.js';
import { GHOST_ORDER, MIX_ORDER, OUTFITS } from './config.js';
import { sfx } from './audio.js';

const RIDDLE = { firenado: 'Something hot, that goes round and round', snowstorm: 'Something cold, that goes BANG', blueflame: 'Something hot, that says boo' };
const OOPS = {
  'blizzard+flame': ['A warm puddle. Fire and ice made... water.', [0x7fd0ff, 0xffffff]], 'blizzard+ghost': ['A frozen bed sheet. It can stand up by itself.', [0xffffff, 0xbfe9ff]], 'blizzard+tornado': ['Snow, everywhere, very fast. Now the tub needs a towel.', [0xffffff, 0xcfeaff]],
  'flame+storm': ['BANG! Just burnt socks. Whose socks were those?', [0x2a2530, 0xffa02e]], 'ghost+storm': ['A ghost with VERY big hair.', [0xffe14a, 0xffffff]], 'ghost+tornado': ['A dizzy ghost. It is lying down now.', [0xe8f6f0, 0xffffff]], 'storm+tornado': ['Bad weather. The cat is not happy.', [0x9aa3cf, 0xffe14a]],
};
export const mixOf = (a, b) => MIX_ORDER.find(id => OUTFITS[id].mix.includes(a) && OUTFITS[id].mix.includes(b));
export class Tub {
  constructor(home, R) {
    const { game: g } = home; Object.assign(this, { home, game: g, x: R.x + 4.6, z: R.z + 4.3, busy: 0, t: 0 }); const o = new T.Group(); add(o, 'cyl', [0.95, 0.75, 0.75, 20], 0xb9793e, [0, 0.4, 0]); for (const y of [0.2, 0.62]) add(o, 'tor', [y < 0.4 ? 0.83 : 0.92, 0.05], 0xffc93c, [0, y, 0], { rot: [Math.PI / 2, 0, 0] }); add(o, 'cyl', [0.86, 0.86, 0.08, 20], 0x8fdcff, [0, 0.74, 0], { glow: 0.4 }); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.25 + i % 4 * 0.17; add(o, 'sph', [0.13 + i % 3 * 0.05, 10], 0xffffff, [Math.sin(a) * r, 0.8, Math.cos(a) * r]); } home.put(o, this.x, this.z, 0.95);
    this.spoon = pivot(new T.Group(), this.x, 0.8, this.z); add(this.spoon, 'cyl', [0.05, 0.05, 1.5], 0x8a5a34, [0.4, 0.4, 0], { rot: [0, 0, -0.35] }); g.scene.add(this.spoon); g.extras.push(this.spoon);
    g.addThing({ x: this.x, z: this.z, range: 1.9, label: () => (this.busy > 0 ? '' : '🫧 Mix two suits'), use: p => this.ask(p) }); this.shelf = MIX_ORDER.map((id, i) => ({ id, x: R.x1 - 0.7, z: R.z + 1.9 + i * 1.75 })); this.shelf.forEach(q => this.show(q));
  }
  show(q) { const had = this.game.extras.length, things = this.game.things.length; this.home.costume(q.id, q.x, q.z, 1); q.model = this.game.extras.slice(had); q.thing = this.game.things[things]; const { label } = q.thing; q.thing.label = p => { const t = label(p); return t.startsWith('???') ? `??? ${RIDDLE[q.id]}` : t; }; }
  ask(p) {
    const { game: g } = this; if (this.busy > 0) return; const mine = GHOST_ORDER.filter(id => p.s.outfits.includes(id)), wipe = () => g.input.of(p.i).pressed.clear(), ask = (title, sub, L, then) => g.hud.choose(p.i, { title, sub, cards: L.map(id => ({ id, ...OUTFITS[id], text: '' })), onPick: c => { wipe(); then(c.id); }, onClose: wipe });
    if (mine.length < 2) { sfx('no'); g.hud.toast(p.i, '🫧 The tub needs two elemental suits: fire, snow, wind, lightning or ghost. The ghosts of the bosses have them!', 6); return; }
    ask('The mixing tub', 'What goes in first?', mine, a => ask(`${OUTFITS[a].name}, and...`, 'What goes in with it?', mine.filter(id => id !== a), b => this.mix(p, a, b)));
  }
  mix(p, a, b) {
    const { game: g, home } = this; if (this.busy > 0) return; this.busy = 1.9; sfx('dash'); g.hud.toast(p.i, 'Bubble, bubble, stir, stir...', 1.9);
    g.after(1.9, () => {
      if (g.extra !== home) return; const id = mixOf(a, b); if (!id) { const [text, colors] = OOPS[[a, b].sort().join('+')]; sfx('splat'); g.fx.burst(this.x, 1, this.z, { n: 60, colors, speed: 4, up: 5 }); g.hud.toast(p.i, `🫧 ${text}`, 5); return; }
      const o = OUTFITS[id], fresh = !p.s.outfits.includes(id); g.patchSave((s, i) => { if (i === p.i && !s.outfits.includes(id)) s.outfits.push(id); }); p.wear(id); g.patchSave((s, i) => { if (i === p.i) s.outfit = id; }); sfx('level'); g.fx.explosion(this.x, this.z, 1.8, [0xffffff, 0xffc93c, 0x8fdcff]); g.hud.banner(`${o.icon} ${o.name}!`, fresh ? 'A brand new suit, and it is yours to keep' : 'Again!', 3); g.hud.toast(p.i, o.text, 6);
      const q = this.shelf.find(s => s.id === id); if (!q.ready && fresh) { q.model.forEach(m => g.scene.remove(m)); g.things = g.things.filter(t => t !== q.thing); this.show(q); q.ready = true; }
    });
  }
  tick(dt) { this.t += dt; this.busy = Math.max(0, this.busy - dt); this.spoon.rotation.y += dt * (this.busy > 0 ? 9 : 0.6); if (Math.random() < dt * (this.busy > 0 ? 40 : 3)) this.game.fx.burst(this.x, 0.9, this.z, { n: 1, colors: [0xffffff, 0xbfe9ff, 0xffd0e8], speed: 1.2, up: 2.4, grav: -0.5, life: 1.2, size: 0.12, spread: 0.6 }); }
}
