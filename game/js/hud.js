// ---------------------------------------------------------------------------
// hud.js: everything drawn on top of the 3D world: bars, messages, menus.
// ---------------------------------------------------------------------------
import { ITEMS } from './config.js';
const $ = id => document.getElementById(id);

export const ICONS = {
  snowball: '<svg viewBox="0 0 64 64"><circle cx="35" cy="34" r="20" fill="#e9f7ff"/><path d="M18 42a20 20 0 0 0 36-3 24 24 0 0 1-36 3z" fill="#a9d8f2"/><circle cx="29" cy="27" r="5" fill="#fff"/><g stroke="#8fd3ff" stroke-width="4" stroke-linecap="round"><path d="M4 22h9M2 34h8M6 46h9"/></g></svg>',
  heart: '<svg viewBox="0 0 64 64"><path d="M32 56C10 40 5 28 9 18c4-10 17-11 23-1 6-10 19-9 23 1 4 10-1 22-23 38z" fill="#ff4460"/><path d="M15 21c2-6 8-7 11-4" stroke="#ffc2cc" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M9 31c8 5 13-3 23 1s15 3 22-2l-3 8c-7 4-12 2-19 0s-13 3-19 0z" fill="#fff" opacity=".9"/></svg>',
  shield: '<svg viewBox="0 0 64 64"><path d="M32 5l23 8v17c0 14-10 24-23 29C19 54 9 44 9 30V13z" fill="#5cc8ff"/><path d="M32 11l17 6v13c0 11-7 18-17 23z" fill="#a8e6ff"/><g stroke="#fff" stroke-width="3.5" stroke-linecap="round"><path d="M32 18v26M21 24.500l22 13M43 24.500l-22 13"/></g></svg>',
  peppermint: '<svg viewBox="0 0 64 64"><circle cx="32" cy="35" r="20" fill="#fff"/><g fill="#e2273b"><path d="M32 35L32 15a20 20 0 0 1 14 6zM32 35l20 0a20 20 0 0 1-6 14zM32 35l0 20a20 20 0 0 1-14-6zM32 35l-20 0a20 20 0 0 1 6-14z"/></g><path d="M44 17c3-6 6-7 10-8" stroke="#8a5a2c" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M54 2l2 5 6 0-4 4 2 6-6-3-5 3 1-6-4-4 6-1z" fill="#ffc93c"/></svg>',
};

export class HUD {
  constructor(game) { this.game = game; this.toastTime = 0; this.bannerTime = 0; this.menu = null; this.menuAt = 0; this.last = {}; }

  // Only touch the page when a value has changed.
  set(id, key, value, fn) { const k = id + key; if (this.last[k] !== value) { this.last[k] = value; fn($(id), value); } }
  text(id, v) { this.set(id, 't', v, (e, x) => { e.textContent = x; }); }
  width(id, v) { this.set(id, 'w', Math.round(v * 1000) / 10, (e, x) => { e.style.width = `${x}%`; }); }
  show(id, on) { this.set(id, 's', !!on, (e, x) => { e.classList.toggle('hidden', !x); }); }

