// ---------------------------------------------------------------------------
// golden.js: the Golden Elf. Nothing can hurt somebody who glows like this, so nobody has to be sad.
// There are two ways to get it. The Golden Star Suit, for finding everything and finishing on Extreme: it is a costume like the others.
// Or the cheat page, for each elf and for one or two players: that is a setting, not a part of the saved game, so a new game keeps it. Only the two games against your own brother (or sister) are played without it.
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { get, json, put } from './store.js';
import { sfx } from './audio.js';

const KEY = 'pip-and-pom-golden', FAIR = ['duel', 'brothers'], WARM = [0xffe27a, 0xffffff, 0xffc93c];
export const goldenOnes = n => { const L = json(get(KEY))?.[n]; return Array.from({ length: n }, (_, i) => !!(Array.isArray(L) && L[i])); };
export const setGolden = (n, L) => put(KEY, JSON.stringify({ 1: goldenOnes(1), 2: goldenOnes(2), [n]: L }));
export const isGolden = p => (!!p.game.golden?.[p.i] || (p.outfit === 'gold' && !p.s.design && !p.s.body)) && !FAIR.includes(p.game.extra?.id);
// Something hit a golden elf. True: it did nothing.
export function shrug(p) {
  if (!isGolden(p)) return false; if (!(p.safe > 0)) { p.safe = 0.5; p.shine = 1; sfx('block'); p.game.fx.text(p.x, 1.9, p.z, 'Ting!', 'xp'); p.game.fx.burst(p.x, 0.9, p.z, { n: 16, colors: WARM, speed: 3.5, up: 3 }); } return true;
}
// ---------------------------------------------------------------- the glow ---
let soft = null, rays = null;
const paint = fn => { const c = document.createElement('canvas'); c.width = c.height = 128; fn(c.getContext('2d')); return new T.CanvasTexture(c); };
const softly = () => (soft ??= paint(x => { const g = x.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(255,240,180,.95)'); g.addColorStop(0.4, 'rgba(255,214,90,.45)'); g.addColorStop(1, 'rgba(255,200,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
const beams = () => (rays ??= paint(x => { x.translate(64, 64); for (let i = 0; i < 12; i++) { const g = x.createLinearGradient(0, 0, 0, -62); g.addColorStop(0, 'rgba(255,236,160,.9)'); g.addColorStop(1, 'rgba(255,220,110,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(-2, 0); x.lineTo(i % 2 ? -5 : -9, -62); x.lineTo(i % 2 ? 5 : 9, -62); x.lineTo(2, 0); x.fill(); x.rotate(Math.PI / 6); } }));
// Behind the elf, so the face stays clear.
const light = (map, size, y, opacity) => { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending })); s.scale.setScalar(size); s.position.set(0, y, -0.75); s.renderOrder = 2; return s; };
// Called for every elf in every frame. It makes the glow when it is needed, and hides it when it is not.
export function glow(p, dt) {
  const on = isGolden(p) && !p.down; if (!on) { if (p.glory) p.glory.visible = false; return; }
  if (!p.glory) { const g = p.glory = new T.Group(), halo = new T.Mesh(new T.TorusGeometry(0.36, 0.055, 10, 32), new T.MeshBasicMaterial({ color: 0xffe89a })), pool = new T.Mesh(new T.CircleGeometry(1.25, 32), new T.MeshBasicMaterial({ map: softly(), transparent: true, opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending })); halo.position.y = 2.02; pool.rotation.x = -Math.PI / 2; pool.position.y = 0.04; g.add(halo, pool, light(beams(), 3.3, 0.95, 0.5), light(softly(), 2.6, 0.9, 0.55)); Object.assign(g, { halo, beam: g.children[2], air: g.children[3], t: p.i, spark: 0 }); p.root.add(g); }
  const g = p.glory; g.visible = true; g.t += dt; p.shine = Math.max(0, (p.shine || 0) - dt * 1.6); const breath = Math.sin(g.t * 1.7) * 0.5 + 0.5; g.halo.rotation.set(Math.PI / 2 + Math.sin(g.t * 1.3) * 0.12, Math.sin(g.t) * 0.1, 0); g.halo.position.y = 2.02 + Math.sin(g.t * 1.9) * 0.05;
  g.beam.material.rotation = g.t * 0.22; g.beam.scale.setScalar(3.1 + breath * 0.35 + p.shine * 1.6); g.beam.material.opacity = 0.42 + breath * 0.12 + p.shine * 0.3; g.air.material.opacity = 0.42 + breath * 0.15 + p.shine * 0.3;
  if ((g.spark -= dt) < 0) { g.spark = 0.16; p.game.fx.burst(p.x + (Math.random() - 0.5) * 0.9, 0.3 + Math.random() * 0.9, p.z + (Math.random() - 0.5) * 0.5, { n: 1, colors: WARM, speed: 0.3, up: 1.1, grav: -0.5, life: 1.2, size: 0.07 }); }
}
