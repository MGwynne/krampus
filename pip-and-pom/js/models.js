// ---------------------------------------------------------------------------
// models.js: the characters, made of simple shapes. Everybody faces +z (towards you).
// Each function returns { root, p }: p holds the parts that move (arms, legs, head...).
// ---------------------------------------------------------------------------
import * as T from '../../game/lib/three.module.js';
import { detail, add as shape, pivot, candyCane, gift, heartShape, peppermint, key as goldKey, BUILD } from '../../game/js/models.js';
import { copyOf } from './build.js';
import { OUTFITS } from './config.js';
import { PEOPLE2, SMALL } from './creatures.js';

// Little shapes need fewer sides: nobody can see the difference, and the tablet has less to draw.
export function add(g, kind, size, color, pos, o) {
  const q = [...size], r = size[0]; if (kind === 'sph') q[1] = r < 0.06 ? 7 : r < 0.12 ? 10 : 16; if (kind === 'cyl') q[3] = r < 0.1 ? 8 : size[3] || 16; if (kind === 'cone') q[2] = Math.min(size[2] || 14, r < 0.1 ? 7 : 16);
  if (detail.k > 1.4) { if (kind === 'sph') q[1] = r < 0.06 ? 12 : 18; if (kind === 'cyl') q[3] = Math.max(q[3], 14); if (kind === 'cone' && (size[2] || 14) > 6) q[2] = 16; }
  if (kind === 'box' && Math.min(q[0], q[1], q[2]) < 0.08) return shape(g, 'raw', q.slice(0, 3), color, pos, o);
  return shape(g, kind, q, color, pos, o);
}
const RED = 0xe2273b, GREEN = 0x23a558, WHITE = 0xffffff, SNOW = 0xf6fbff, GOLD = 0xffc93c, SKIN = 0xffd2ad, INK = 0x2a1a2e, BROWN = 0x8a5a34, BLACK = 0x2a2530, PINK = 0xff9c94;
const SIDES = [-1, 1];
export const start = () => { const root = new T.Group(); return { root, p: { body: pivot(root) } }; };
export const sized = (m, s) => { m.p.body.scale.setScalar(s); return m; };

// Big friendly eyes with a sparkle. cross = grumpy eyebrows.
export function face(head, z, { y = 0.02, gap = 0.12, r = 0.07, cross = 0, mouth = 'smile', cheeks = true, brow = 0x6b3a1e } = {}) {
  for (const s of SIDES) {
    add(head, 'sph', [r, 14], INK, [s * gap, y, z], { scale: [0.85, 1.15, 0.5] });
    add(head, 'sph', [r * 0.36, 8], WHITE, [s * gap + r * 0.28, y + r * 0.45, z + r * 0.42], { glow: 1 });
    if (cheeks) add(head, 'sph', [r * 0.75, 10], PINK, [s * gap * 1.7, y - r * 1.35, z * 0.93], { scale: [1, 0.7, 0.4] });
    if (cross) add(head, 'box', [r * 2, r * 0.6, r * 0.5], brow, [s * gap, y + r * 1.75, z + r * 0.15], { rot: [0, 0, -s * cross] });
  }
  if (mouth === 'smile') add(head, 'tor', [r * 0.75, r * 0.2, Math.PI], 0x9c3b2f, [0, y - r * 1.2, z + r * 0.25], { rot: [0, 0, Math.PI] });
  if (mouth === 'o') add(head, 'sph', [r * 0.5, 10], 0x7a2030, [0, y - r * 1.9, z + r * 0.1], { scale: [1, 1.2, 0.4] });
}
const beard = (head, z, s = 1, color = WHITE) => { for (const [x, y, r] of [[0, -0.2, 0.17], [-0.13, -0.13, 0.12], [0.13, -0.13, 0.12], [0, -0.33, 0.11], [-0.2, -0.03, 0.08], [0.2, -0.03, 0.08]]) add(head, 'sph', [r * s, 12], color, [x * s, y * s, z]); };
const moustache = (head, y, z, s = 1) => { for (const k of SIDES) add(head, 'sph', [0.085 * s, 10], WHITE, [k * 0.075 * s, y, z], { scale: [1.35, 0.7, 0.7], rot: [0, 0, -k * 0.35] }); };
export function santaHat(p, y, s = 1, color = RED) {
  p.hat = pivot(p.head, 0, y, -0.02);
  add(p.hat, 'tor', [0.26 * s, 0.07 * s], WHITE, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] });
  add(p.hat, 'cone', [0.27 * s, 0.36 * s, 16], color, [0, 0.17 * s, 0]); add(p.hat, 'cone', [0.13 * s, 0.3 * s, 12], color, [0.1 * s, 0.34 * s, 0], { rot: [0, 0, -1.1] }); add(p.hat, 'sph', [0.09 * s, 12], WHITE, [0.25 * s, 0.36 * s, 0]);
}
const finer = name => (detail.k > 1 ? detail.parts?.[name] : null);                       // High res has better arms, legs and faces: see finemen.js
export function legs(p, o) { (finer('legs') || plainLegs)(p, o); }
function plainLegs(p, { gap = 0.13, y = 0.32, trouser = GREEN, boot = BROWN, big = 1, curl = 0 }) {
  for (const s of SIDES) {
    const leg = pivot(p.body, s * gap, y, 0); p[s < 0 ? 'legL' : 'legR'] = leg;
    add(leg, 'cyl', [0.08 * big, 0.09 * big, y * 0.6, 12], trouser, [0, -y * 0.3, 0]); add(leg, 'box', [0.2 * big, 0.15 * big, 0.3 * big, 0.06 * big], boot, [0, -y + 0.075 * big, 0.04 * big]);
    if (curl) { add(leg, 'sph', [0.055 * big, 10], boot, [0, -y + 0.13 * big, 0.2 * big]); add(leg, 'sph', [0.04 * big, 8], GOLD, [0, -y + 0.2 * big, 0.23 * big]); }
  }
}
export function arms(p, o) { (finer('arms') || plainArms)(p, o); }
function plainArms(p, { x = 0.27, y = 0.68, sleeve = GREEN, cuff = WHITE, hand = SKIN, big = 1, long = 0.18 }) {
  for (const s of SIDES) {
    const arm = pivot(p.body, s * x, y, 0); p[s < 0 ? 'armR' : 'armL'] = arm;     // facing you, a right hand is on the left
    add(arm, 'cap', [0.08 * big, long * big], sleeve, [s * 0.02, -0.12 * big, 0]); add(arm, 'tor', [0.075 * big, 0.035 * big], cuff, [s * 0.02, -(0.14 + long * 0.55) * big, 0], { rot: [Math.PI / 2, 0, 0] }); add(arm, 'sph', [0.085 * big, 12], hand, [s * 0.02, -(0.2 + long * 0.6) * big, 0]);
  }
}
const hold = (p, y, tilt = -0.9) => { const h = pivot(p.armR, -0.02, y, 0); h.rotation.x = tilt; return p.weapon = h; };

