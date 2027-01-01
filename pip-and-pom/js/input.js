// ---------------------------------------------------------------------------
// input.js: two players on one keyboard, two game controllers, or two thumbs each on a touch screen.
// Everything ends up as the same few actions, so the rest of the game never asks which one it was.
//
// Ctrl and Alt are not used on purpose: one elf holding Ctrl while the other presses W would
// close the browser tab, and web pages are not allowed to stop that.
// ---------------------------------------------------------------------------
import { get, json, put } from './store.js';
import { padWays } from '../../game/js/input.js';

export const ACTIONS = ['up', 'down', 'left', 'right', 'attack', 'item', 'use', 'wardrobe', 'friend', 'view', 'jingle', 'spell', 'swap', 'photo'];
export const LABELS = { up: 'Up', down: 'Down', left: 'Left', right: 'Right', attack: 'Sword', item: 'Special item', use: 'Use / open / help', wardrobe: 'Wardrobe', friend: 'Call your snowman', view: 'Change the view', jingle: 'Jingle Boom', spell: 'Magic', swap: 'Next spell', photo: 'Camera' };
const FIRST = [
  { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], attack: ['KeyF'], item: ['KeyG'], use: ['KeyE'], wardrobe: ['KeyQ'], friend: ['KeyR'], view: ['KeyV'], jingle: ['KeyT'], spell: ['KeyC'], swap: ['KeyX'], photo: ['KeyZ'] },
  { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], attack: ['Enter', 'NumpadEnter'], item: ['ShiftRight', 'Comma'], use: ['Slash'], wardrobe: ['Period'], friend: ['KeyL', 'Quote'], view: ['KeyK'], jingle: ['Semicolon'], spell: ['KeyO'], swap: ['KeyI'], photo: ['KeyJ'] },
];
const SAVE = 'pip-and-pom-keys', MOVES = ACTIONS.slice(0, 4), PADS = { 0: 'attack', 1: 'item', 2: 'use', 3: 'wardrobe', 4: 'friend', 6: 'jingle', 8: 'view', 11: 'view', 5: 'spell', 10: 'swap', 7: 'attack', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const NAMES = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftRight: 'Right Shift', ShiftLeft: 'Left Shift', Slash: '/', Period: '.', Comma: ',', Space: 'Space', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Enter: 'Enter' };
export const keyName = code => NAMES[code] || code.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');

