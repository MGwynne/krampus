// ---------------------------------------------------------------------------
// vr.js: Krampus in a VR headset, standing in the elf's shoes. The platform, the hands and the boards are in headset.js.
// The rules do not change: your head and the two controllers become the same actions as the keyboard.
// Left stick: walk. Right stick: turn. Right trigger, or a real swing of your arm: sword.
// A or a squeeze: open / use. B or left trigger: item. X: Jingle Boom. Y: pause. Press the right stick in: fit the height again.
// ---------------------------------------------------------------------------
import { ITEMS } from './config.js';
import { ICONS } from './hud.js';
import { ink } from './models.js';
import { Headset, bar, box, picture, slot, write, DIM, GOLD, INK } from './headset.js';

const $ = id => document.getElementById(id);
const HELP = ['Left stick: walk   ·   Right stick: turn', 'Right trigger, or swing your arm: sword', 'A or squeeze: open, use   ·   B: item', 'X: Jingle Boom   ·   Y: pause'];
const say = s => s.replace(/Press E\b/, 'Press B').replace(/Press F\b/, 'Press A').replace(/Press Q( \(or tap 🔔\))?/, 'Press X');      // the messages talk about keys
const shown = e => !e.closest('[hidden]') && !!e.textContent.trim();

export class VR extends Headset {
  constructor(game) { super(game, [$('btn-vr'), $('btn-vr-go'), $('btn-vr-back')]); }
  get player() { return this.game.player; }
  get free() { const { game } = this, p = game.player; return game.state === 'playing' && !p.fallen && !(p.rising > 0); }
  get moving() { return this.game.state === 'moving'; }
  get menuOpen() { return !!this.game.hud.menu; }
  get pressFrom() { return this.game.hud.menuAt + 400; }
  get canSwing() { return this.game.state === 'playing' && this.game.player.swingWait <= 0; }
  swing() { const { input } = this.game; input.press('attack'); input.release('attack'); }
  move(p, x, z) { this.game.room.move(p, x, z); }
  step(dt) { this.game.step(dt); }
  away() { this.game.pause(true); }
  less(level) { ink().visible = level < 1; this.sun.castShadow = level < 2; }      // first no black lines round things, and then no shadows
  build() { super.build($('map')); }
  enter() { const { input } = this.game; input.releaseAll(); input.go = () => this.walk; }
  exit() { const { game } = this, { input, eyes } = game; input.go = null; input.releaseAll(); game.scene.add(eyes.hand); eyes.hand.visible = false; if (!game.player && game.cast) game.cast[1].root.visible = true; }
  act({ menu, edge, press, L, R }) {
    const { input } = this.game, to = (k, v, a) => { const d = press(k, v); if (d > 0 && !menu) input.press(a); if (d < 0) input.release(a); };
    to('attack', R(0), 'attack'); to('item2', L(0), 'item'); to('use', R(4), 'use'); to('item', R(5), 'item'); to('grab', R(1) || L(1), 'use'); to('jingle', L(4), 'jingle'); if (edge('pause', L(5))) this.game.pause();
  }