// ----------------------------------------------------------------- heroes ---
// The same elf in every costume. "color" is orange for Pip and blue for Pom, and is always on
// the scarf and cape, so you can tell who is who whatever they wear.
const WEAR = {
  plain: { coat: 0x3fae5a, trouser: 0x7a5a3a, boot: BROWN, cuff: WHITE },
  explorer: { coat: 0xd8283f, trouser: 0x4a5a80, boot: 0x59402f, cuff: WHITE },
  master: { coat: 0x1c8a48, trouser: RED, boot: BLACK, cuff: GOLD },
  reindeer: { coat: 0x9a6236, trouser: 0x7a4a26, boot: 0x3a2a22, cuff: 0xe6c39a },
  snowman: { coat: SNOW, trouser: SNOW, boot: BLACK, cuff: 0xcfe4f5 },
  ginger: { coat: 0xc67a35, trouser: 0xa8622a, boot: 0x8a4a1e, cuff: 0xfff6e8 },
  guardian: { coat: 0xffcf4a, trouser: 0xfff1c4, boot: 0xe09a1c, cuff: WHITE },
  toy: { coat: RED, trouser: 0x2b3a8a, boot: BLACK, cuff: GOLD }, pirate: { coat: 0x7a2f6b, trouser: 0x3a3244, boot: BROWN, cuff: WHITE }, clock: { coat: 0xc0914a, trouser: 0x6b5a4a, boot: 0x8d97a8, cuff: 0xd8dde6 },
  frost: { coat: 0x8fdcff, trouser: 0xcfeeff, boot: 0x5aa8e0, cuff: WHITE }, dragon: { coat: 0x2fae6a, trouser: 0x23884f, boot: 0x1c6b3f, cuff: GOLD }, unicorn: { coat: WHITE, trouser: 0xf3e6ff, boot: 0xff8ac8, cuff: 0xffc0e0 },
  lantern: { coat: 0x3a4a6b, trouser: 0x2c3448, boot: BLACK, cuff: GOLD }, mushroom: { coat: 0xf3e6d0, trouser: 0xd8c3a0, boot: BROWN, cuff: 0xe2273b }, bramble: { coat: 0x5a7040, trouser: 0x3a3a28, boot: 0x2c2a20, cuff: 0x8a4fd1 },
  moth: { coat: 0xb9a7e6, trouser: 0x6a5a9a, boot: 0x4a3f6b, cuff: 0xf3e6ff }, owl: { coat: 0x7a5c3a, trouser: 0x5a4028, boot: 0xe09a1c, cuff: 0xd8b98a }, krampus: { coat: 0x4a2430, trouser: 0x33202a, boot: BLACK, cuff: 0xb3202f }, santa: { coat: RED, trouser: RED, boot: BLACK, cuff: WHITE },
  gold: { coat: 0xfff6d8, trouser: 0xffe9a8, boot: 0xffc93c, cuff: 0xffc93c },
  stinky: { coat: 0x6fae3a, trouser: 0x4f8a2a, boot: 0x3a6a22, cuff: 0xcfe89a }, chef: { coat: WHITE, trouser: 0x3a4a6b, boot: BLACK, cuff: WHITE }, blanket: { coat: 0xffb0b8, trouser: 0xffb0b8, boot: 0xd97a86, cuff: 0xb3402f }, pudding: { coat: 0x4a2418, trouser: 0x3a1a12, boot: BLACK, cuff: WHITE },
  fighter: { coat: 0xa9b4c6, trouser: 0x5a6378, boot: 0x3a4252, cuff: 0x7d8799 }, wizard: { coat: 0x2f4fb8, trouser: 0x24398a, boot: 0x5a3a7a, cuff: GOLD }, cleric: { coat: 0xfff8e8, trouser: 0xf0e2c0, boot: 0xc9963a, cuff: GOLD }, rogue: { coat: 0x3a3350, trouser: 0x2a2540, boot: BLACK, cuff: 0x8a4fd1 }, master20: { coat: 0x5a2f8a, trouser: 0x3f2068, boot: BLACK, cuff: GOLD }, double: { coat: 0x9a5fe0, trouser: 0x4a2f8a, boot: 0xff8a1f, cuff: WHITE }, roller: { coat: 0x1f1a2e, trouser: 0x1f1a2e, boot: 0xb3202f, cuff: WHITE }, infinity: { coat: 0x2a1c5a, trouser: 0x1a1040, boot: GOLD, cuff: GOLD },
  king: { coat: 0x7a2f8a, trouser: 0x4a1f5a, boot: GOLD, cuff: GOLD }, sombrero: { coat: INK, trouser: INK, boot: BROWN, cuff: RED },
  robot: { coat: 0xb9c4d6, trouser: 0x4a5674, boot: 0x8d97a8, cuff: 0x39c8e8 }, sock: { coat: 0xe2273b, trouser: 0xf6fbff, boot: 0xffc93c, cuff: 0xf6fbff }, jet: { coat: 0xf3f6fc, trouser: 0x2f6bff, boot: 0xe2273b, cuff: 0xff8a1f }, arcade: { coat: 0x3a2f7a, trouser: 0x171230, boot: 0xff3fd0, cuff: 0x39f3ff }, glitch: { coat: 0x2a1c5a, trouser: 0x171230, boot: 0x39f3ff, cuff: 0xff3fd0 }, flame: { coat: 0xe2452b, trouser: 0x7a1f1a, boot: 0xffa02e, cuff: 0xffc93c }, blizzard: { coat: 0x5cb8ee, trouser: 0xdff4ff, boot: 0xffffff, cuff: 0xffffff }, tornado: { coat: 0x7fb8ae, trouser: 0x4a7f86, boot: 0xe8f6f0, cuff: 0xe8f6f0 }, storm: { coat: 0x3b3f8f, trouser: 0x232659, boot: 0xffe14a, cuff: 0xffe14a }, ghost: { coat: 0xf2f6ff, trouser: 0xf2f6ff, boot: 0xd6e2ff, cuff: 0xffffff },
};
// The suits with fire, ice, wind, lightning and ghosts. A mixed suit has two of these on top of each other.
function element(outfit, p, blue = false) {
  if (outfit === 'flame') {
    const lick = (g, x, y, z, s) => { const l = pivot(g, x, y, z); add(l, 'cone', [0.13 * s, 0.46 * s, 8], blue ? 0x2f6bff : 0xff5a1f, [0, 0.2 * s, 0], { glow: 1 }); add(l, 'cone', [0.08 * s, 0.34 * s, 8], blue ? 0x39c8ff : 0xffa02e, [0, 0.17 * s, 0.05 * s], { glow: 1 }); add(l, 'cone', [0.045 * s, 0.22 * s, 6], blue ? 0xe6fbff : 0xffe98a, [0, 0.13 * s, 0.085 * s], { glow: 1 }); return l; };
    p.licks = []; for (let i = 0; i < 9; i++) { const a = 0.85 + i / 8 * 4.58; p.licks.push(lick(p.body, Math.sin(a) * 0.36, 0.22 + i % 2 * 0.16, Math.cos(a) * 0.36, 1.05 + i % 3 * 0.16)); } for (let i = 0; i < 5; i++) { const a = -1.3 + i * 0.65; p.licks.push(lick(p.head, Math.sin(a) * 0.24, 0.24 + Math.cos(a) * 0.1, -0.06, 1.35 - Math.abs(a) * 0.35)); } p.licks.push(lick(p.head, 0, 0.32, -0.02, 1.7)); add(p.body, 'sph', [0.075, 10], blue ? 0xe6fbff : 0xffe98a, [0, 0.55, 0.25], { glow: 1 });
  } else if (outfit === 'blizzard') {
    const ICE = 0xbfe9ff; for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.375, h = 0.46 - Math.abs(a) * 0.12; add(p.head, 'cone', [0.07, h, 5], i % 2 ? 0x7fd0ff : ICE, [Math.sin(a) * 0.3, 0.2 + h * 0.4, Math.cos(a) * 0.16 - 0.08], { rot: [-0.15, 0, -a * 0.45], glow: 0.4 }); } add(p.head, 'tor', [0.34, 0.06], WHITE, [0, 0.15, -0.01], { rot: [Math.PI / 2 - 0.3, 0, 0] }); add(p.body, 'tor', [0.3, 0.08], WHITE, [0, 0.3, 0], { rot: [Math.PI / 2, 0, 0] }); add(p.body, 'gem', [0.11], 0x7fe0ff, [0, 0.55, 0.24], { glow: 0.9 });
    for (const s of SIDES) for (let i = 0; i < 3; i++) add(p.body, 'cone', [0.06, 0.3 - i * 0.05, 5], ICE, [s * (0.3 + i * 0.05), 0.78 - i * 0.07, -0.04], { rot: [0, 0, -s * (0.5 + i * 0.45)], glow: 0.35 });
    p.drift = [0, 1].map(k => pivot(p.body, 0, 0, 0)); p.drift.forEach((g, k) => { for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283, r = 0.58 + k * 0.16, y = 0.25 + (i * 0.37 + k * 0.5) % 1.15; for (const q of [0, 1.047, 2.094]) add(g, 'raw', [0.15, 0.03, 0.03], WHITE, [Math.sin(a) * r, y, Math.cos(a) * r], { rot: [0, a, q], glow: 1 }); } });
  } else if (outfit === 'tornado') {
    // The rings get wider towards the top, and each one leans and turns at its own speed.
    p.whirl = []; for (let i = 0; i < 6; i++) { const w = pivot(p.body, 0, -0.16 + i * 0.12, 0), r = 0.24 + i * 0.075; p.whirl.push(w); add(w, 'tor', [r, 0.04, Math.PI * 1.55], i % 2 ? 0xcfe8e2 : 0xf4fffb, [0, 0, 0], { rot: [Math.PI / 2 + 0.12, 0, i], glow: 0.75 }); add(w, 'raw', [0.07, 0.05, 0.05], [0x7ec850, 0xffc93c, 0xe2273b][i % 3], [Math.sin(i * 2) * r, 0.05, Math.cos(i * 2) * r]); }
    for (let i = 0; i < 4; i++) add(p.head, 'tor', [0.27 - i * 0.065, 0.06 - i * 0.008], i % 2 ? 0xcfe8e2 : 0xf4fffb, [i * 0.035, 0.27 + i * 0.12, -0.05], { rot: [Math.PI / 2, 0.12 * (i % 2 ? 1 : -1), 0], glow: 0.35 }); add(p.head, 'cone', [0.05, 0.2, 8], 0xf4fffb, [0.17, 0.78, -0.05], { rot: [0, 0, -0.5], glow: 0.35 });
  } else if (outfit === 'storm') {
    const bolt = (g, x, y, z, s, turn = 0) => { const b = pivot(g, x, y, z); b.rotation.z = turn; add(b, 'raw', [0.07 * s, 0.24 * s, 0.05 * s], 0xffe14a, [0.045 * s, 0.13 * s, 0], { rot: [0, 0, -0.45], glow: 1 }); add(b, 'raw', [0.17 * s, 0.055 * s, 0.05 * s], 0xffe14a, [0, 0.02 * s, 0], { glow: 1 }); add(b, 'raw', [0.06 * s, 0.24 * s, 0.05 * s], 0xffe14a, [-0.045 * s, -0.1 * s, 0], { rot: [0, 0, -0.45], glow: 1 }); return b; };
    bolt(p.body, 0, 0.55, 0.27, 0.8); for (const [x, y, z, r] of [[0, 0.32, -0.05, 0.25], [0.2, 0.26, 0, 0.2], [-0.2, 0.27, 0, 0.2], [0.1, 0.41, -0.05, 0.17], [-0.11, 0.4, -0.05, 0.17]]) add(p.head, 'sph', [r, 14], 0x9aa3cf, [x, y, z]); for (const s of SIDES) { bolt(p.head, s * 0.3, 0.52, 0, 1.15, -s * 0.5); add(p.body, 'sph', [0.14, 12], 0x9aa3cf, [s * 0.31, 0.7, 0]); }      // a little thundercloud for a hat
    p.sparks = [0, 1, 2].map(i => { const g = pivot(p.body, 0, 0.3 + i * 0.32, 0); bolt(g, 0, 0, 0.56, 0.8, i); return g; });
  } else if (outfit === 'gold') {
    // White and gold, with a star on the chest, a crown of stars and two small wings.
    const star = (g, x, y, z, s, rot = 0) => { for (let i = 0; i < 5; i++) { const a = rot + i / 5 * 6.283; add(g, 'cone', [0.055 * s, 0.17 * s, 4], GOLD, [x + Math.sin(a) * 0.075 * s, y + Math.cos(a) * 0.075 * s, z], { rot: [0, 0, -a], scale: [1, 1, 0.5], glow: 0.7 }); } add(g, 'sph', [0.06 * s, 10], 0xffe98a, [x, y, z], { scale: [1, 1, 0.6], glow: 0.7 }); };
    add(p.body, 'tor', [0.29, 0.05], GOLD, [0, 0.31, 0], { rot: [Math.PI / 2, 0, 0] }); add(p.body, 'cyl', [0.262, 0.28, 0.06], GOLD, [0, 0.46, 0]); star(p.body, 0, 0.57, 0.26, 0.9); add(p.head, 'tor', [0.33, 0.035], GOLD, [0, 0.17, 0], { rot: [Math.PI / 2 - 0.35, 0, 0], glow: 0.4 }); star(p.head, 0, 0.36, 0.25, 1.25); for (const s of SIDES) star(p.head, s * 0.25, 0.32, 0.13, 0.85);
    for (const s of SIDES) for (let i = 0; i < 4; i++) add(p.body, 'sph', [0.17 - i * 0.02, 12], i % 2 ? 0xfff1c4 : WHITE, [s * (0.36 + i * 0.13), 0.72 + i * 0.09, -0.24], { rot: [0, 0, s * (0.5 - i * 0.3)], scale: [0.6, 1.5, 0.3], glow: 0.25 });
  } else if (outfit === 'ghost') {
    const SHEET = 0xf2f6ff; add(p.body, 'cyl', [0.24, 0.4, 0.5, 18], SHEET, [0, 0.46, 0]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; add(p.body, 'cone', [0.14, 0.22, 6], SHEET, [Math.sin(a) * 0.33, 0.13, Math.cos(a) * 0.33], { rot: [Math.PI, 0, 0] }); }      // an old bed sheet, with a wavy edge
    add(p.head, 'dome', [0.42, 1.8], SHEET, [0, 0.04, -0.05], { rot: [-0.5, 0, 0] }); add(p.head, 'cone', [0.13, 0.42, 10], SHEET, [0.05, 0.5, -0.12], { rot: [-0.5, 0, -0.35] }); for (const s of SIDES) add(p.head, 'sph', [0.055, 10], INK, [s * 0.13, 0.32, 0.27], { scale: [0.8, 1.3, 0.5] }); add(p.head, 'sph', [0.045, 10], INK, [0, 0.22, 0.34], { scale: [1.2, 1, 0.5] });
  } else return false;
  return true;
}
function hero(color, wear) {
  const mix = OUTFITS[wear]?.mix, outfit = mix ? mix[0] : wear, BLUE = wear === 'blueflame';
  const m = start(), { p } = m, w = WEAR[outfit], hood = outfit === 'plain' ? color : w.coat;
  legs(p, { trouser: w.trouser, boot: w.boot, curl: outfit === 'plain' || outfit === 'master' });
  add(p.body, 'cyl', [0.19, 0.3, 0.42, 18], w.coat, [0, 0.5, 0]); arms(p, { sleeve: w.coat, cuff: w.cuff, hand: outfit === 'snowman' ? 0x5a4a6a : SKIN });
  p.cape = pivot(p.body, 0, 0.7, -0.14); add(p.cape, 'box', [0.44, 0.44, 0.05, 0.02], color, [0, -0.2, -0.13], { rot: [0.3, 0, 0] });
  add(p.body, 'tor', [0.17, 0.075], color, [0, 0.72, 0.01], { rot: [Math.PI / 2, 0, 0] }); add(p.body, 'box', [0.1, 0.24, 0.06, 0.02], color, [0.11, 0.6, 0.22], { rot: [-0.2, 0, 0.15] });
  p.head = pivot(p.body, 0, 1.02, 0.02);
  const child = finer('child'); if (child) child(p.head, SKIN, color); else {
  add(p.head, 'sph', [0.33, 22], SKIN, [0, 0, 0], { scale: [1, 0.94, 0.95] }); face(p.head, 0.295, { y: -0.01, gap: 0.125, r: 0.075 }); add(p.head, 'sph', [0.04, 10], 0xffb08a, [0, -0.06, 0.33]);
  for (const s of SIDES) add(p.head, 'cone', [0.085, 0.3, 10], SKIN, [s * 0.4, 0, 0], { rot: [0, 0, -s * 1.3], scale: [1, 1, 0.55] });
  }
  if (!['master', 'guardian', 'toy', 'pirate', 'mushroom', 'santa', 'robot', 'chef', 'stinky', 'wizard', 'fighter', 'pudding', 'roller'].includes(outfit)) add(p.head, 'dome', [0.375, 1.75], hood, [0, 0.03, -0.035], { rot: [-0.45, 0, 0] });

  if (mix) mix.forEach(o => element(o, p, BLUE)); else if (element(outfit, p)) ; else if (outfit === 'plain') {
    add(p.body, 'cyl', [0.27, 0.285, 0.07], BROWN, [0, 0.46, 0]); add(p.body, 'box', [0.11, 0.1, 0.04], GOLD, [0, 0.46, 0.28]);
    add(p.head, 'cone', [0.2, 0.34], color, [0, 0.38, -0.16], { rot: [-0.6, 0, 0] }); p.tail = pivot(p.head, 0, 0.52, -0.26); add(p.tail, 'cone', [0.09, 0.26], color, [0, -0.02, -0.09], { rot: [-2.1, 0, 0] }); add(p.tail, 'sph', [0.08, 12], GOLD, [0, -0.1, -0.21]);
  } else if (outfit === 'explorer') {
    add(p.body, 'tor', [0.29, 0.065], WHITE, [0, 0.31, 0], { rot: [Math.PI / 2, 0, 0] }); add(p.body, 'box', [0.07, 0.4, 0.04], WHITE, [0, 0.5, 0.25], { rot: [-0.25, 0, 0] });
    for (let i = 0; i < 11; i++) { const a = -2 + i * 0.4; add(p.head, 'sph', [0.075, 10], WHITE, [Math.sin(a) * 0.34, 0.06 + Math.cos(a) * 0.31, 0.15]); }
    for (const s of SIDES) { add(p.head, 'tor', [0.1, 0.03], 0x59402f, [s * 0.12, 0.24, 0.27], { rot: [-0.5, 0, 0] }); add(p.head, 'sph', [0.09, 12], 0x8fdcff, [s * 0.12, 0.24, 0.265], { scale: [1, 1, 0.4], rot: [-0.5, 0, 0] }); }
  } else if (outfit === 'master') {
    add(p.body, 'cyl', [0.27, 0.285, 0.08], BLACK, [0, 0.46, 0]); add(p.body, 'box', [0.13, 0.12, 0.04], GOLD, [0, 0.46, 0.28]); for (const y of [0.56, 0.65]) for (const s of SIDES) add(p.body, 'sph', [0.028, 8], GOLD, [s * 0.07, y, 0.235 - (y - 0.56) * 0.3]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; add(p.body, 'cone', [0.09, 0.16, 4], RED, [Math.sin(a) * 0.2, 0.66, Math.cos(a) * 0.2], { rot: [Math.PI - Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5] }); }
    add(p.head, 'cyl', [0.44, 0.44, 0.05, 22], 0x1c8a48, [0, 0.22, -0.03], { rot: [-0.18, 0, 0] }); add(p.head, 'cyl', [0.17, 0.3, 0.42, 20], 0x1c8a48, [0, 0.42, -0.07], { rot: [-0.18, 0, 0] }); add(p.head, 'cyl', [0.285, 0.305, 0.08, 20], RED, [0, 0.27, -0.04], { rot: [-0.18, 0, 0] }); add(p.head, 'cap', [0.045, 0.3], color, [0.26, 0.48, -0.05], { rot: [0, 0, -0.5], scale: [1, 1, 0.5] }); add(p.head, 'sph', [0.07, 10], GOLD, [0, 0.65, -0.11]);
  } else if (outfit === 'reindeer') {
    add(p.body, 'sph', [0.2, 14], 0xe6c39a, [0, 0.5, 0.13], { scale: [0.9, 1, 0.8] }); add(p.head, 'sph', [0.075, 12], RED, [0, 0.27, 0.32]); for (const s of SIDES) {
      add(p.head, 'cone', [0.1, 0.24, 10], 0x9a6236, [s * 0.36, 0.24, -0.06], { rot: [0, 0, -s * 1.1], scale: [1, 1, 0.5] }); add(p.head, 'cap', [0.04, 0.34], 0x6b4526, [s * 0.2, 0.5, -0.08], { rot: [0, 0, -s * 0.4] }); add(p.head, 'cap', [0.035, 0.16], 0x6b4526, [s * 0.33, 0.5, -0.08], { rot: [0, 0, -s * 1.3] }); add(p.head, 'cap', [0.032, 0.14], 0x6b4526, [s * 0.2, 0.66, -0.08], { rot: [0, 0, s * 0.5] });
    }
  } else if (outfit === 'snowman') {
    add(p.body, 'sph', [0.33, 20], SNOW, [0, 0.47, 0]); for (const y of [0.4, 0.52, 0.63]) add(p.body, 'sph', [0.04, 8], BLACK, [0, y, 0.325 - Math.abs(y - 0.5) * 0.25]);
    add(p.head, 'cone', [0.06, 0.26, 10], 0xff8a1f, [0, 0.25, 0.4], { rot: [1.35, 0, 0] }); for (const s of SIDES) add(p.head, 'sph', [0.04, 8], BLACK, [s * 0.13, 0.32, 0.24]); add(p.head, 'cyl', [0.27, 0.27, 0.04, 18], BLACK, [0, 0.41, -0.1], { rot: [-0.25, 0, 0] }); add(p.head, 'cyl', [0.17, 0.17, 0.24, 18], BLACK, [0, 0.53, -0.13], { rot: [-0.25, 0, 0] }); add(p.head, 'cyl', [0.175, 0.175, 0.06, 18], color, [0, 0.45, -0.11], { rot: [-0.25, 0, 0] });
  } else if (outfit === 'ginger') {
    const ICING = 0xfff6e8; add(p.body, 'box', [0.5, 0.36, 0.42, 0.1], 0xc67a35, [0, 0.54, 0]); for (const y of [0.4, 0.68]) add(p.body, 'box', [0.51, 0.035, 0.43, 0.015], ICING, [0, y, 0]); for (const [y, c] of [[0.6, RED], [0.49, GREEN]]) add(p.body, 'sph', [0.05, 10], c, [0, y, 0.21]);
    for (const s of SIDES) { add(p.body, 'dome', [0.15], 0xc67a35, [s * 0.3, 0.66, 0]); add(p.body, 'tor', [0.14, 0.028], ICING, [s * 0.3, 0.66, 0], { rot: [Math.PI / 2, 0, 0] }); add(p.head, 'sph', [0.07, 10], s < 0 ? RED : GREEN, [s * 0.24, 0.3, 0.14]); }
    for (let i = 0; i < 9; i++) { const a = -1.5 + i * 0.375; add(p.head, 'sph', [0.045, 8], ICING, [Math.sin(a) * 0.36, 0.1 + Math.cos(a) * 0.29, 0.17]); }
  } else if (outfit === 'guardian') {
    add(p.body, 'gem', [0.12], WHITE, [0, 0.54, 0.24], { scale: [1, 1, 0.5], glow: 1 }); for (const s of SIDES) { add(p.body, 'dome', [0.15], GOLD, [s * 0.3, 0.68, 0]); add(p.body, 'cone', [0.07, 0.17, 5], GOLD, [s * 0.36, 0.83, 0], { rot: [0, 0, -s * 0.5] }); }
    add(p.head, 'dome', [0.365, 1.5], 0xffcf4a, [0, 0.05, -0.03], { rot: [-0.5, 0, 0] }); add(p.head, 'tor', [0.33, 0.045], WHITE, [0, 0.16, 0.0], { rot: [Math.PI / 2 - 0.35, 0, 0] });
    p.star = pivot(p.head, 0, 0.56, -0.05); star(p.star, 0.2); for (let i = 0; i < 5; i++) { const a = -1.2 + i * 0.6; add(p.head, 'cone', [0.05, 0.17, 6], GOLD, [Math.sin(a) * 0.3, 0.38 - Math.abs(a) * 0.06, Math.cos(a) * 0.22]); }
  } else if (outfit === 'toy') {
    for (const y of [0.44, 0.54, 0.64]) { add(p.body, 'box', [0.3, 0.035, 0.03], GOLD, [0, y, 0.27 - (y - 0.44) * 0.3]); for (const s of SIDES) add(p.body, 'sph', [0.032, 8], GOLD, [s * 0.14, y, 0.25 - (y - 0.44) * 0.3]); }
    for (const s of SIDES) { add(p.body, 'cyl', [0.12, 0.12, 0.05], GOLD, [s * 0.29, 0.7, 0]); add(p.head, 'sph', [0.07, 10], 0xff7a7a, [s * 0.2, -0.1, 0.24], { scale: [1, 1, 0.5] }); }
    add(p.head, 'cyl', [0.3, 0.335, 0.5, 20], BLACK, [0, 0.42, -0.05], { rot: [-0.1, 0, 0] }); add(p.head, 'cyl', [0.34, 0.345, 0.06, 20], GOLD, [0, 0.19, -0.02], { rot: [-0.1, 0, 0] }); add(p.head, 'cyl', [0.16, 0.16, 0.04, 14], GOLD, [0, 0.44, 0.27], { rot: [1.47, 0, 0] }); add(p.head, 'cap', [0.06, 0.18], color, [0, 0.76, 0.04]);
  } else if (outfit === 'pirate') {
    add(p.body, 'cyl', [0.27, 0.285, 0.09], BLACK, [0, 0.46, 0]); add(p.body, 'box', [0.14, 0.13, 0.04], GOLD, [0, 0.46, 0.28]); add(p.body, 'box', [0.12, 0.2, 0.05], WHITE, [0, 0.6, 0.22], { rot: [-0.25, 0, 0] });
    add(p.head, 'dome', [0.35, 1.6], BLACK, [0, 0.08, -0.03]); add(p.head, 'cyl', [0.5, 0.42, 0.07, 20], BLACK, [0, 0.17, -0.02], { scale: [1.15, 1, 0.75] }); for (const s of SIDES) add(p.head, 'box', [0.5, 0.26, 0.05, 0.02], BLACK, [s * 0.22, 0.3, 0.2], { rot: [-0.1, s * 0.5, -s * 0.35] }); add(p.head, 'sph', [0.095, 12], WHITE, [0, 0.33, 0.29], { scale: [1, 0.95, 0.5] }); for (const s of SIDES) add(p.head, 'sph', [0.028, 8], BLACK, [s * 0.035, 0.34, 0.335]); add(p.head, 'box', [0.09, 0.04, 0.05], WHITE, [0, 0.25, 0.3]);
    add(p.head, 'cyl', [0.09, 0.09, 0.03, 14], BLACK, [0.125, 0, 0.33], { rot: [1.5, 0, 0] }); add(p.head, 'box', [0.42, 0.03, 0.03], BLACK, [0.03, 0.09, 0.32], { rot: [0, 0, -0.3] }); add(p.head, 'cap', [0.05, 0.28], color, [-0.34, 0.46, -0.05], { rot: [0, 0, 0.7] }); add(p.head, 'tor', [0.05, 0.014], GOLD, [-0.43, -0.12, 0]);
  } else if (outfit === 'clock') {
    add(p.body, 'cyl', [0.17, 0.17, 0.05, 20], WHITE, [0, 0.54, 0.24], { rot: [1.4, 0, 0] }); add(p.body, 'tor', [0.17, 0.028], GOLD, [0, 0.54, 0.26], { rot: [-0.17, 0, 0] }); add(p.body, 'box', [0.024, 0.12, 0.02], BLACK, [0, 0.59, 0.285]); add(p.body, 'box', [0.09, 0.024, 0.02], BLACK, [0.04, 0.54, 0.29]);
    for (const s of SIDES) { add(p.head, 'cyl', [0.14, 0.14, 0.07, 12], GOLD, [s * 0.36, 0.2, -0.02], { rot: [0, 0, 1.57] }); for (let i = 0; i < 6; i++) add(p.head, 'box', [0.06, 0.05, 0.06], GOLD, [s * 0.36, 0.2 + Math.sin(i * 1.05) * 0.16, -0.02 + Math.cos(i * 1.05) * 0.16], { rot: [-i * 1.05, 0, 0] }); add(p.head, 'tor', [0.115, 0.028], 0x6b5a4a, [s * 0.125, 0, 0.32]); }
    p.star = pivot(p.head, 0, 0.42, -0.05); add(p.star, 'cyl', [0.035, 0.035, 0.26, 8], 0xd8dde6, [0, 0, 0]); for (const s of SIDES) add(p.star, 'tor', [0.095, 0.035], 0xd8dde6, [s * 0.11, 0.2, 0]);
  } else if (outfit === 'frost') {
    add(p.body, 'tor', [0.3, 0.075], WHITE, [0, 0.31, 0], { rot: [Math.PI / 2, 0, 0] }); add(p.body, 'gem', [0.1], 0x5cc8ff, [0, 0.56, 0.24], { glow: 0.8 }); for (const s of SIDES) add(p.body, 'cone', [0.08, 0.26, 5], 0xcdf3ff, [s * 0.32, 0.78, -0.02], { rot: [0, 0, -s * 0.6], glow: 0.3 });
    add(p.head, 'tor', [0.33, 0.045], WHITE, [0, 0.17, 0], { rot: [Math.PI / 2 - 0.35, 0, 0] }); for (let i = 0; i < 7; i++) { const a = -1.35 + i * 0.45, h = 0.42 - Math.abs(a) * 0.13; add(p.head, 'cone', [0.065, h, 5], i % 2 ? 0x8fe0ff : 0xe8faff, [Math.sin(a) * 0.3, 0.24 + h / 2, Math.cos(a) * 0.24], { glow: 0.45 }); }
  } else if (outfit === 'dragon') {
    add(p.body, 'sph', [0.21, 14], 0xffe08a, [0, 0.5, 0.13], { scale: [0.9, 1, 0.8] }); for (const y of [0.42, 0.52, 0.62]) add(p.body, 'box', [0.24, 0.02, 0.03], 0xe0a83a, [0, y, 0.295 - Math.abs(y - 0.5) * 0.3]);
    add(p.head, 'box', [0.34, 0.15, 0.24, 0.05], 0x2fae6a, [0, 0.27, 0.27], { rot: [-0.2, 0, 0] }); for (const s of SIDES) { add(p.head, 'sph', [0.03, 8], BLACK, [s * 0.08, 0.31, 0.4]); add(p.head, 'sph', [0.085, 12], WHITE, [s * 0.15, 0.4, 0.15]); add(p.head, 'sph', [0.045, 8], BLACK, [s * 0.15, 0.41, 0.225]); add(p.head, 'cone', [0.03, 0.08, 6], WHITE, [s * 0.11, 0.18, 0.37], { rot: [Math.PI, 0, 0] }); add(p.head, 'cone', [0.06, 0.28, 8], GOLD, [s * 0.2, 0.52, -0.1], { rot: [-0.5, 0, -s * 0.35] }); add(p.body, 'cone', [0.24, 0.5, 3], 0xff8a1f, [s * 0.46, 0.74, -0.2], { rot: [0, 0, -s * 1.0], scale: [1, 1, 0.16] }); }
    for (let i = 0; i < 4; i++) add(p.head, 'cone', [0.07, 0.18, 4], 0xff8a1f, [0, 0.42 - i * 0.11, -0.16 - i * 0.09], { rot: [-0.7 - i * 0.35, 0, 0] });
  } else if (outfit === 'unicorn') {
    const RAINBOW = [0xff5a6a, 0xff9f3a, 0xffe14a, 0x5fd86a, 0x4da6ff, 0xb06cff]; add(p.head, 'cone', [0.075, 0.42, 10], GOLD, [0, 0.52, 0.2], { rot: [0.35, 0, 0], glow: 0.3 }); for (const y of [0.42, 0.52]) add(p.head, 'tor', [0.055 - (y - 0.42) * 0.2, 0.013], WHITE, [0, y, 0.165 + (y - 0.42) * 0.36], { rot: [Math.PI / 2 + 0.35, 0, 0] });
    for (const s of SIDES) { add(p.head, 'cone', [0.09, 0.22, 8], WHITE, [s * 0.2, 0.42, 0], { rot: [0, 0, -s * 0.3] }); add(p.head, 'cone', [0.05, 0.14, 8], 0xffa8d0, [s * 0.2, 0.41, 0.05], { rot: [0, 0, -s * 0.3] }); } RAINBOW.forEach((c, i) => add(p.head, 'sph', [0.105, 10], c, [(i % 2 ? 1 : -1) * 0.06, 0.4 - i * 0.12, -0.17 - Math.sin(i * 0.6) * 0.17]));
    RAINBOW.forEach((c, i) => add(p.body, 'tor', [0.29 - i * 0.012, 0.022], c, [0, 0.34 + i * 0.042, 0], { rot: [Math.PI / 2, 0, 0] }));
  } else if (outfit === 'lantern') {
    add(p.head, 'cyl', [0.36, 0.38, 0.07, 20], GOLD, [0, 0.19, -0.02], { rot: [-0.2, 0, 0] }); add(p.head, 'cyl', [0.08, 0.08, 0.2, 10], 0x2c3448, [0, 0.45, 0.02]); add(p.head, 'cyl', [0.13, 0.13, 0.05, 12], GOLD, [0, 0.55, 0.02]); add(p.head, 'sph', [0.125, 14], 0xffd96a, [0, 0.67, 0.02], { glow: 1.3 }); for (let i = 0; i < 4; i++) add(p.head, 'box', [0.02, 0.22, 0.02], 0x2c3448, [Math.sin(i * 1.57 + 0.78) * 0.12, 0.67, 0.02 + Math.cos(i * 1.57 + 0.78) * 0.12]); add(p.head, 'cone', [0.16, 0.13, 12], GOLD, [0, 0.84, 0.02]);
    add(p.body, 'cyl', [0.27, 0.285, 0.07], GOLD, [0, 0.44, 0]); for (const [x, c] of [[-0.16, 0xffd96a], [0.02, 0xff9f5a]]) add(p.body, 'sph', [0.06, 10], c, [x, 0.36, 0.27], { glow: 1.1 });
  } else if (outfit === 'mushroom') {
    add(p.head, 'dome', [0.56, 1.5], RED, [0, 0.12, -0.03], { scale: [1, 0.85, 1] }); add(p.head, 'cyl', [0.55, 0.36, 0.07, 22], 0xf3e6d0, [0, 0.11, -0.03]); for (const [a, y, r] of [[0, 0.42, 0.1], [0.95, 0.32, 0.08], [-0.95, 0.34, 0.085], [2.4, 0.36, 0.1], [-2.3, 0.3, 0.08]]) { const k = Math.sqrt(Math.max(0.05, 1 - ((y - 0.12) / 0.476) ** 2)) * 0.54; add(p.head, 'sph', [r, 12], WHITE, [Math.sin(a) * k, y, Math.cos(a) * k - 0.03], { scale: [1, 1, 0.6], rot: [0, a, 0] }); } add(p.head, 'sph', [0.1, 12], WHITE, [0, 0.58, -0.03], { scale: [1, 0.4, 1] });
    for (const [x, y, s] of [[0.2, 0.36, 1], [-0.22, 0.4, 0.8]]) { add(p.body, 'cyl', [0.03 * s, 0.03 * s, 0.1 * s, 8], WHITE, [x, y, 0.27]); add(p.body, 'dome', [0.075 * s], 0x5cffd8, [x, y + 0.04, 0.27], { glow: 0.8 }); }
  } else if (outfit === 'bramble') {
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; add(p.head, 'cone', [0.05, 0.24, 6], i % 3 ? 0x3f5230 : 0x8a4fd1, [Math.sin(a) * 0.35, 0.28, Math.cos(a) * 0.32 - 0.03], { rot: [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6] }); } add(p.head, 'tor', [0.34, 0.045], 0x4a3a28, [0, 0.19, -0.03], { rot: [Math.PI / 2 - 0.2, 0, 0] }); add(p.head, 'tor', [0.33, 0.03], 0x6b8a48, [0, 0.21, -0.03], { rot: [Math.PI / 2 + 0.12, 0.2, 0] });
    for (const s of SIDES) { add(p.body, 'dome', [0.16], 0x4a3a28, [s * 0.3, 0.66, 0]); for (const r of [-0.7, 0, 0.7]) add(p.body, 'cone', [0.045, 0.2, 6], 0x8a4fd1, [s * (0.36 + Math.cos(r) * 0.06), 0.8, r * 0.14], { rot: [r * 0.8, 0, -s * 0.6] }); } for (const [y, t] of [[0.4, 0.25], [0.54, -0.3]]) add(p.body, 'tor', [0.275 - (y - 0.4) * 0.2, 0.03], 0x3f5230, [0, y, 0], { rot: [Math.PI / 2 + t, 0, 0] });
    for (let i = 0; i < 5; i++) add(p.body, 'sph', [0.045, 8], 0xff5a8a, [Math.sin(i * 1.257) * 0.06, 0.55 + Math.cos(i * 1.257) * 0.06, 0.28]); add(p.body, 'sph', [0.035, 8], GOLD, [0, 0.55, 0.31]);
  } else if (outfit === 'moth') {
    for (const s of SIDES) { for (const [x, y, r, k] of [[0.5, 0.82, 0.36, 1], [0.42, 0.38, 0.26, -1]]) { add(p.body, 'sph', [r, 16], 0x8f7ad0, [s * x, y, -0.24], { scale: [1.15, 0.85, 0.1], rot: [0, s * 0.25, s * 0.5 * k] }); add(p.body, 'sph', [r * 0.42, 12], 0xffe9a8, [s * (x + 0.04), y, -0.2], { scale: [1, 1, 0.14], glow: 0.6 }); add(p.body, 'sph', [r * 0.18, 8], 0x4a3f6b, [s * (x + 0.04), y, -0.15], { scale: [1, 1, 0.2] }); } add(p.head, 'cap', [0.022, 0.26], 0x4a3f6b, [s * 0.14, 0.48, 0.05], { rot: [0.2, 0, -s * 0.5] }); for (let i = 0; i < 4; i++) add(p.head, 'cap', [0.02, 0.1], 0xf3e6ff, [s * (0.12 + i * 0.045), 0.42 + i * 0.075, 0.05], { rot: [0, 0, s * 0.9] }); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; add(p.body, 'sph', [0.1, 10], 0xf3e6ff, [Math.sin(a) * 0.2, 0.76, Math.cos(a) * 0.2]); } add(p.head, 'tor', [0.11, 0.035, Math.PI * 1.3], 0xffe9a8, [0, 0.27, 0.27], { rot: [-0.4, 0, 0.9], glow: 0.8 });
  } else if (outfit === 'owl') {
    for (const s of SIDES) { add(p.head, 'cyl', [0.15, 0.15, 0.05, 18], 0xf0dcb8, [s * 0.14, 0.29, 0.24], { rot: [1.15, 0, 0] }); add(p.head, 'cyl', [0.1, 0.1, 0.06, 16], GOLD, [s * 0.14, 0.295, 0.25], { rot: [1.15, 0, 0], glow: 0.5 }); add(p.head, 'cyl', [0.055, 0.055, 0.07, 12], BLACK, [s * 0.14, 0.3, 0.26], { rot: [1.15, 0, 0] }); add(p.head, 'cone', [0.08, 0.26, 6], 0x5a4028, [s * 0.25, 0.48, 0.02], { rot: [0, 0, -s * 0.5] }); add(p.body, 'sph', [0.24, 14], 0x5a4028, [s * 0.36, 0.52, -0.08], { scale: [0.35, 1.15, 0.8], rot: [0, 0, s * 0.25] }); }
    add(p.head, 'cone', [0.05, 0.15, 6], 0xff9f3a, [0, 0.2, 0.36], { rot: [2.4, 0, 0] }); for (const [y, n] of [[0.4, 4], [0.5, 3], [0.6, 2]]) for (let i = 0; i < n; i++) add(p.body, 'sph', [0.06, 8], 0xf0dcb8, [(i - (n - 1) / 2) * 0.11, y, 0.275 - (y - 0.4) * 0.35], { scale: [0.8, 1, 0.4] });
  } else if (outfit === 'robot') {
    add(p.body, 'box', [0.34, 0.24, 0.06, 0.02], 0x4a5674, [0, 0.54, 0.25]); [0xff4b5c, GOLD, 0x4be07a].forEach((c, i) => add(p.body, 'sph', [0.035], c, [-0.09 + i * 0.09, 0.58, 0.29], { glow: 1 })); for (const s of SIDES) add(p.body, 'box', [0.17, 0.14, 0.24, 0.03], 0x8d97a8, [s * 0.3, 0.68, 0]);
    add(p.head, 'box', [0.74, 0.3, 0.66, 0.06], 0xb9c4d6, [0, 0.28, -0.04]); add(p.head, 'box', [0.76, 0.5, 0.3, 0.06], 0xb9c4d6, [0, 0.03, -0.24]); add(p.head, 'raw', [0.6, 0.09, 0.05], 0x39f3ff, [0, 0.24, 0.29], { glow: 1 }); for (const s of SIDES) add(p.head, 'cyl', [0.11, 0.11, 0.09], 0x4a5674, [s * 0.4, 0.04, -0.12], { rot: [0, 0, 1.57] }); add(p.head, 'cyl', [0.02, 0.02, 0.22], 0x4a5674, [0.16, 0.52, -0.04]); add(p.head, 'sph', [0.07], color, [0.16, 0.65, -0.04], { glow: 0.8 });
  } else if (outfit === 'sock') {
    for (const [y, c] of [[0.4, WHITE], [0.5, WHITE], [0.6, WHITE]]) add(p.body, 'cyl', [0.255 - (y - 0.4) * 0.22, 0.27 - (y - 0.4) * 0.22, 0.045, 18], c, [0, y, 0]); add(p.head, 'tor', [0.34, 0.075], WHITE, [0, 0.16, -0.01], { rot: [Math.PI / 2 - 0.3, 0, 0] }); add(p.head, 'cyl', [0.23, 0.31, 0.4, 18], RED, [0, 0.42, -0.1], { rot: [-0.2, 0, 0] }); for (const y of [0.33, 0.47]) add(p.head, 'cyl', [0.3 - (y - 0.3) * 0.2, 0.31 - (y - 0.3) * 0.2, 0.06, 18], WHITE, [0, y, -0.1], { rot: [-0.2, 0, 0] }); add(p.head, 'cap', [0.2, 0.26], RED, [0.14, 0.66, -0.13], { rot: [0, 0, 1.2] }); add(p.head, 'sph', [0.19], GOLD, [0.36, 0.6, -0.13]);      // a giant sock on your head
  } else if (outfit === 'jet') {
    for (const s of SIDES) { add(p.body, 'cyl', [0.1, 0.12, 0.42], RED, [s * 0.15, 0.56, -0.3]); add(p.body, 'cone', [0.1, 0.16], WHITE, [s * 0.15, 0.85, -0.3]); add(p.body, 'cone', [0.09, 0.26], 0xff8a1f, [s * 0.15, 0.24, -0.3], { rot: [Math.PI, 0, 0], glow: 1 }); add(p.head, 'cone', [0.05, 0.26, 4], RED, [s * 0.34, 0.2, -0.1], { rot: [0.5, 0, -s * 0.9] }); }
    add(p.head, 'tor', [0.36, 0.04], RED, [0, 0.12, -0.02], { rot: [Math.PI / 2 - 0.35, 0, 0] }); add(p.head, 'cone', [0.06, 0.34, 4], RED, [0, 0.42, -0.14], { rot: [-0.6, 0, 0] }); add(p.body, 'raw', [0.14, 0.14, 0.04], GOLD, [0, 0.55, 0.26], { rot: [0, 0, 0.785] });
  } else if (outfit === 'arcade') {
    add(p.body, 'raw', [0.3, 0.2, 0.04], 0x0d0a20, [0, 0.55, 0.26]); for (const [x, y, c] of [[-0.08, 0.58, 0x39f3ff], [0.08, 0.58, 0x39f3ff], [-0.05, 0.5, GOLD], [0.05, 0.5, GOLD], [0, 0.48, GOLD]]) add(p.body, 'raw', [0.045, 0.045, 0.03], c, [x, y, 0.285], { glow: 1 });
    for (const s of SIDES) { add(p.head, 'cyl', [0.15, 0.15, 0.12], 0xff3fd0, [s * 0.37, 0.03, 0], { rot: [0, 0, 1.57] }); add(p.head, 'cyl', [0.09, 0.09, 0.14], 0x39f3ff, [s * 0.38, 0.03, 0], { rot: [0, 0, 1.57], glow: 0.8 }); } add(p.head, 'tor', [0.39, 0.04, Math.PI], 0xff3fd0, [0, 0.05, 0]); add(p.head, 'cyl', [0.03, 0.03, 0.2], INK, [0, 0.5, 0]); add(p.head, 'sph', [0.11], RED, [0, 0.64, 0]);      // headphones, and a joystick on top
  } else if (outfit === 'glitch') {
    const C = [0x39f3ff, 0xff3fd0, WHITE]; for (let i = 0; i < 12; i++) { const a = i * 2.4; add(p.body, 'raw', [0.1, 0.07, 0.1], C[i % 3], [Math.sin(a) * 0.23, 0.36 + i * 0.026, Math.cos(a) * 0.23], { glow: 0.9 }); } for (let i = 0; i < 9; i++) { const a = -1.7 + i * 0.42; add(p.head, 'raw', [0.11, 0.11 + i % 3 * 0.08, 0.11], C[i % 3], [Math.sin(a) * 0.33, 0.24 + Math.cos(a) * 0.17, -0.02 - i % 2 * 0.1], { glow: 0.7 }); }
    for (const s of SIDES) add(p.body, 'raw', [0.2, 0.12, 0.3], s < 0 ? 0x39f3ff : 0xff3fd0, [s * 0.31, 0.7, 0], { glow: 0.6 }); for (const [x, y, c] of [[0.52, 0.86, 0], [-0.55, 0.5, 1], [0.48, 0.3, 1], [-0.46, 1.25, 0]]) add(p.body, 'raw', [0.09, 0.09, 0.09], C[c], [x, y, -0.1], { glow: 1 });      // bits of it are not quite in the right place
  } else if (outfit === 'king') {
    add(p.body, 'cone', [0.42, 0.7, 18], 0x7a2f8a, [0, 0.44, -0.08]); add(p.body, 'tor', [0.4, 0.06], WHITE, [0, 0.12, -0.08], { rot: [Math.PI / 2, 0, 0] }); add(p.body, 'tor', [0.24, 0.08], WHITE, [0, 0.72, 0], { rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 6; i++) add(p.body, 'sph', [0.02], BLACK, [Math.sin(i * 1.05) * 0.26, 0.76, Math.cos(i * 1.05) * 0.26]); add(p.body, 'sph', [0.06], RED, [0, 0.64, 0.27]);
    add(p.head, 'cyl', [0.31, 0.27, 0.18, 18], GOLD, [0, 0.27, -0.02]); for (let i = 0; i < 7; i++) { const a = i * 0.898; add(p.head, 'cone', [0.075, 0.2, 6], GOLD, [Math.sin(a) * 0.27, 0.44, Math.cos(a) * 0.27 - 0.02]); add(p.head, 'sph', [0.04], [RED, 0x2f6bff, 0x23a558][i % 3], [Math.sin(a) * 0.3, 0.27, Math.cos(a) * 0.3 - 0.02]); } add(p.head, 'sph', [0.22], 0x7a2f8a, [0, 0.36, -0.02]);
  } else if (outfit === 'sombrero') {
    const STRAW = 0xf0bc55, h = pivot(p.head, 0, 0.22, -0.02); h.rotation.x = -0.12; add(h, 'cyl', [0.62, 0.56, 0.06, 26], STRAW, [0, 0, 0]); add(h, 'tor', [0.6, 0.055], RED, [0, 0.05, 0], { rot: [Math.PI / 2, 0, 0] }); add(h, 'cone', [0.27, 0.5, 18], STRAW, [0, 0.25, 0]); add(h, 'cyl', [0.25, 0.28, 0.08, 18], RED, [0, 0.08, 0]); for (let i = 0; i < 12; i++) { const a = i * 0.5236; add(h, 'sph', [0.045], [0x23a558, WHITE, GOLD][i % 3], [Math.sin(a) * 0.6, 0.1, Math.cos(a) * 0.6]); }
    moustache(p.head, -0.08, 0.32); for (const s of SIDES) { add(p.body, 'raw', [0.05, 0.34, 0.03], GOLD, [s * 0.12, 0.54, 0.235], { rot: [-0.25, 0, 0] }); for (let i = 0; i < 3; i++) add(p.body, 'sph', [0.028], GOLD, [s * 0.19, 0.44 + i * 0.1, 0.22 - i * 0.02]); } add(p.body, 'cyl', [0.27, 0.285, 0.09], RED, [0, 0.4, 0]); add(p.body, 'raw', [0.16, 0.1, 0.05], RED, [0, 0.7, 0.24]); add(p.body, 'raw', [0.5, 0.3, 0.05], 0x39c8e8, [0, 0.56, -0.24]); for (let i = 0; i < 4; i++) add(p.body, 'raw', [0.06, 0.3, 0.055], [RED, GOLD, 0x7ad04a, 0xff5fa8][i], [-0.18 + i * 0.12, 0.56, -0.245]);
    for (const a of [p.armL, p.armR]) { const m = pivot(a, 0, -0.36, 0.05); add(m, 'cyl', [0.02, 0.025, 0.14], BROWN, [0, 0, 0]); add(m, 'sph', [0.085], a === p.armL ? RED : 0x23a558, [0, -0.12, 0], { scale: [1, 1.2, 1] }); add(m, 'tor', [0.08, 0.018], GOLD, [0, -0.12, 0], { rot: [Math.PI / 2, 0, 0] }); }
  } else if (outfit === 'chef') {
    add(p.head, 'cyl', [0.3, 0.28, 0.2, 18], WHITE, [0, 0.27, -0.03]); for (let i = 0; i < 7; i++) { const a = i * 0.898; add(p.head, 'sph', [0.15], WHITE, [Math.sin(a) * 0.2, 0.44, Math.cos(a) * 0.2 - 0.03]); } add(p.head, 'sph', [0.2], WHITE, [0, 0.5, -0.03]);
    add(p.body, 'tor', [0.21, 0.06], RED, [0, 0.72, 0], { rot: [Math.PI / 2, 0, 0] }); for (const s of SIDES) for (let i = 0; i < 3; i++) add(p.body, 'sph', [0.026], BLACK, [s * 0.07, 0.62 - i * 0.09, 0.225 + i * 0.022]); moustache(p.head, -0.09, 0.31, 0.8);
  } else if (outfit === 'stinky') {
    const A = 0x7cc043, B = 0x5f9e33, C = 0xa9d86a; add(p.body, 'sph', [0.34], A, [0, 0.5, 0], { scale: [1, 0.9, 1] }); for (let i = 0; i < 7; i++) { const a = i * 0.898; add(p.body, 'sph', [0.2], i % 2 ? B : A, [Math.sin(a) * 0.24, 0.42, Math.cos(a) * 0.24], { scale: [0.95, 1.25, 0.45], rot: [0, a, 0] }); add(p.body, 'raw', [0.025, 0.34, 0.02], C, [Math.sin(a) * 0.335, 0.43, Math.cos(a) * 0.335], { rot: [0, a, 0] }); }
    add(p.head, 'dome', [0.39, 1.5], A, [0, 0.05, -0.05], { rot: [-0.45, 0, 0] }); for (let i = 0; i < 6; i++) { const a = 1.0 + i * 0.857; add(p.head, 'sph', [0.22], i % 2 ? B : A, [Math.sin(a) * 0.29, 0.1, Math.cos(a) * 0.29 - 0.05], { scale: [1, 1.3, 0.4], rot: [-0.25, a, 0] }); add(p.head, 'raw', [0.025, 0.34, 0.02], C, [Math.sin(a) * 0.385, 0.12, Math.cos(a) * 0.385 - 0.05], { rot: [0, a, 0] }); }
    for (const [x, r, s] of [[-0.14, 0.55, 1], [0.14, -0.55, 1], [0, 0, 1.25]]) { const l = pivot(p.head, x, 0.4, -0.06); l.rotation.z = r; add(l, 'sph', [0.13 * s], s > 1 ? C : A, [0, 0.13, 0], { scale: [0.75, 1.5, 0.35] }); add(l, 'raw', [0.02, 0.3 * s, 0.1], B, [0, 0.1, 0]); } p.drift = [pivot(p.body, 0, 0, 0)]; for (let i = 0; i < 3; i++) { const a = i * 2.1, f = pivot(p.drift[0], Math.sin(a) * 0.55, 0.9 + i * 0.18, Math.cos(a) * 0.55); add(f, 'sph', [0.035], BLACK, [0, 0, 0]); for (const s of SIDES) add(f, 'sph', [0.035], WHITE, [s * 0.04, 0.025, 0], { scale: [1, 0.3, 0.6] }); }      // flies
  } else if (outfit === 'blanket') {
    for (const s of SIDES) { add(p.head, 'cone', [0.1, 0.2, 4], 0xff9aa6, [s * 0.24, 0.33, 0], { rot: [0.2, 0, -s * 0.5] }); } add(p.head, 'cyl', [0.09, 0.1, 0.08], 0xff8896, [0, -0.03, 0.33], { rot: [Math.PI / 2, 0, 0] }); for (const s of SIDES) add(p.head, 'sph', [0.022], 0xa8404f, [s * 0.035, -0.03, 0.375]);
    for (let i = 0; i < 4; i++) { add(p.body, 'tor', [0.285 - i * 0.03, 0.075], i % 2 ? 0xf3c9a8 : 0xb3402f, [0, 0.33 + i * 0.1, 0], { rot: [Math.PI / 2 + 0.16, 0.12, 0] }); } add(p.body, 'tor', [0.055, 0.02, 5], 0xff8896, [0, 0.42, -0.33], { rot: [0, 1.57, 0] });
  } else if (outfit === 'pudding') {
    add(p.body, 'sph', [0.36], 0x4a2418, [0, 0.5, 0], { scale: [1, 0.85, 1] }); for (let i = 0; i < 12; i++) { const a = i * 2.4; add(p.body, 'sph', [0.035], i % 3 ? 0x24100a : 0xb3202f, [Math.sin(a) * 0.335, 0.4 + i % 4 * 0.07, Math.cos(a) * 0.335]); }
    add(p.head, 'dome', [0.38, 1.5], 0x4a2418, [0, 0.1, -0.05], { rot: [-0.25, 0, 0] }); add(p.head, 'dome', [0.4, 1.02], WHITE, [0, 0.12, -0.06], { rot: [-0.25, 0, 0] }); for (let i = 0; i < 8; i++) { const a = i * 0.785; add(p.head, 'cap', [0.055, 0.06 + i % 3 * 0.04], WHITE, [Math.sin(a) * 0.35, 0.26 - i % 3 * 0.02, Math.cos(a) * 0.35 - 0.08]); }
    for (const s of SIDES) add(p.head, 'cone', [0.085, 0.26, 4], 0x23a558, [s * 0.14, 0.55, -0.12], { rot: [0, 0, -s * 1.25], scale: [1, 1, 0.4] }); for (const [x, y] of [[-0.05, 0.57], [0.06, 0.58], [0, 0.63]]) add(p.head, 'sph', [0.055], RED, [x, y, -0.1]);
  } else if (outfit === 'fighter') {
    const ST = 0xc3ccda; add(p.head, 'dome', [0.385, 1.45], ST, [0, 0.06, -0.03], { rot: [-0.2, 0, 0] }); add(p.head, 'tor', [0.37, 0.04], GOLD, [0, 0.12, -0.03], { rot: [Math.PI / 2 - 0.2, 0, 0] }); add(p.head, 'raw', [0.06, 0.2, 0.05], ST, [0, 0.1, 0.35]); for (let i = 0; i < 6; i++) add(p.head, 'sph', [0.085], RED, [0, 0.47 - i * i * 0.018, 0.06 - i * 0.1]);
    for (const s of SIDES) { add(p.body, 'sph', [0.13], ST, [s * 0.29, 0.72, 0], { scale: [1, 0.75, 1] }); } add(p.body, 'cyl', [0.235, 0.285, 0.26, 16], ST, [0, 0.55, 0.01]); add(p.body, 'cyl', [0.27, 0.285, 0.07], BROWN, [0, 0.39, 0]); add(p.body, 'box', [0.11, 0.1, 0.04], GOLD, [0, 0.39, 0.28]);
    const sh = pivot(p.armL, 0.1, -0.24, 0.1); sh.rotation.y = 0.9; add(sh, 'cyl', [0.24, 0.24, 0.05, 20], color, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }); add(sh, 'tor', [0.24, 0.035], ST, [0, 0, 0.01]); star(pivot(sh, 0, 0, 0.05), 0.12);
  } else if (outfit === 'wizard') {
    const h = pivot(p.head, 0, 0.2, -0.04); h.rotation.x = -0.12; add(h, 'cyl', [0.52, 0.5, 0.04, 26], 0x2f4fb8, [0, 0, 0]); add(h, 'cone', [0.31, 0.5, 18], 0x2f4fb8, [0, 0.25, 0]); add(h, 'cone', [0.15, 0.34, 12], 0x2f4fb8, [0.05, 0.55, -0.03], { rot: [0.1, 0, -0.45] }); add(h, 'cyl', [0.29, 0.31, 0.07, 18], GOLD, [0, 0.06, 0]);
    for (const [a, y, r] of [[0.3, 0.22, 0.07], [-0.7, 0.3, 0.05], [1.5, 0.25, 0.06], [2.8, 0.2, 0.07], [-2, 0.2, 0.06]]) star(pivot(h, Math.sin(a) * 0.235, y, Math.cos(a) * 0.235), r, GOLD, 0.6); beard(p.head, 0.16, 0.8); moustache(p.head, -0.1, 0.32); for (let i = 0; i < 5; i++) star(pivot(p.body, Math.sin(i * 1.3 - 0.9) * 0.27, 0.4 + i % 2 * 0.14, Math.cos(i * 1.3 - 0.9) * 0.27), 0.05, GOLD, 0.5);
  } else if (outfit === 'cleric') {
    add(p.head, 'tor', [0.24, 0.03], GOLD, [0, 0.56, -0.06], { rot: [Math.PI / 2 - 0.15, 0, 0], glow: 1 }); add(p.body, 'raw', [0.17, 0.4, 0.03], GOLD, [0, 0.47, 0.27], { rot: [-0.25, 0, 0] }); add(p.body, 'raw', [0.1, 0.36, 0.035], WHITE, [0, 0.47, 0.275], { rot: [-0.25, 0, 0] }); add(p.body, 'sph', [0.07], RED, [-0.035, 0.6, 0.25], { glow: 0.4 }); add(p.body, 'sph', [0.07], RED, [0.035, 0.6, 0.25], { glow: 0.4 }); add(p.body, 'cone', [0.085, 0.13, 4], RED, [0, 0.53, 0.27], { rot: [Math.PI, 0.78, 0], glow: 0.4 });
    for (const s of SIDES) { const w = pivot(p.body, s * 0.1, 0.72, -0.2); for (let i = 0; i < 4; i++) add(w, 'sph', [0.13 - i * 0.015], WHITE, [s * (0.16 + i * 0.1), 0.12 - i * 0.06, -0.06], { scale: [1.5, 0.75, 0.4], rot: [0, 0, s * (0.5 - i * 0.3)] }); }
  } else if (outfit === 'rogue') {
    add(p.head, 'raw', [0.5, 0.11, 0.06], 0x1c1830, [0, 0.03, 0.27]); for (const s of SIDES) { add(p.head, 'sph', [0.062], WHITE, [s * 0.115, 0.03, 0.3], { scale: [1.1, 0.8, 0.5] }); add(p.head, 'sph', [0.034], INK, [s * 0.115, 0.03, 0.335]); } add(p.head, 'cone', [0.24, 0.3, 12], 0x3a3350, [0, 0.38, -0.16], { rot: [-0.75, 0, 0] });
    add(p.body, 'raw', [0.07, 0.56, 0.03], BROWN, [0, 0.55, 0.245], { rot: [-0.25, 0, 0.75] }); add(p.body, 'cyl', [0.27, 0.285, 0.07], BROWN, [0, 0.39, 0]); for (const s of SIDES) { add(p.body, 'cone', [0.035, 0.18, 4], 0xd8dee8, [s * 0.24, 0.28, 0.14], { rot: [Math.PI, 0, 0] }); add(p.body, 'sph', [0.07], 0xa9783c, [s * 0.15, 0.33, 0.25]); }
  } else if (outfit === 'master20') {
    add(p.body, 'cone', [0.43, 0.72, 18], 0x5a2f8a, [0, 0.45, -0.08]); for (let i = 0; i < 7; i++) star(pivot(p.body, Math.sin(i * 0.9) * 0.34, 0.24 + i % 2 * 0.15, Math.cos(i * 0.9) * 0.34 - 0.08), 0.05, GOLD, 0.6); add(p.body, 'tor', [0.25, 0.075], GOLD, [0, 0.72, 0], { rot: [Math.PI / 2, 0, 0] });
    const d = p.star = pivot(p.head, 0, 0.66, -0.06); add(d, 'gem', [0.2], RED, [0, 0, 0], { glow: 0.35 }); add(p.head, 'tor', [0.3, 0.035], GOLD, [0, 0.24, -0.03], { rot: [Math.PI / 2 - 0.15, 0, 0] }); for (let i = 0; i < 5; i++) add(p.head, 'cone', [0.045, 0.13, 6], GOLD, [Math.sin(i * 1.257) * 0.29, 0.32, Math.cos(i * 1.257) * 0.29 - 0.04]);
  } else if (outfit === 'double') {
    const x = (g, k, c) => { for (const s of SIDES) add(g, 'cap', [0.055 * k, 0.34 * k], c, [0, 0, 0], { rot: [0, 0, s * 0.785] }); }; x(pivot(p.body, 0, 0.54, 0.27), 0.75, WHITE); x(pivot(p.body, 0, 0.5, -0.31), 1, GOLD); for (const s of SIDES) { const a = pivot(p.head, s * 0.2, 0.36, -0.06); a.rotation.z = -s * 0.35; add(a, 'cyl', [0.022, 0.022, 0.24], 0x4a2f8a, [0, 0.1, 0]); x(pivot(a, 0, 0.32, 0), 0.72, 0xff8a1f); } add(p.body, 'cyl', [0.27, 0.285, 0.07], 0xff8a1f, [0, 0.39, 0]);
    const t = pivot(p.head, 0, 0.27, 0.27); add(t, 'cyl', [0.12, 0.12, 0.04, 16], GOLD, [0, 0, 0], { rot: [Math.PI / 2 - 0.4, 0, 0] });
  } else if (outfit === 'roller') {
    add(p.head, 'cyl', [0.42, 0.42, 0.045, 22], BLACK, [0, 0.24, -0.04], { rot: [-0.12, 0, 0] }); add(p.head, 'cyl', [0.3, 0.27, 0.42, 20], BLACK, [0, 0.46, -0.07], { rot: [-0.12, 0, 0] }); add(p.head, 'cyl', [0.285, 0.28, 0.09, 20], RED, [0, 0.3, -0.05], { rot: [-0.12, 0, 0] }); const card = pivot(p.head, 0.2, 0.42, 0.16); card.rotation.set(-0.1, 0.5, -0.3); add(card, 'raw', [0.15, 0.22, 0.02], WHITE, [0, 0, 0]); add(card, 'gem', [0.045], RED, [0, 0, 0.015]);
    add(p.body, 'raw', [0.15, 0.36, 0.05], WHITE, [0, 0.56, 0.22], { rot: [-0.25, 0, 0] }); for (const s of SIDES) { add(p.body, 'cone', [0.065, 0.13, 4], RED, [s * 0.075, 0.74, 0.22], { rot: [0, 0, s * 1.57] }); add(p.body, 'box', [0.13, 0.13, 0.13, 0.025], s > 0 ? RED : WHITE, [s * 0.2, 0.34, 0.24], { rot: [0.2, s * 0.5, 0.2] }); add(p.body, 'sph', [0.022], s > 0 ? WHITE : BLACK, [s * 0.235, 0.35, 0.305]); } for (let i = 0; i < 2; i++) add(p.body, 'sph', [0.024], BLACK, [0, 0.6 - i * 0.12, 0.26 + i * 0.025]);
  } else if (outfit === 'infinity') {
    const loop = (g, r, w, c, glow) => { for (const s of SIDES) add(g, 'tor', [r, w], c, [s * r * 1.05, 0, 0], { glow }); }; loop(pivot(p.body, 0, 0.55, 0.27), 0.085, 0.028, GOLD, 0.7); loop(pivot(p.body, 0, 0.48, -0.32), 0.12, 0.035, GOLD, 0.7); add(p.body, 'cyl', [0.27, 0.285, 0.06], GOLD, [0, 0.37, 0]); const c = p.star = pivot(p.head, 0, 0.62, -0.06); loop(c, 0.14, 0.045, GOLD, 0.9);
    for (let i = 0; i < 9; i++) star(pivot(p.body, Math.sin(i * 0.7) * 0.29, 0.34 + i % 3 * 0.13, Math.cos(i * 0.7) * 0.29), 0.028, WHITE, 0.9); for (let i = 0; i < 7; i++) star(pivot(p.head, Math.sin(i * 0.9 + 2) * 0.37, 0.16 + i % 3 * 0.08, Math.cos(i * 0.9 + 2) * 0.33 - 0.06), 0.03, GOLD, 0.9);
  } else if (outfit === 'santa') {
    add(p.body, 'cyl', [0.27, 0.285, 0.08], BLACK, [0, 0.46, 0]); add(p.body, 'box', [0.13, 0.12, 0.04], GOLD, [0, 0.46, 0.28]); add(p.body, 'tor', [0.29, 0.06], WHITE, [0, 0.31, 0], { rot: [Math.PI / 2, 0, 0] }); beard(p.head, 0.15, 0.85); moustache(p.head, -0.1, 0.32); santaHat(p, 0.17, 1.3);
  } else if (outfit === 'krampus') {
    for (const s of SIDES) { add(p.head, 'cap', [0.075, 0.2], 0xd8c9a8, [s * 0.25, 0.38, -0.02], { rot: [0, 0, -s * 0.8] }); add(p.head, 'cone', [0.08, 0.34, 8], 0xb8a07a, [s * 0.34, 0.6, -0.02], { rot: [0, 0, s * 0.12] }); add(p.head, 'sph', [0.05, 10], 0xffd23c, [s * 0.12, 0.29, 0.28], { glow: 1.2, scale: [1.3, 0.7, 0.6] }); add(p.head, 'box', [0.14, 0.035, 0.04], BLACK, [s * 0.12, 0.35, 0.27], { rot: [0, 0, s * 0.4] }); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; add(p.body, 'cone', [0.08, 0.18, 5], 0x6b3a45, [Math.sin(a) * 0.24, 0.68, Math.cos(a) * 0.24], { rot: [Math.PI - Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5] }); } add(p.head, 'box', [0.08, 0.2, 0.03], 0xe2273b, [0, 0.12, 0.36], { rot: [-0.1, 0, 0] });
    for (let i = 0; i < 7; i++) add(p.body, 'tor', [0.045, 0.014], 0xc0c8d4, [-0.2 + i * 0.065, 0.62 - i * 0.035, 0.24 + Math.sin(i * 0.5) * 0.04], { rot: [0, i % 2 ? 1.2 : 0.2, 0] }); add(p.body, 'sph', [0.055, 10], GOLD, [0.02, 0.44, 0.3]); add(p.body, 'cyl', [0.27, 0.285, 0.06], BLACK, [0, 0.38, 0]);
  }
  p.sword = pivot(p.armR, -0.02, -0.31, 0); p.sword.add(candyCane(0.74, 0.06)); p.sword.rotation.x = -0.9;
  return sized(m, 1.12);
}
// A chunky five-pointed star.
export function star(g, r, color = GOLD, glow = 0) {
  add(g, 'cyl', [r * 0.52, r * 0.52, r * 0.42, 10], color, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], glow });
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; add(g, 'cone', [r * 0.36, r * 0.75, 4], color, [Math.sin(a) * r * 0.66, Math.cos(a) * r * 0.66, 0], { rot: [0, 0, -a], scale: [1, 1, 0.55], glow }); }
  return g;
}

