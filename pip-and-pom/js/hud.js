// ---------------------------------------------------------------------------
// hud.js: everything written on top of the picture. Each player has a whole set of their own.
// ---------------------------------------------------------------------------
import { HEROES, ITEMS, OUTFITS, SPELLS, UPGRADES, xpFor } from './config.js';
import { WEAPONS } from './parts.js';
import { part } from './later.js';
import { sfx } from './audio.js';

const el = (cls, html = '', parent) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; parent?.appendChild(d); return d; };
const touching = () => document.body.classList.contains('touch');
export class HUD {
  constructor(game) {
    this.game = game; this.halves = HEROES.map((h, i) => {
      const root = document.getElementById('half' + i); root.style.setProperty('--me', h.css);
      const $ = (cls, html) => el(cls, html, root), q = { root, floats: $('floats'), flash: $('flash') };
      const bar = $('stats', `<div class="badge"><small>${h.name}</small><b></b></div><div class="bars"><div class="bar hp"><i></i><span></span></div><div class="bar xp"><i></i><span></span></div><div class="bar mp"><i></i><span></span></div></div><div class="slot item"><em></em><u></u></div><div class="slot outfit"><em></em><u></u></div><div class="slot friend"><em>⛄</em><u></u></div><div class="slot jingle"><em>🔔</em><u></u></div>`), f = s => bar.querySelector(s);
      Object.assign(q, { level: f('.badge b'), hp: f('.hp i'), hpText: f('.hp span'), xp: f('.xp i'), xpText: f('.xp span'), mp: f('.mp i'), mpText: f('.mp span'), item: f('.item'), outfit: f('.outfit'), friend: f('.friend'), jingle: f('.jingle'), goal: $('goal'), boss: $('boss', '<b></b><div class="bar"><i></i><s></s></div>'), mate: $('chip mate', `<span>➤</span><em>${HEROES[1 - i].name}</em>`), way: $('chip way', '<span>➤</span>'), prompt: $('prompt', '<kbd></kbd><em></em>'), help: $('help', '<em></em><div class="bar"><i></i></div>'), toast: $('toast'), bot: $('bot-pill'), map: root.appendChild(Object.assign(document.createElement('canvas'), { className: 'map', width: 200, height: 200 })), touch: $('touch', '<div class="pad"><b></b></div><button class="round view" data-action="view">👁</button><button class="round wardrobe" data-action="wardrobe">👕</button><button class="round use" data-action="use">✋</button><button class="round item" data-action="item">✨</button><button class="round friend" data-action="friend">⛄</button><button class="round jingle" data-action="jingle">🔔</button><button class="round spell" data-action="spell">🔮</button><button class="round swap" data-action="swap">🔁</button><button class="round photo" data-action="photo">📷</button><button class="round attack" data-action="attack">🍭</button>'), panel: $('chooser hidden') });
      game.input.bindTouch(i, q.touch.querySelector('.pad'), q.touch.querySelectorAll('button')); q.toastTime = 0; return q;
    });
    this.bannerBox = document.getElementById('banner'); this.bannerTime = 0; this.menus = [null, null];
  }
  // In a level from the Workshop, the elves have their own names and weapons.
  names() { const L = this.game.players; this.halves.forEach((q, i) => { const p = L[i]; if (!p) return; q.root.querySelector('.badge small').textContent = p.name.slice(0, 7); q.root.classList.toggle('robot', !!p.brain); q.bot.textContent = `🤖 ${p.name} runs on code`; q.mate.lastChild.textContent = (p.mate?.name || '').slice(0, 6); q.touch.querySelector('.attack').textContent = WEAPONS[p.arms?.weapon]?.icon || '🍭'; }); }
  // Pressing keys does nothing for an elf on code, so point at the reason.
  botPressed(i) { const b = this.halves[i].bot; b.classList.remove('look'); void b.offsetWidth; b.classList.add('look'); }
  // In the Spanish world everything is in Spanish: 'español|English'. The English is small, and only there the first few times.
  tell(box, text) { const [es, en] = this.game.words(text); box.textContent = es; if (en) box.append(el('en', en)); }
  toast(i, text, time = 3.2) { const q = this.halves[i]; this.tell(q.toast, text); q.last = { text, at: performance.now() }; q.toastTime = time; q.toast.classList.add('on'); }
  toastAll(text, time) { this.toast(0, text, time); this.toast(1, text, time); }
  banner(title, text = '', time = 3) { this.bannerBox.innerHTML = '<h2></h2><p></p>'; this.tell(this.bannerBox.firstChild, title); this.tell(this.bannerBox.lastChild, text); this.bannerBox.classList.add('on'); this.bannerTime = time; }
  flash(i) { const f = this.halves[i].flash; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  clear() { this.halves.forEach(q => { q.toastTime = 0; q.toast.classList.remove('on'); }); this.bannerTime = 0; this.bannerBox.classList.remove('on'); }

  // -------------------------------------------------------- picking a card ---
  // Each player picks in their own half, with their own keys (or by tapping).
  choose(i, { title, sub = '', cards, at = 0, onPick, onClose, slow, onMark, talk = slow }) {      // slow: the first tap only chooses (and says the word), the second one takes it
    const q = this.halves[i], m = this.menus[i] = { cards, at, onPick, onClose, onMark, slow, ready: performance.now() + (this.game.manual ? 0 : onClose ? 150 : 650) };
    q.panel.innerHTML = `<h2></h2><p></p><div class="cards ${cards.length > 3 ? 'many' : ''}"></div><p class="how"></p>`; const W = t => this.game.words(t)[0]; q.panel.classList.toggle('talk', !!talk); q.panel.classList.toggle('long', !!talk && (W(title).length > 14 || title.includes('___')));
    // What was just said (why an answer was wrong, say) moves into the question, where you can read it.
    if (talk && q.last && performance.now() - q.last.at < 60) { const n = el('why'); this.tell(n, q.last.text); q.panel.querySelector('.cards').before(n); q.toast.classList.remove('on'); q.toastTime = 0; } q.last = null; this.tell(q.panel.querySelector('h2'), title); this.tell(q.panel.querySelector('p'), sub); q.panel.querySelector('.how').innerHTML = touching() ? slow ? 'Toca para oír. Toca otra vez para elegir. <small>(Tap to hear it, tap again to choose it.)</small>' : W('Tap one!') : `<kbd>${this.game.input.name(i, 'left')}</kbd> <kbd>${this.game.input.name(i, 'right')}</kbd> ${W('choose')} &nbsp; <kbd>${this.game.input.name(i, 'attack')}</kbd> ${W('take it')}${onClose ? ` &nbsp; <kbd>${this.game.input.name(i, 'wardrobe')}</kbd> ${W('close')}` : ''}`;
    cards.forEach((c, k) => { const b = document.createElement('button'); b.className = 'card'; b.innerHTML = '<span></span><b></b><small></small>'; b.children[0].textContent = c.icon; b.children[1].textContent = W(c.name); b.children[2].textContent = W(c.text); b.onclick = () => { if (slow && m.at !== k) { m.at = k; this.mark(i); return; } m.at = k; this.pick(i); }; q.panel.querySelector('.cards').append(b); });
    q.panel.classList.remove('hidden'); this.mark(i);
  }
  mark(i) { this.halves[i].panel.querySelectorAll('.card').forEach((c, k) => { c.classList.toggle('on', k === this.menus[i].at); if (k === this.menus[i].at) c.scrollIntoView?.({ block: 'nearest' }); }); const m = this.menus[i]; if (m.onMark && m.cards[m.at] && m.said !== m.at) { m.said = m.at; m.onMark(m.cards[m.at]); } }
  pick(i) { const m = this.menus[i]; if (!m || !m.cards[m.at] || performance.now() < m.ready) return; this.close(i); if (!m.slow) sfx('good'); m.onPick(m.cards[m.at]); }
  close(i) { this.menus[i] = null; this.halves[i].panel.classList.add('hidden'); }
  press(i, a) {                                       // a key was pressed while this player is choosing
    const m = this.menus[i], n = m.cards.length; if (a === 'attack' || (a === 'use' && !m.onClose)) return this.pick(i);
    if (a === 'wardrobe' && m.onClose) { this.close(i); m.onClose(); return; }
    const B = [...this.halves[i].panel.querySelectorAll('.card')], row = n > 3 ? Math.max(1, B.filter(b => b.offsetTop === B[0].offsetTop).length) : 1, d = { left: -1, right: 1, up: -row, down: row }[a]; if (d) { const to = m.at < 0 ? 0 : m.at + d; m.at = Math.abs(d) === 1 ? (to + n) % n : to >= 0 && to < n ? to : m.at; sfx('menu'); this.mark(i); }
  }

  // ---------------------------------------------------------- every frame ---
  update(dt) {
    const { game } = this; document.body.classList.toggle('stopped', game.stopped > 0); if ((this.bannerTime -= dt) <= 0) this.bannerBox.classList.remove('on');
    const boss = game.boss, set = (e, k, v) => { if (e.dataset[k] !== String(v)) { e.dataset[k] = v; return true; } return false; };
    this.halves.forEach((q, i) => {
      const p = game.players[i]; if (!p) return; const s = p.s; if ((q.toastTime -= dt) <= 0) q.toast.classList.remove('on');
      q.level.textContent = s.level; q.hp.style.width = `${100 * s.health / p.maxHealth}%`; q.hpText.textContent = `❤ ${Math.ceil(s.health)} / ${p.maxHealth}`; q.hp.classList.toggle('low', s.health < p.maxHealth * 0.3);
      const from = s.level > 1 ? xpFor(s.level - 1) : 0; q.xp.style.width = `${100 * (s.xp - from) / (xpFor(s.level) - from)}%`; q.xpText.textContent = `⭐ ${s.xp} / ${xpFor(s.level)}`;
      const sp = SPELLS[s.spell]; q.root.classList.toggle('has-magic', !!sp); q.root.classList.toggle('has-spells', s.spells.length > 1); if (sp) { q.mp.style.width = `${100 * p.mana / p.maxMana}%`; q.mpText.textContent = `${sp.icon} ${Math.floor(p.mana)} / ${p.maxMana}`; const b = q.touch.querySelector('.spell'); b.classList.toggle('ready', p.mana >= sp.mana); q.mp.parentNode.classList.toggle('ready', p.mana >= sp.mana); if (set(b, 'id', s.spell)) b.textContent = sp.icon; }
      const it = p.role ? p.role.slot : ITEMS[s.item]; if (set(q.item, 'id', it?.name)) { q.item.firstChild.textContent = it?.icon || '–'; q.item.title = it?.name || ''; } q.item.classList.toggle('ready', !!it && p.itemWait <= 0); q.item.style.setProperty('--wait', p.itemWait > 0 ? p.itemWait / p.itemTotal : 0); q.item.lastChild.textContent = p.itemWait > 0 ? Math.ceil(p.itemWait) : '';
      const o = OUTFITS[s.outfit]; if (set(q.outfit, 'id', s.outfit)) { q.outfit.firstChild.textContent = o.icon; q.outfit.title = `${o.name}: ${o.text}`; }
      const wait = s.outfit === 'guardian' ? (p.guard ? 0 : p.guardWait) : s.outfit === 'reindeer' ? p.dashWait : s.outfit === 'snowman' ? p.snowWait : o.use ? p.skillWait : 0; q.outfit.style.setProperty('--wait', wait > 0 ? wait / o.wait : 0); q.outfit.classList.toggle('ready', !!o.wait && wait <= 0);
      q.root.classList.toggle('has-friend', !!s.friend); q.friend.classList.toggle('ready', p.friendWait <= 0); q.friend.style.setProperty('--wait', p.friendWait > 0 ? p.friendWait / p.friendTotal : 0); q.friend.lastChild.textContent = p.friendWait > 0 ? Math.ceil(p.friendWait) : ''; q.friend.title = UPGRADES.friend.name;
      q.root.classList.toggle('has-jingle', !!s.jingle); q.jingle.classList.toggle('ready', p.jingleWait <= 0); q.jingle.style.setProperty('--wait', p.jingleWait > 0 ? p.jingleWait / p.jingleTotal : 0); q.jingle.lastChild.textContent = p.jingleWait > 0 ? Math.ceil(p.jingleWait) : ''; q.touch.querySelector('.jingle').classList.toggle('ready', p.jingleWait <= 0);
      q.root.classList.toggle('has-camera', game.camera && !p.brain); q.touch.querySelector('.photo').classList.toggle('ready', !!(game.camera && p.first && part('photos')?.shot(game, i)));
      const goal = game.goalText(); if (set(q.goal, 'text', goal)) this.tell(q.goal, goal);
      q.boss.classList.toggle('on', !!boss && boss.state !== 'sleep' && boss.state !== 'dying'); if (boss) { q.boss.firstChild.textContent = boss.name; q.boss.querySelector('i').style.width = `${100 * Math.max(0, boss.hp) / boss.maxHp}%`; q.boss.classList.toggle('two', boss.cfg.phases === 2); } q.item.classList.toggle('going', p.tree > 0);
      const mate = p.mate, show = p.down ? 'down' : p.near ? 'use' : mate?.down && Math.hypot(mate.x - p.x, mate.z - p.z) < 1.8 ? 'help' : p.petNear ? 'pet' : '';
      q.prompt.classList.toggle('on', !!show && show !== 'down'); if (show && show !== 'down') { q.prompt.firstChild.textContent = touching() ? '✋' : game.input.name(i, 'use'); this.tell(q.prompt.lastChild, show === 'use' ? p.near.label(p) : show === 'pet' ? `Stroke ${p.petNear.name}` : `Hold to help ${mate.name}`); }
      q.help.classList.toggle('on', p.down || mate?.revive > 0); if (p.down) { q.help.firstChild.textContent = p.napping ? 'Getting up...' : !mate ? '' : p.revive > 0 ? 'Help is here!' : `${mate.name} can help you up!`; q.help.querySelector('i').style.width = `${100 * p.revive}%`; } else if (mate?.revive > 0) { q.help.firstChild.textContent = `Helping ${mate.name}...`; q.help.querySelector('i').style.width = `${100 * mate.revive}%`; }
      q.touch.querySelector('.use').classList.toggle('ready', show === 'use' || show === 'help');
    });
  }
  // Arrows at the edge of the view: one to the other elf when far away, one to the next thing to do.
  place(i, toScreen, w, h, first) {
    const q = this.halves[i], { game } = this, p = game.players[i], mate = p.mate, me = first ? { x: w / 2, y: h * 0.5 } : toScreen(p.x, 0.8, p.z), top = 120, low = 30;
    q.root.classList.toggle('first', first);
    // Through an elf's eyes the arrows lie round your feet, and up means straight on.
    const round = (chip, x, z, k) => { const a = p.angle - Math.atan2(x - p.x, z - p.z), R = Math.min(w, h) * k; chip.classList.add('on'); chip.style.transform = `translate(${w / 2 + Math.sin(a) * R}px,${h * 0.74 - Math.cos(a) * R * 0.45}px) translate(-50%,-50%)`; chip.firstChild.style.transform = `rotate(${a - Math.PI / 2}rad)`; };
    const edge = (chip, x, z, y, always) => { if (first) { if (always ? Math.hypot(x - p.x, z - p.z) < 1.6 : toScreen(x, y, z).seen && !mate.down) chip.classList.remove('on'); else round(chip, x, z, always ? 0.2 : 0.34); return; } const s = toScreen(x, y, z), seen = s.x > 24 && s.x < w - 24 && s.y > top && s.y < h - low; if (seen && !always) { chip.classList.remove('on'); return; } const a = Math.atan2(s.y - me.y, s.x - me.x), dx = Math.cos(a), dy = Math.sin(a), k = Math.min(dx > 0 ? (w - 44 - me.x) / dx : dx < 0 ? (44 - me.x) / dx : 1e9, dy > 0 ? (h - low - 24 - me.y) / dy : dy < 0 ? (top + 20 - me.y) / dy : 1e9); const r = always ? Math.min(k, Math.min(w, h) * 0.2, Math.hypot(s.x - me.x, s.y - me.y) - 34) : k; if (always && r < 40) { chip.classList.remove('on'); return; } chip.classList.add('on'); chip.style.transform = `translate(${me.x + dx * r}px,${me.y + dy * r}px) translate(-50%,-50%)`; chip.firstChild.style.transform = `rotate(${a}rad)`; };
    if (game.state !== 'playing') { q.mate.classList.remove('on'); q.way.classList.remove('on'); } else {
      if (mate) { edge(q.mate, mate.x, mate.z, 0.8, false); q.mate.classList.toggle('sos', mate.down); } else q.mate.classList.remove('on'); const g = !p.down && game.goalOf[i]; if (g) edge(q.way, g.x, g.z, 0.3, true); else q.way.classList.remove('on');
    }
    const at = first ? { x: w / 2, y: h * 0.6 } : toScreen(p.x, 2.35, p.z); q.prompt.style.transform = `translate(${Math.max(80, Math.min(w - 80, at.x))}px,${Math.max(top, at.y)}px) translate(-50%,-100%)`; q.help.style.transform = `translate(${me.x}px,${me.y + 40}px) translate(-50%,0)`;
  }
  upgradeCards(ids) { return ids.map(id => ({ id, ...UPGRADES[id] })); }
}