class Hands {                                    // what one player is holding and has just pressed
  constructor() { this.held = []; this.pressed = new Map(); this.go = null; }                // go(): VR says which way to walk, as [x, z]
  press(a) { if (!this.held.includes(a)) this.held.push(a); this.pressed.set(a, performance.now()); }
  release(a) { this.held = this.held.filter(h => h !== a); }
  down(a) { return this.held.includes(a); }
  get dir() { return this.held.filter(h => MOVES.includes(h)).pop() || null; }     // the newest direction wins
  take(a) { const t = this.pressed.get(a); this.pressed.delete(a); return t !== undefined && performance.now() - t < 260; }
}
export class Input {
  constructor() {
    this.hands = [new Hands(), new Hands()]; this.onAny = () => {}; this.onPress = () => {}; this.onKey = () => {}; this.padHeld = [new Set(), new Set()]; this.catching = null; this.keys = structuredClone(FIRST);
    try { const s = json(get(SAVE)); if (s?.length === 2) { const used = s.flatMap(k => Object.values(k).flat()); s.forEach((k, i) => { for (const a of ['friend', 'view', 'jingle', 'spell', 'swap', 'photo']) k[a] ??= FIRST[i][a].filter(c => !used.includes(c)); }); }      // keys saved before there was a snowman, a second view, or a Jingle Boom
      if (s?.length === 2 && s.every(k => ACTIONS.every(a => Array.isArray(k[a]) && k[a].every(c => typeof c === 'string')))) this.keys = s; } catch { /* private mode */ }
    const typing = e => e.target.matches?.('input[type=text]');                          // writing a name in the Workshop
    addEventListener('keydown', e => {
      if (typing(e)) return;
      this.onAny(); if (this.catching) { e.preventDefault(); const c = this.catching; this.catching = null; c(e.code === 'Escape' ? null : e.code); return; }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const hit = this.find(e.code); if (hit) { e.preventDefault(); if (!e.repeat) this.press(...hit); } else if (!e.repeat && this.onKey(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => { const hit = this.find(e.code); if (hit) this.hands[this.only ?? hit[0]].release(hit[1]); });
    addEventListener('blur', () => this.letGo()); addEventListener('pointerdown', () => this.onAny(), true); addEventListener('pointerup', () => this.onAny(), true);
    this.stopZoom();
  }
  // One person playing? Then every key, thumb and controller belongs to them. "only" says which elf they are.
  only = null; get solo() { return this.only !== null; } set solo(on) { this.only = on ? 0 : null; }
  of(i) { return this.hands[i]; }
  letGo() { this.hands.forEach(h => { h.held = []; h.pressed.clear(); }); }
  // Playing alone, both sets of keys move the same elf, so use whichever feels nicer.
  press(i, a) { i = this.only ?? i; this.hands[i].press(a); this.onPress(i, a); }
  find(code) { for (const i of [0, 1]) for (const a of ACTIONS) if (this.keys[i][a].includes(code)) return [i, a]; return null; }
  bind(i, action, code) { for (const k of this.keys) for (const a of ACTIONS) k[a] = k[a].filter(c => c !== code); this.keys[i][action] = [code]; this.save(); }
  reset() { this.keys = structuredClone(FIRST); this.save(); }
  save() { put(SAVE, JSON.stringify(this.keys)); }
  name(i, a) { return this.keys[i][a].length ? keyName(this.keys[i][a][0]) : 'none'; }

  // Game controllers: the first is for Pip, the second is for Pom.
  readPads() {
    let pads = []; try { pads = [...(navigator.getGamepads?.() || [])].filter(p => p?.connected).slice(0, 2); } catch { return; }
    pads.forEach((pad, i) => {
      const now = new Set(); for (const [b, a] of Object.entries(PADS)) if (pad.buttons[b]?.pressed) now.add(a);
      const [x = 0, y = 0] = pad.axes; if (Math.hypot(x, y) > 0.45) padWays(x, y, this.hands[this.only ?? i].both).forEach(d => now.add(d)); if (this.hands[this.only ?? i].both && Math.abs(pad.axes[2] || 0) > 0.4) now.add(pad.axes[2] > 0 ? 'right' : 'left');
      const was = this.padHeld[i]; for (const a of now) if (!was.has(a)) { this.onAny(); this.press(i, a); } for (const a of was) if (!now.has(a)) this.hands[this.only ?? i].release(a); this.padHeld[i] = now;
      if (pad.buttons[9]?.pressed && !pad.start) this.startHeld ? 0 : (this.startHeld = true, this.onKey('Escape')); if (i === 0 && !pad.buttons[9]?.pressed) this.startHeld = false;
    });
    this.padHeld.forEach((was, i) => { if (i >= pads.length && was.size) { was.forEach(a => this.hands[this.only ?? i].release(a)); was.clear(); } });
  }
  // Touch: each half has a thumb pad and four buttons.
  bindTouch(i, pad, buttons) {
    let id = null, dirs = []; const knob = pad.querySelector('b'), set = list => { for (const d of dirs) if (!list.includes(d)) this.hands[i].release(d); for (const d of list) if (!dirs.includes(d)) this.press(i, d); dirs = list; };
    const move = e => { const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, len = Math.hypot(x, y), k = Math.min(1, r.width * 0.32 / (len || 1)); knob.style.transform = `translate(${x * k}px,${y * k}px)`; set(len < r.width * 0.1 ? [] : padWays(x, y, this.hands[i].both)); };
    const end = e => { if (e.pointerId !== id) return; id = null; knob.style.transform = ''; set([]); };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; pad.setPointerCapture(id); move(e); }); pad.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); }); pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    for (const b of buttons) { const a = b.dataset.action, off = () => { b.classList.remove('down'); this.hands[i].release(a); }; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); this.press(i, a); }); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); }
  }
  // iPhones and iPads zoom in when thumbs tap quickly. Say no, except on menu buttons, which need a normal tap.
  stopZoom() {
    const no = e => { if (e.cancelable) e.preventDefault(); }, opts = { passive: false }, menu = e => e.target.closest?.('button:not(.round), a, input, .scrolls');
    for (const g of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(g, no, opts);
    for (const t of ['touchstart', 'touchend', 'touchmove']) document.addEventListener(t, e => { if (!menu(e)) no(e); }, opts);
    let last = 0, on = null; document.addEventListener('touchend', e => { if (e.target === on && e.timeStamp - last < 350) no(e); last = e.timeStamp; on = e.target; }, opts);
  }
}