// ---------------------------------------------------------------- minions ---
function santa(kind) {
  const m = start(), { p } = m, blue = kind === 'split', COAT = blue ? 0x3f8fe0 : RED;
  legs(p, { trouser: COAT, boot: BLACK, gap: 0.15, y: 0.24, big: 1.1 });
  add(p.body, 'sph', [0.37, 20], COAT, [0, 0.52, 0], { scale: [1, 0.95, 0.92] }); add(p.body, 'cyl', [0.375, 0.375, 0.09, 20], BLACK, [0, 0.46, 0], { scale: [1, 1, 0.93] }); add(p.body, 'box', [0.15, 0.13, 0.05], GOLD, [0, 0.46, 0.345]); add(p.body, 'box', [0.1, 0.3, 0.05], WHITE, [0, 0.66, 0.29], { rot: [-0.5, 0, 0] });
  arms(p, { x: 0.33, y: 0.7, sleeve: COAT, hand: 0x3a5a3a, big: 1.05 });
  p.head = pivot(p.body, 0, 0.98, 0.02); add(p.head, 'sph', [0.27, 20], SKIN); face(p.head, 0.235, { y: 0.05, gap: 0.1, r: 0.055, cross: -0.45, brow: WHITE, mouth: '' }); add(p.head, 'sph', [0.06, 10], 0xff7a6a, [0, -0.02, 0.28]); beard(p.head, 0.15, 0.95); moustache(p.head, -0.08, 0.27);
  santaHat(p, 0.14, 1, COAT);
  const h = hold(p, -0.33);
  if (kind === 'throw') { p.sack = pivot(p.body, 0, 0.62, -0.4); add(p.sack, 'sph', [0.3, 14], 0xa8743a, [0, 0, 0], { scale: [1, 1.1, 0.8] }); const g = gift(GREEN, GOLD, 0.26); g.position.set(0.05, 0.22, 0); p.sack.add(g); }
  else if (blue) { const g = star(new T.Group(), 0.17, 0xd8f5ff); g.position.set(0, 0, 0.5); h.add(g); add(h, 'cap', [0.035, 0.4], 0xbfe4ff, [0, 0, 0.22], { rot: [Math.PI / 2, 0, 0] }); }
  else h.add(candyCane(0.55, 0.055, GREEN, WHITE));
  return m;
}
function toyElf(kind, big = false) {
  const m = start(), { p } = m, COAT = { sword: 0x8a4fd1, bow: 0x2aa39a, bauble: 0xd8478f, mega: 0x2fae55 }[kind], HAT = { sword: 0x5f2fa3, bow: 0x1a7a74, bauble: 0xa82c69, mega: RED }[kind];
  legs(p, { trouser: 0xfff1c4, boot: big ? 0x8a3a1e : HAT, curl: 1, big: big ? 1.9 : 1, gap: big ? 0.2 : 0.12, y: big ? 0.36 : 0.3 });
  add(p.body, 'cyl', [0.17, big ? 0.36 : 0.28, 0.4, 18], COAT, [0, 0.48, 0]); add(p.body, 'cyl', [big ? 0.32 : 0.25, big ? 0.33 : 0.265, 0.07], INK, [0, 0.43, 0]); add(p.body, 'box', [0.11, 0.1, 0.04], GOLD, [0, 0.43, big ? 0.32 : 0.255]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; add(p.body, 'cone', [0.1, 0.18, 4], HAT, [Math.sin(a) * 0.19, 0.62, Math.cos(a) * 0.19], { rot: [Math.PI - Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6] }); }
  arms(p, { x: big ? 0.31 : 0.25, y: 0.62, sleeve: COAT, cuff: HAT, big: big ? 1.25 : 0.95, long: big ? 0.22 : 0.18 });
  p.head = pivot(p.body, 0, big ? 0.98 : 0.93, 0.02); add(p.head, 'sph', [0.29, 20], 0xffcaa0, [0, 0, 0], { scale: [1.05, 0.92, 0.95] }); face(p.head, 0.26, { gap: 0.115, r: 0.065, cross: -0.4, mouth: 'smile', brow: 0xb5551e }); add(p.head, 'sph', [big ? 0.085 : 0.05, 10], 0xff9a7a, [0, -0.05, 0.3]);
  for (const s of SIDES) { add(p.head, 'cone', [0.085, 0.34, 10], 0xffcaa0, [s * 0.38, 0.03, 0], { rot: [0, 0, -s * 1.25], scale: [1, 1, 0.5] }); add(p.head, 'sph', [0.1, 10], 0xd9702c, [s * 0.24, 0.13, 0.08]); }
  p.hat = pivot(p.head, 0, 0.16, -0.02); add(p.hat, 'cyl', [0.27, 0.3, 0.1, 18], WHITE); add(p.hat, 'cone', [0.27, 0.5, 18], HAT, [0, 0.28, -0.03], { rot: [-0.15, 0, 0] }); add(p.hat, 'sph', [0.075, 10], GOLD, [0, 0.54, -0.07]);
  const h = hold(p, big ? -0.42 : -0.3, big ? -1.1 : -0.9);
  if (kind === 'sword') { add(h, 'box', [0.09, 0.05, 0.6, 0.02], 0xd9a866, [0, 0, 0.36]); add(h, 'box', [0.26, 0.07, 0.07, 0.02], 0x9a6236, [0, 0, 0.08]); }
  if (kind === 'bow') { add(h, 'tor', [0.3, 0.032, Math.PI], 0x9a6236, [0, 0, 0.04], { rot: [Math.PI / 2, 0, 0] }); add(h, 'box', [0.6, 0.015, 0.015], WHITE, [0, 0, 0.04]); }
  if (kind === 'bauble') { const b = bauble(0.17, 0x3d7be0); b.position.z = 0.12; h.add(b); }
  if (big) { add(h, 'cyl', [0.045, 0.045, 0.95, 10], 0xd9a866, [0, 0, 0.42], { rot: [Math.PI / 2, 0, 0] }); add(h, 'cyl', [0.21, 0.21, 0.5, 20], RED, [0, 0, 0.95], { rot: [0, 0, Math.PI / 2] }); for (const s of SIDES) { add(h, 'cyl', [0.23, 0.23, 0.09, 20], GOLD, [s * 0.24, 0, 0.95], { rot: [0, 0, Math.PI / 2] }); } }
  return m;
}
export function bauble(r = 0.2, color = RED) { const g = new T.Group(); add(g, 'sph', [r, 16], color); add(g, 'tor', [r * 0.98, r * 0.12], GOLD, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }); add(g, 'cyl', [r * 0.25, r * 0.25, r * 0.3, 10], GOLD, [0, r * 1.05, 0]); return g; }