  // ------------------------------------------------------------- drawing ---
  paint(dt) {
    const { game } = this, p = game.player; game.applyView(); game.tickWords(dt); if (p) game.holdSword(); else game.cast[1].root.visible = false; this.grip(game.eyes, !!p);      // on the title screen the elf is you
    this.chart.mesh.visible = !!p && !game.hud.menu; if (p && this.n++ % 3 === 0) { game.drawChart(); this.chart.map.needsUpdate = true; }
    this.drawStats(p); this.news1(p); this.drawMenu(this.menuNow()); this.drawHint(game.state === 'playing' && game.near); this.drawTexts(game.fx.texts, p);
    this.ouch(p ? game.stats.health : null, p === this.who, dt); const black = game.state === 'moving' ? Math.max(0, 1 - Math.abs(1 - game.fade)) : 0, fell = game.state === 'falling' ? 0.45 : 0; this.tint(black ? 0x0d0718 : 0xb00018, black || Math.max(fell, this.hurt * 0.45));
    const root = p?.root, seen = root?.visible; if (root) root.visible = false; game.camera = this.camera; this.render(game.scene); if (root) root.visible = seen;
  }
  drawStats(p) {
    this.stats.mesh.visible = !!p && !this.game.hud.menu; if (!this.stats.mesh.visible) return; const { game } = this, s = p.s, ready = p.itemWait <= 0, bell = Math.ceil(p.jingleWait), xp = (s.xp - p.lastLevelXp) / (p.nextLevelXp - p.lastLevelXp), cool = s.item ? p.itemWait / (ITEMS[s.item].cooldown * s.itemSpeed) : 0, place = `${$('floor-name').textContent}  ·  ${$('goal').textContent}`;
    this.stats.draw([s.health, s.maxHealth, s.level, s.xp, s.item, Math.round(cool * 24), s.jingle, bell, place].join('|'), (x, w, h) => {
      box(x, 6, 6, w - 12, h - 12, 40, 'rgba(27,18,48,.82)', 'rgba(255,255,255,.35)'); x.beginPath(); x.arc(92, 96, 60, 0, 7); x.fillStyle = '#d8283f'; x.fill(); x.lineWidth = 7; x.strokeStyle = GOLD; x.stroke(); write(x, 'LEVEL', 92, 66, 20); write(x, String(s.level), 92, 106, 58);
      bar(x, 172, 36, 500, 66, s.health / s.maxHealth, s.health / s.maxHealth < 0.3 ? '#ff3048' : '#e0405a', `❤ ${s.health} / ${s.maxHealth}`, 40); bar(x, 172, 114, 500, 42, xp, '#3d7be0', `${s.xp} / ${p.nextLevelXp} XP`, 27);
      slot(x, 706, 32, 128, { ok: !!s.item && ready, k: cool, secs: Math.ceil(p.itemWait), key: 'B' }, (a, b) => { const i = s.item && picture(ICONS[s.item]); if (i) x.drawImage(i, a - 50, b - 50, 100, 100); else if (!s.item) write(x, 'no item', a, b, 24, DIM); });
      if (s.jingle) slot(x, 862, 32, 128, { ok: !bell, k: bell ? p.jingleWait / p.jingleTotal : 0, secs: bell, key: 'X' }, (a, b) => write(x, '🔔', a, b + 4, 70)); write(x, place, w / 2, 210, 30, DIM, { max: w - 70 });
    });
  }
  news1(p) {
    const b = this.game.boss, on = id => p && $(id).classList.contains('on');
    this.drawNews({ boss: p && b && !['hidden', 'defeated'].includes(b.state) ? { name: `${$('boss-name').textContent}  ${$('boss-title').textContent}`, hp: Math.max(0, b.hp / b.maxHp), parts: b.forms } : null, toast: on('toast') ? say($('toast').textContent) : '', big: on('banner') ? [...$('banner').children].map(e => e.textContent) : null });
  }
  // Any menu the page shows, copied: its titles, its words and its buttons.
  menuNow() {
    const { hud } = this.game, m = hud.menu; if (!m) return null; const cards = m.id === 'cards', own = new Set(this.buttons), all = [...m.querySelectorAll('h1,h2,p:not(.tip),button')].filter(e => shown(e) && !own.has(e));
    const list = all.filter(e => e.tagName === 'BUTTON').map(e => { const part = q => e.querySelector(q)?.textContent.trim() || '', art = cards && e.querySelector('.pic'); return { e, off: e.disabled, go: () => { if (!e.disabled) e.click(); }, main: e.classList.contains('go'), small: say(part('small')), name: cards ? part('b') : [...e.childNodes].filter(n => n.nodeName !== 'SMALL').map(n => n.textContent).join('').trim(), pic: art && ((x, l, t, size) => { const svg = art.querySelector('svg'), i = svg && picture(svg.outerHTML.replace(/ xmlns="[^"]*"/, '')); if (i) x.drawImage(i, l, t, size, size); else if (!svg) write(x, art.textContent, l + size / 2, t + size * 0.54, size * 0.8, INK); }) }; });
    const help = ['title', 'pause'].includes(m.id) ? HELP : []; if (help.length || m.id === 'gameover' || m.id === 'victory') list.push({ leave: true, go: () => this.leave(), name: '🥽 Leave VR', small: '' });
    return { id: m.id, at: hud.menuAt, cards, help, list, heads: all.filter(e => /^H/.test(e.tagName)).map(e => e.textContent.trim()), texts: all.filter(e => e.tagName === 'P').map(e => say(e.textContent.trim())) };
  }
}