  update(dt) {
    const { game } = this, p = game.player;
    this.toastTime -= dt; if (this.toastTime <= 0) $('toast').classList.remove('on');
    this.bannerTime -= dt; if (this.bannerTime <= 0) $('banner').classList.remove('on');
    if (!p) return;
    const s = p.s;
    this.text('hp-num', `${s.health} / ${s.maxHealth}`); this.width('hp-fill', s.health / s.maxHealth);
    this.set('hp-fill', 'low', s.health / s.maxHealth < 0.3, (e, x) => e.classList.toggle('low', x));
    this.text('xp-num', `${s.xp} / ${p.nextLevelXp} XP`); this.width('xp-fill', (s.xp - p.lastLevelXp) / (p.nextLevelXp - p.lastLevelXp)); this.text('level', s.level);
    this.set('item-icon', 'i', s.item, (e, x) => { e.innerHTML = x ? ICONS[x] : '<span>no item</span>'; });
    this.text('item-name', s.item ? ITEMS[s.item].name : '');
    const cd = s.item ? p.itemWait / (ITEMS[s.item].cooldown * s.itemSpeed) : 0;
    this.set('item-cool', 'c', Math.round(cd * 100), (e, x) => { e.style.background = x > 0 ? `conic-gradient(rgba(12,8,28,.78) ${x}%, transparent 0)` : 'none'; });
    this.text('item-secs', p.itemWait > 0 ? Math.ceil(p.itemWait) : ''); this.set('item', 'r', !!s.item && p.itemWait <= 0, (e, x) => e.classList.toggle('ready', x));
    this.set('jingle', 'h', !!s.jingle, (e, x) => { document.body.classList.toggle('has-jingle', x); }); const jw = p.jingleWait > 0 ? p.jingleWait / p.jingleTotal : 0; this.set('jingle-cool', 'c', Math.round(jw * 100), (e, x) => { e.style.background = x > 0 ? `conic-gradient(rgba(12,8,28,.78) ${x}%, transparent 0)` : 'none'; }); this.text('jingle-secs', jw ? Math.ceil(p.jingleWait) : ''); this.set('jingle', 'r', !jw, (e, x) => { e.classList.toggle('ready', x); document.querySelector('.round.jingle').classList.toggle('ready', x); });
    const b = game.boss;
    this.show('boss', b && b.state !== 'hidden' && b.state !== 'defeated');
    this.show('place', !b || b.state === 'hidden');
    if (b) { this.width('boss-fill', b.hp / b.maxHp); this.set('boss', 'forms', b.type === 'krampus' ? b.forms : 1, (e, x) => { e.classList.toggle('two', x === 2); e.classList.toggle('three', x === 3); }); }
  }
  bossTitle(t) { $('boss-title').textContent = t; }
  bossStart(cfg) { $('boss-name').textContent = cfg.name; this.bossTitle(cfg.title); this.banner(cfg.name, cfg.title); }
  place(floor, number, room, goal) { this.text('floor-name', `Floor ${number}: ${floor}`); this.text('room-name', room); this.text('goal', goal); }
  toast(msg, time = 3) { $('toast').textContent = msg; $('toast').classList.add('on'); this.toastTime = time; }
  banner(big, small, time = 2.4) { $('banner').innerHTML = ''; for (const [t, v] of [['h2', big], ['p', small]]) { const e = document.createElement(t); e.textContent = v; $('banner').appendChild(e); } $('banner').classList.add('on'); this.bannerTime = time; }
  hurt() { const e = $('vignette'); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); }
  prompt(label, pos) {
    this.show('prompt', !!label);
    if (label) { this.text('prompt-text', label); $('prompt').style.transform = `translate(${pos.x}px,${pos.y}px) translate(-50%,-100%)`; }
  }

  // ----------------------------------------------------------------- menus ---
  // open('pause') shows <section id="pause">. Any button inside can be picked
  // with a tap, or with the arrow keys and Space / Enter.
  open(id) { document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.id !== id)); this.menu = id ? $(id) : null; this.at = 0; this.menuAt = performance.now(); this.mark(false); }
  get buttons() { return this.menu ? [...this.menu.querySelectorAll('button:not([hidden]):not(:disabled):not(.small)')] : []; }
  mark(on = true) { this.buttons.forEach((b, i) => b.classList.toggle('picked', on && i === this.at)); this.marked = on; }
  key(a) {
    const list = this.buttons;
    if (!list.length) return;
    if (['left', 'up', 'right', 'down'].includes(a)) { this.at = this.marked ? (this.at + (a === 'left' || a === 'up' ? -1 : 1) + list.length) % list.length : 0; this.mark(); }
    // Ignore Space for a moment, so mashing "attack" does not choose for you.
    else if (a === 'confirm' || a === 'attack') { if (performance.now() - this.menuAt > 600) { if (this.marked || a === 'confirm') list[this.at].click(); else this.mark(); } }
    else if (a.startsWith('pick') && this.menu.id === 'cards') list[Number(a[4]) - 1]?.click();
  }
  cards(title, sub, cards, choose) {
    $('cards-title').textContent = title; $('cards-sub').textContent = sub;
    const box = $('cards-list'); box.innerHTML = '';
    cards.forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'card ' + (c.kind || '');
      b.innerHTML = `<span class="num">${i + 1}</span><span class="pic">${c.icon}</span><b></b><small></small>`;
      b.querySelector('b').textContent = c.name; b.querySelector('small').textContent = c.text;
      b.onclick = () => { if (performance.now() - this.menuAt > 250) choose(c); };
      box.appendChild(b);
    });
    this.open('cards');
  }
}