export function snowman(kind, big = false) {
  const m = start(), { p } = m, SCARF = { throw: RED, ice: 0x3d7be0, shield: GREEN, big: RED, pal0: 0xff8a1f, pal1: 0x2f8bff }[kind], nice = kind.startsWith('pal'), blue = kind === 'ice' ? 0xd2ecff : SNOW;
  add(p.body, 'sph', [0.4, 20], blue, [0, 0.34, 0], { scale: [1, 0.88, 1] }); p.chest = pivot(p.body, 0, 0.8, 0); add(p.chest, 'sph', [0.29, 18], blue); for (const y of [-0.08, 0.05]) add(p.chest, 'sph', [0.04, 8], BLACK, [0, y, 0.28]);
  p.head = pivot(p.body, 0, 1.2, 0); add(p.head, 'sph', [0.27, 20], blue); add(p.head, 'tor', [0.2, 0.07], SCARF, [0, -0.2, 0], { rot: [Math.PI / 2, 0, 0] }); add(p.head, 'box', [0.12, 0.28, 0.06, 0.02], SCARF, [0.14, -0.34, 0.2], { rot: [-0.2, 0, 0.2] });
  face(p.head, 0.235, { y: 0.06, gap: 0.1, r: 0.055, cross: nice ? 0 : -0.4, brow: BLACK, mouth: '' }); for (let i = -2; i <= 2; i++) add(p.head, 'sph', [0.02, 6], BLACK, [i * 0.045, -0.11 + Math.abs(i) * 0.016 * (nice ? 1.6 : 1), 0.245]);
  p.nose = pivot(p.head, 0, -0.01, 0.25); add(p.nose, 'cone', [0.05, 0.3, 10], 0xff8a1f, [0, 0, 0.12], { rot: [Math.PI / 2, 0, 0] });
  p.hat = pivot(p.head, 0, 0.2, -0.03);
  if (kind === 'ice') for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(p.hat, 'cone', [0.055, 0.26, 5], 0x8fdcff, [Math.sin(a) * 0.17, 0.08, Math.cos(a) * 0.17]); }
  else { const c = kind === 'shield' ? 0x9aa3b2 : BLACK; add(p.hat, 'cyl', [0.29, 0.29, 0.04, 18], c); add(p.hat, 'cyl', [0.18, 0.19, 0.26, 18], c, [0, 0.14, 0]); add(p.hat, 'cyl', [0.195, 0.195, 0.07, 18], SCARF, [0, 0.05, 0]); }
  for (const s of SIDES) { const arm = pivot(p.body, s * 0.27, 0.88, 0); p[s < 0 ? 'armR' : 'armL'] = arm; add(arm, 'cap', [0.035, 0.34], BROWN, [s * 0.05, -0.16, 0], { rot: [0, 0, s * 0.25] }); add(arm, 'sph', [0.095, 10], big ? GREEN : SCARF, [s * 0.1, -0.36, 0]); }
  if (kind === 'shield') { p.shield = pivot(p.armL, 0.1, -0.3, 0.14); add(p.shield, 'cyl', [0.27, 0.27, 0.06, 6], 0x8fdcff, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }); star(p.shield, 0.13, WHITE); }
  return m;
}
function tree(kind) {
  const m = start(), { p } = m, LEAF = { bauble: 0x1f9a4c, star: 0x157a5a, spin: 0x5fae35 }[kind];
  legs(p, { trouser: BROWN, boot: 0x5a3a20, gap: 0.14, y: 0.26 });
  p.head = pivot(p.body, 0, 0.3, 0);
  for (let i = 0; i < 3; i++) { add(p.head, 'cone', [0.55 - i * 0.13, 0.62, 16], LEAF, [0, 0.28 + i * 0.36, 0]); add(p.head, 'tor', [0.4 - i * 0.12, 0.035], kind === 'star' ? GOLD : WHITE, [0, 0.18 + i * 0.36, 0], { rot: [Math.PI / 2, 0, 0] }); }
  const colors = [RED, GOLD, 0x3d7be0, 0xd8478f]; for (let i = 0; i < 9; i++) { const a = i * 2.4 + 1.2, y = 0.12 + (i % 3) * 0.34, r = 0.5 - (i % 3) * 0.13; if (Math.cos(a) > 0.75 && i % 3 === 1) continue; add(p.head, 'sph', [0.065, 10], colors[i % 4], [Math.sin(a) * r, y, Math.cos(a) * r]); }
  face(p.head, 0.4, { y: 0.44, gap: 0.12, r: 0.075, cross: -0.4, brow: 0x0d5a2c, mouth: 'o' });
  p.star = pivot(p.head, 0, 1.4, 0); star(p.star, kind === 'star' ? 0.27 : 0.17, GOLD, 1);
  for (const s of SIDES) { const arm = pivot(p.body, s * 0.4, 0.78, 0); p[s < 0 ? 'armR' : 'armL'] = arm; add(arm, 'cap', [0.045, 0.24], BROWN, [s * 0.06, -0.12, 0], { rot: [0, 0, s * 0.4] }); add(arm, 'sph', [0.12, 10], LEAF, [s * 0.13, -0.27, 0]); }
  return m;
}

