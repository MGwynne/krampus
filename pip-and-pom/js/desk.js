// ---------------------------------------------------------------------------
// desk.js: a page that lies on top of the game while you think: the scales, the catapult, a card table. Nothing moves meanwhile.
//
//   new Desk(game, page, done)      page: { title, look, hints, draw(P, desk), tick(dt) }      done(): called when desk.win() is over
//   desk.button(text, fn, { key, cls, off })    something to press. After it the page is drawn again
//   desk.say(text, good)                        what is under the page, until the next press
//
// It uses the same box as the hacker's screen (hack.js), so it can be seen in the headset as well. For that, only use boxes, words,
// and <svg viewBox="0 0 100 100"> with lines in it (see copyPage in game/js/headset.js).
// ---------------------------------------------------------------------------
import { sfx } from './audio.js';

const box = () => document.getElementById('hack');
export const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
export const put = (P, cls, ...kids) => { const e = el('div', cls); e.append(...kids); P.append(e); return e; };
// A picture made of lines: [['color', width, 'M0 0 L100 100'], ...]
export function lines(L, cls = '') { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('preserveAspectRatio', 'none'); if (cls) s.setAttribute('class', cls); for (const [c, w, d] of L) { const p = document.createElementNS(N, 'path'); p.setAttribute('d', d); p.style.stroke = c; p.style.strokeWidth = w; p.style.fill = 'none'; s.append(p); } return s; }

export class Desk {
  constructor(game, page, done) {
    Object.assign(this, { game, page, done, at: -1, wait: 0, note: null, over: '', hinted: 0 }); game.desk = this; game.state = 'hack'; game.input.letGo(); document.body.classList.add('hacking'); sfx('menu'); page.start?.(this); this.draw();
  }
  button(text, fn, { key = text, cls = '', off = false } = {}) { const b = el('button', 'desk-key ' + cls, text); b.type = 'button'; b.dataset.key = key; b.disabled = off; b.onclick = () => this.tap(fn); return b; }
  tap(fn) { if (this.wait > 0 || this.game.desk !== this) return; this.note = null; fn(); if (this.game.desk === this) this.draw(); }
  say(text, good = false) { this.note = { text, good }; }
  // Numbers to tap. value: what you have so far
  pad(value, set, ok) { const g = el('div', 'desk-pad'); for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9]) g.append(this.button(String(n), () => { sfx('coin'); set((value + n).slice(-3)); }, { key: 'n' + n })); g.append(this.button('⌫', () => set(value.slice(0, -1)), { key: 'back' }), this.button('0', () => { sfx('coin'); set((value + '0').slice(-3)); }, { key: 'n0' }), this.button('✔', () => ok(Number(value)), { key: 'ok', cls: 'yes', off: !value })); return g; }
  draw() {
    const { page } = this, top = box().firstChild?.scrollTop || 0, was = box().querySelectorAll('button')[this.at]?.dataset.key, P = el('div', `hack-screen desk ${page.look || ''}${this.over ? ' done' : ''}`);
    if (this.over) P.append(el('h2', '', this.over), ...(this.why ? [el('p', '', this.why)] : [])); else {
      P.append(el('h2', '', page.title)); page.draw(P, this); if (this.note) P.append(el('p', 'desk-note' + (this.note.good ? ' good' : ''), this.note.text)); const H = typeof page.hints === 'function' ? page.hints() : page.hints || [];
      put(P, 'hack-row', ...(H.length ? [this.button(this.hinted ? '💡 Another hint' : '💡 Hint', () => { sfx('coin'); this.say('💡 ' + H[this.hinted++ % H.length], true); }, { key: 'hint', cls: 'small' })] : []), this.button('✖ Stop for now', () => this.close(), { key: 'stop', cls: 'small' }));
    }
    box().replaceChildren(P); P.scrollTop = top; if (was) this.at = this.keys.findIndex(b => b.dataset.key === was); this.mark();
  }
  get keys() { return [...box().querySelectorAll('button')]; }
  mark() { this.keys.forEach((b, i) => b.classList.toggle('here', i === this.at)); if (this.at >= 0) this.keys[this.at]?.scrollIntoView?.({ block: 'nearest' }); }
  // With a keyboard: the nearest button that way.
  press(i, a) {
    if (this.wait > 0) return true; if (a === 'use' || a === 'wardrobe') { this.close(); return true; } const B = this.keys; if (a === 'attack') { if (this.at >= 0 && !B[this.at]?.disabled) B[this.at]?.click(); else { this.at = B.findIndex(b => !b.disabled); this.mark(); } return true; }
    const D = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[a]; if (!D) return true; if (this.at < 0) { this.at = B.findIndex(b => !b.disabled); this.mark(); return true; } const mid = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = mid(B[this.at]); let best = 1e9;
    B.forEach((b, k) => { if (b.disabled || k === this.at) return; const [u, v] = mid(b), along = (u - x) * D[0] + (v - y) * D[1], off = Math.abs((u - x) * D[1]) + Math.abs((v - y) * D[0]); if (along > 4 && along + off * 2.5 < best) { best = along + off * 2.5; this.to = k; } }); if (best < 1e9) { this.at = this.to; sfx('menu'); } this.mark(); return true;
  }
  escape() { if (!(this.wait > 0)) this.close(); return true; }
  win(text, why = '') { this.over = text; this.why = why; this.wait = why ? 3.2 : 1.8; sfx('solve'); }
  think(dt) { if (this.page.tick?.(dt)) this.draw(); if (this.over && (this.wait -= dt) <= 0) { this.close(); this.done?.(); } }
  close() { const { game } = this; if (game.desk !== this) return; game.desk = null; document.body.classList.remove('hacking'); box().replaceChildren(); if (game.state === 'hack') game.state = 'playing'; game.input.letGo(); this.page.stop?.(); }
}