// ----------------------------------------------------------------- bosses ---
function smallSanta() {
  const m = santa('swing'), { p } = m;                    // tiny, but with a very big hat and a very big moustache
  add(p.hat, 'tor', [0.32, 0.1], WHITE, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }); add(p.hat, 'cone', [0.33, 0.62, 18], RED, [0, 0.32, 0]); add(p.hat, 'sph', [0.13, 12], WHITE, [0, 0.68, 0]); moustache(p.head, -0.07, 0.3, 1.7);
  p.cape = pivot(p.body, 0, 0.82, -0.28); add(p.cape, 'box', [0.7, 0.66, 0.06, 0.02], 0x7a1fa2, [0, -0.3, -0.06], { rot: [0.25, 0, 0] });
  return sized(m, 1.3);
}
function reindeer() {
  const m = start(), { p } = m, FUR = 0xa8693a, PALE = 0xe9c9a2, HORN = 0xffdf8a; p.legs = [];
  for (const [x, z] of [[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.34], [0.2, -0.34]]) { const l = pivot(p.body, x, 0.52, z); add(l, 'cyl', [0.08, 0.065, 0.46, 10], FUR, [0, -0.22, 0]); add(l, 'cyl', [0.085, 0.095, 0.1, 10], INK, [0, -0.46, 0]); p.legs.push(l); }
  add(p.body, 'sph', [0.38, 20], FUR, [0, 0.72, -0.04], { scale: [0.88, 0.86, 1.4] }); add(p.body, 'sph', [0.12, 10], WHITE, [0, 0.88, -0.56]); add(p.body, 'sph', [0.24, 14], PALE, [0, 0.66, 0.26], { scale: [0.9, 1, 0.9] });
  add(p.body, 'tor', [0.34, 0.05], RED, [0, 0.72, 0.02], { scale: [1, 1, 1] }); for (let i = 0; i < 5; i++) add(p.body, 'sph', [0.05, 10], GOLD, [-0.24 + i * 0.12, 1.02 - Math.abs(i - 2) * 0.05, 0.07]);
  add(p.body, 'cyl', [0.15, 0.2, 0.42], FUR, [0, 1, 0.4], { rot: [0.4, 0, 0] }); add(p.body, 'tor', [0.19, 0.06], RED, [0, 0.96, 0.4], { rot: [1.15, 0, 0] }); p.bell = pivot(p.body, 0, 0.8, 0.6); add(p.bell, 'sph', [0.09, 12], GOLD);
  p.head = pivot(p.body, 0, 1.24, 0.5); add(p.head, 'sph', [0.25, 18], FUR); add(p.head, 'sph', [0.17, 16], PALE, [0, -0.08, 0.2]); add(p.head, 'sph', [0.1, 14], 0xff2b2b, [0, -0.02, 0.36], { glow: 1 }); face(p.head, 0.2, { y: 0.07, gap: 0.115, r: 0.06, cross: -0.4, cheeks: false, mouth: '' });
  p.horns = pivot(p.head, 0, 0.16, -0.05); for (const s of SIDES) { add(p.head, 'cone', [0.08, 0.26, 8], FUR, [s * 0.28, 0.1, -0.03], { rot: [0, 0, -s * 1.2] }); for (const [x, y, r, l] of [[0.24, 0.24, 0.5, 0.42], [0.42, 0.24, 1.2, 0.22], [0.42, 0.5, 0.2, 0.26], [0.27, 0.52, -0.4, 0.22]]) add(p.horns, 'cap', [0.042, l], HORN, [s * x, y, 0], { rot: [0, 0, -s * r], glow: 1 }); }
  return sized(m, 1.75);
}
function masterSanta() {
  const m = start(), { p } = m, COAT = 0xc2142c;
  legs(p, { trouser: COAT, boot: BLACK, gap: 0.2, y: 0.32, big: 1.4 });
  add(p.body, 'sph', [0.48, 22], COAT, [0, 0.7, 0], { scale: [1.05, 1, 0.9] }); add(p.body, 'cyl', [0.5, 0.5, 0.12, 22], BLACK, [0, 0.62, 0], { scale: [1.02, 1, 0.9] }); add(p.body, 'box', [0.24, 0.2, 0.06], GOLD, [0, 0.62, 0.45]); star(pivot(p.body, 0, 0.62, 0.49), 0.09, WHITE);
  for (const s of SIDES) { add(p.body, 'sph', [0.2, 14], WHITE, [s * 0.42, 1.02, 0]); add(p.body, 'cap', [0.045, 0.3], GOLD, [s * 0.14, 0.9, 0.38], { rot: [-0.4, 0, s * 0.2] }); }
  arms(p, { x: 0.46, y: 0.98, sleeve: COAT, hand: 0x2a5a3a, big: 1.6, long: 0.18 });
  p.cape = pivot(p.body, 0, 1.08, -0.3); add(p.cape, 'box', [1.05, 1, 0.07, 0.03], 0x7a0f22, [0, -0.46, -0.1], { rot: [0.2, 0, 0] }); add(p.cape, 'box', [1.1, 0.14, 0.12, 0.05], WHITE, [0, -0.93, -0.2]);
  p.head = pivot(p.body, 0, 1.36, 0.04); add(p.head, 'sph', [0.3, 20], SKIN); face(p.head, 0.26, { y: 0.06, gap: 0.115, r: 0.06, cross: -0.5, brow: WHITE, mouth: '' }); add(p.head, 'sph', [0.07, 10], 0xff7a6a, [0, -0.02, 0.32]); beard(p.head, 0.17, 1.35); moustache(p.head, -0.09, 0.31, 1.4); santaHat(p, 0.15, 1.15, COAT);
  p.crown = pivot(p.head, 0, 0.2, 0); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(p.crown, 'cone', [0.055, 0.2, 5], GOLD, [Math.sin(a) * 0.31, 0.12, Math.cos(a) * 0.31]); }
  const h = hold(p, -0.5, -0.8); add(h, 'cap', [0.05, 1.1], GOLD, [0, 0, 0.35], { rot: [Math.PI / 2, 0, 0] }); const s = star(new T.Group(), 0.26, GOLD, 1); s.position.z = 1.05; h.add(s);
  return sized(m, 1.75);
}
// The real one: kind eyes, no crown, no cape.
function realSanta() {
  const m = start(), { p } = m; legs(p, { trouser: RED, boot: BLACK, gap: 0.2, y: 0.32, big: 1.4 }); add(p.body, 'sph', [0.5, 22], RED, [0, 0.7, 0], { scale: [1.05, 1, 0.95] }); add(p.body, 'cyl', [0.52, 0.52, 0.12, 22], BLACK, [0, 0.62, 0], { scale: [1.02, 1, 0.94] }); add(p.body, 'box', [0.22, 0.18, 0.06], GOLD, [0, 0.62, 0.49]); add(p.body, 'box', [0.12, 0.4, 0.06], WHITE, [0, 0.9, 0.42], { rot: [-0.45, 0, 0] }); add(p.body, 'tor', [0.46, 0.08], WHITE, [0, 0.36, 0], { rot: [Math.PI / 2, 0, 0] });
  arms(p, { x: 0.46, y: 0.98, sleeve: RED, cuff: WHITE, hand: 0x2a5a3a, big: 1.6, long: 0.18 }); p.head = pivot(p.body, 0, 1.36, 0.04); add(p.head, 'sph', [0.3, 20], SKIN); face(p.head, 0.26, { y: 0.06, gap: 0.115, r: 0.06, brow: WHITE, mouth: '' }); add(p.head, 'sph', [0.07, 10], 0xff7a6a, [0, -0.02, 0.32]); beard(p.head, 0.17, 1.45); moustache(p.head, -0.09, 0.31, 1.3); santaHat(p, 0.15, 1.15); return sized(m, 1.75);
}
// Krampus's mask: a wooden face with horns. On its own it floats, with two gloves.
function maskFace(g) {
  const W = 0xb98a52; add(g, 'sph', [0.42, 20], W, [0, 0, -0.06], { scale: [0.92, 1.1, 0.42] }); add(g, 'raw', [0.04, 0.3, 0.03], 0x6b4526, [0.17, 0.3, 0.1], { rot: [0, 0, 0.5] }); add(g, 'raw', [0.04, 0.18, 0.03], 0x6b4526, [0.1, 0.17, 0.12], { rot: [0, 0, -0.5] });
  for (const s of SIDES) { add(g, 'sph', [0.1, 12], 0x1c0a14, [s * 0.15, 0.08, 0.08], { scale: [1.1, 0.9, 0.6] }); add(g, 'sph', [0.055, 10], 0xff7a2c, [s * 0.15, 0.07, 0.125], { glow: 1.4 }); add(g, 'box', [0.2, 0.06, 0.08, 0.02], 0x6b4526, [s * 0.16, 0.2, 0.12], { rot: [0, 0, s * 0.45] }); add(g, 'cap', [0.07, 0.18], 0x4a3a3a, [s * 0.3, 0.42, -0.06], { rot: [0, 0, -s * 0.8] }); add(g, 'cone', [0.075, 0.36, 8], 0x3a2c2c, [s * 0.4, 0.64, -0.06], { rot: [0, 0, s * 0.12] }); }
  add(g, 'cone', [0.07, 0.2, 8], 0x9a6f3c, [0, -0.04, 0.16], { rot: [1.2, 0, 0] }); add(g, 'box', [0.36, 0.13, 0.06, 0.03], 0x3a0f18, [0, -0.23, 0.08]); for (let i = 0; i < 5; i++) add(g, 'cone', [0.034, 0.09, 4], WHITE, [-0.14 + i * 0.07, -0.2 - (i % 2) * 0.06, 0.12], { rot: [i % 2 ? 0 : Math.PI, 0, 0] }); return g;
}
function maskBoss() { const m = start(), { p } = m; p.head = pivot(p.body, 0, 0.95, 0); maskFace(p.head); for (const s of SIDES) { const a = p[s < 0 ? 'armR' : 'armL'] = pivot(p.body, s * 0.62, 1, 0); add(a, 'sph', [0.15, 14], 0xb3202f, [0, -0.32, 0.05]); add(a, 'cap', [0.05, 0.08], 0xb3202f, [-s * 0.12, -0.27, 0.1]); add(a, 'tor', [0.11, 0.045], WHITE, [0, -0.2, 0.05], { rot: [Math.PI / 2, 0, 0] }); } return sized(m, 2); }
export function sleigh() {
  const g = new T.Group(); add(g, 'box', [1.5, 0.5, 2.3, 0.18], RED, [0, 0.5, 0]); add(g, 'box', [1.55, 0.1, 2.35, 0.04], GOLD, [0, 0.75, 0]); add(g, 'box', [1.4, 0.7, 0.25, 0.1], RED, [0, 0.95, -1]);
  for (const s of SIDES) { add(g, 'box', [0.1, 0.1, 2.9, 0.04], GOLD, [s * 0.6, 0.1, 0.1]); add(g, 'tor', [0.25, 0.05, Math.PI], GOLD, [s * 0.6, 0.35, 1.5], { rot: [0, Math.PI / 2, -1.57] }); } add(g, 'sph', [0.14, 12], WHITE, [0, 0.65, 1.2], { glow: 1 });
  return g;
}

const DRESSED = { elfPip: [0xff8a1f, 'plain'], elfPom: [0x2f8bff, 'plain'], elfGinger: [0xff8a1f, 'ginger'], elfMaster: [0x2f8bff, 'master'], giantPip: [0xff8a1f, 'plain', 2.1], giantPom: [0x2f8bff, 'plain', 2.1] };      // the elves, as baddies: see baddies.js
export const heroModel = (who, color, outfit) => copyOf(`hero${who}${outfit}`, () => hero(color, outfit));
const PEOPLE = {
  santaSwing: () => santa('swing'), santaThrow: () => santa('throw'), splitSanta: () => santa('split'), miniSanta: () => santa('split'),
  elfSword: () => toyElf('sword'), elfBow: () => toyElf('bow'), elfBauble: () => toyElf('bauble'),
  snowThrow: () => snowman('throw'), snowIce: () => snowman('ice'), snowShield: () => snowman('shield'),
  treeBauble: () => tree('bauble'), treeStar: () => tree('star'), treeSpin: () => tree('spin'),
  megaElf: () => sized(toyElf('mega', true), 2.3), smallSanta, snowman: () => sized(snowman('big', true), 2.1), reindeer, masterSanta, realSanta, mask: maskBoss,
  krampus: () => BUILD.krampus(),         // Krampus is borrowed from the other game
};
export const person = type => copyOf(type, detail.k > 1 && detail.men?.[type] ? detail.men[type] : DRESSED[type] ? () => { const [color, outfit, size = 1] = DRESSED[type]; return sized(hero(color, outfit), size); } : PEOPLE[type] || PEOPLE2[type]);

// ----------------------------------------------------------- small things ---
const lying = g => { const o = new T.Group(); g.rotation.x = Math.PI / 2; o.add(g); return o; };
const THINGS = {
  present: () => gift(0x8c4fd1, GOLD, 0.45), giant: () => gift(RED, GOLD, 0.95), pushy: () => { const g = gift(0x8fdcff, WHITE, 0.98); return g; }, box1: () => gift(RED, GOLD, 0.8), box2: () => gift(0x3d7be0, WHITE, 0.8), box3: () => gift(GREEN, RED, 0.8),
  bauble: () => bauble(0.22, RED), snowball: () => { const g = new T.Group(); add(g, 'sph', [0.22, 14], SNOW); return g; }, bigball: () => { const g = new T.Group(); add(g, 'sph', [0.55, 18], SNOW); return g; },
  arrow: () => { const g = new T.Group(); add(g, 'cyl', [0.03, 0.03, 0.6, 8], 0xd9a866, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }); add(g, 'sph', [0.1, 10], RED, [0, 0, 0.32]); for (const s of SIDES) add(g, 'box', [0.16, 0.02, 0.16], 0x2aa39a, [s * 0.05, 0, -0.26], { rot: [0, s * 0.5, 0] }); return g; },
  d20: () => { const g = new T.Group(); add(g, 'gem', [0.3], RED, [0, 0, 0], { glow: 0.2 }); for (const s of SIDES) star(pivot(g, 0, 0, s * 0.25), 0.1, GOLD, 0.6); return g; },
  star: () => star(new T.Group(), 0.26, GOLD, 1), bigstar: () => star(new T.Group(), 0.42, GOLD, 1), dullstar: () => star(new T.Group(), 0.42, 0x8d8aa8), mint: () => lying(peppermint(0.26)), heart: () => heartShape(0xff4460, 0.36), key: () => goldKey(),
  bell: () => { const g = new T.Group(); add(g, 'dome', [0.26], GOLD); add(g, 'cyl', [0.26, 0.32, 0.16, 18], GOLD, [0, -0.08, 0]); add(g, 'sph', [0.08, 10], 0xb07a1c, [0, -0.2, 0]); add(g, 'tor', [0.07, 0.025], RED, [0, 0.3, 0]); return g; },
  flame: () => { const g = new T.Group(); add(g, 'cone', [0.13, 0.38, 10], 0xffa02c, [0, 0.16, 0], { glow: 1 }); add(g, 'cone', [0.07, 0.24, 8], 0xfff1a8, [0, 0.12, 0.05], { glow: 1 }); return g; },
  hat: () => { const g = new T.Group(); add(g, 'cone', [0.4, 0.6, 16], RED, [0, 0.3, 0]); add(g, 'tor', [0.4, 0.11], WHITE, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] }); add(g, 'sph', [0.14, 12], WHITE, [0, 0.62, 0]); return g; },
  computer: () => { const g = new T.Group(), D = 0x3a4a5c; add(g, 'box', [1.3, 0.5, 0.7, 0.08], 0x55657a, [0, 0.25, 0]); add(g, 'box', [1.2, 0.95, 0.5, 0.1], D, [0, 1, -0.05]); add(g, 'box', [1, 0.72, 0.06, 0.04], 0x0c2a26, [0, 1.02, 0.2]); for (let i = 0; i < 4; i++) add(g, 'raw', [0.25 + i * 37 % 5 * 0.12, 0.06, 0.02], 0x4dffb0, [-0.38 + (0.25 + i * 37 % 5 * 0.12) / 2, 1.24 - i * 0.14, 0.24], { glow: 1 }); for (let i = 0; i < 10; i++) add(g, 'raw', [0.13, 0.04, 0.1], i === 3 ? RED : WHITE, [-0.36 + i % 5 * 0.18, 0.52, 0.12 + Math.floor(i / 5) * 0.14]); add(g, 'cap', [0.025, 0.4], D, [0.35, 1.65, -0.05], { rot: [0, 0, -0.3] }); add(g, 'sph', [0.07, 10], RED, [0.42, 1.88, -0.05], { glow: 1 }); return g; },
  mask: () => maskFace(new T.Group()), sleigh, arch: () => { const g = new T.Group(); for (const s of SIDES) { const c = candyCane(1.5, 0.13); c.rotation.x = -Math.PI / 2; c.rotation.z = -s * Math.PI / 2; c.position.set(s * 1.1, 0, 0); g.add(c); } const st = star(new T.Group(), 0.4, GOLD, 1); st.position.y = 2.1; g.add(st); return g; },
};
export const thing = name => copyOf('thing-' + name, () => ({ root: (THINGS[name] || SMALL[name])(), p: {} })).root;

// A treasure chest: five planks make a hollow box, and the lid is a thin curved shell, hollow too.
// "full" heaps it up with treats, for the film at the end.
function buildChest(gold, full) {
  const root = new T.Group(), p = {}, WOOD = gold ? 0xb3202f : 0xa8652f, DARK = gold ? 0x6e1020 : 0x633717, LINE = gold ? 0x8d1626 : 0x82491f, R = 0.3;
  add(root, 'raw', [0.92, 0.05, 0.62], DARK, [0, 0.025, 0]);
  for (const s of SIDES) for (let i = 0; i < 3; i++) { const y = 0.1 + i * 0.14, c = i % 2 ? LINE : WOOD; add(root, 'raw', [0.92, 0.135, 0.05], c, [0, y, s * 0.285]); add(root, 'raw', [0.82, 0.135, 0.02], DARK, [0, y, s * 0.252]); add(root, 'raw', [0.05, 0.135, 0.54], c, [s * 0.435, y, 0]); add(root, 'raw', [0.02, 0.135, 0.5], DARK, [s * 0.402, y, 0]); }
  p.lid = pivot(root, 0, 0.45, -0.3);
  const arch = (r, x, wide, thick, color, n = 8) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI; add(p.lid, 'raw', [wide, thick, r * Math.PI / n * 1.06], Array.isArray(color) ? color[i % 2] : color, [x, Math.sin(a) * r * 0.9, 0.3 + Math.cos(a) * r], { rot: [Math.PI / 2 - a, 0, 0] }); } };
  arch(R, 0, 0.92, 0.035, [WOOD, LINE]); arch(R - 0.025, 0, 0.86, 0.015, DARK);
  for (const s of SIDES) {
    const end = new T.Mesh(new T.CylinderGeometry(R, R, 0.045, 14, 1, false, 0, Math.PI), new T.MeshStandardMaterial({ color: WOOD })); end.rotation.set(0, 0, Math.PI / 2); end.scale.x = 0.9; end.position.set(s * 0.437, 0, 0.3); p.lid.add(end);      // half a disc closes each end
    arch(R + 0.022, s * 0.29, 0.1, 0.03, GOLD); arch(R + 0.022, s * 0.45, 0.05, 0.03, GOLD);
    for (const z of SIDES) { add(root, 'raw', [0.1, 0.44, 0.025], GOLD, [s * 0.29, 0.235, z * 0.32]); add(root, 'raw', [0.07, 0.46, 0.07], GOLD, [s * 0.445, 0.235, z * 0.295]); for (const y of [0.1, 0.36]) add(root, 'sph', [0.022, 6], 0xfff0b8, [s * 0.29, y, z * 0.335]); }
    add(root, 'tor', [0.075, 0.02], GOLD, [s * 0.49, 0.26, 0], { rot: [0, Math.PI / 2, 0] });
  }
  add(p.lid, 'raw', [0.15, 0.13, 0.04], GOLD, [0, -0.02, 0.635]); add(root, 'raw', [0.18, 0.16, 0.04], GOLD, [0, 0.33, 0.325]); add(root, 'sph', [0.028, 8], INK, [0, 0.35, 0.345]); add(root, 'raw', [0.025, 0.07, 0.02], INK, [0, 0.31, 0.342]);
  // the treasure: chocolate coins and sweets
  const top = full ? 0.4 : 0.26, coin = (x, y, z, i) => add(root, 'cyl', [0.065, 0.065, 0.02, 9], i % 3 ? GOLD : 0xffe07a, [x, y, z], { rot: [Math.sin(i * 5) * 0.7, 0, Math.cos(i * 3) * 0.7] });
  add(root, 'sph', [0.3, 12], 0xe0a020, [0, top - 0.16, 0], { scale: [1.25, 0.55, 0.78] }); for (let i = 0; i < 34; i++) { const a = i * 2.4, d = Math.sqrt(i / 34); coin(Math.sin(a) * d * 0.36, top + 0.03 - d * d * 0.1, Math.cos(a) * d * 0.21, i); }
  for (const [x, z, c] of [[-0.24, 0.1, RED], [0.2, 0.13, 0x4da6ff], [0.05, 0.17, GREEN]]) add(root, 'gem', [0.06], c, [x, top + 0.02, z], { glow: 0.4 });
  if (full) {
    p.treats = pivot(root);                       // these rise up when the lid opens
    const put = (o, x, y, z, rx, ry, rz, k = 1) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(k); p.treats.add(o); };
    put(candyCane(0.34, 0.032), -0.3, 0.32, -0.08, -1.25, 0, 0.35); put(candyCane(0.3, 0.032), 0.32, 0.34, -0.12, -1.3, 0, -0.5); put(bauble(0.09, 0x4da6ff), -0.12, 0.47, -0.04, 0.2, 0, 0.3); put(gift(GREEN, RED, 0.17), 0.12, 0.42, -0.05, 0.15, 0.5, -0.1); put(star(new T.Group(), 0.1, GOLD, 1), 0.01, 0.52, 0.08, -0.3, 0, 0.2); put(bauble(0.07, RED), 0.27, 0.45, 0.06, 0.4, 0, -0.4); put(peppermint(0.08), -0.24, 0.46, 0.09, 0.9, 0.3, 0);
  }
  return { root, p };
}
export const chest = (gold, full = false) => copyOf(`chest${gold}${full}`, () => buildChest(gold, full));
