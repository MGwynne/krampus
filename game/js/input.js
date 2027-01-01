// ---------------------------------------------------------------------------
// input.js: turns keys and on-screen buttons into the same simple actions.
//   input.dir      which way to walk ('up', 'down', 'left', 'right' or null)
//   input.take(x)  true once after action x was pressed
//   input.attackHeld
// ---------------------------------------------------------------------------
const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Space: 'attack', KeyE: 'item', KeyF: 'use', Escape: 'pause', KeyP: 'pause', Enter: 'confirm', NumpadEnter: 'confirm',
  Digit1: 'pick1', Digit2: 'pick2', Digit3: 'pick3', KeyM: 'mute', KeyV: 'view', KeyQ: 'jingle',
};
// Some tablet keyboards report no "code", so fall back to the letter itself.
const BY_LETTER = { w: 'KeyW', a: 'KeyA', s: 'KeyS', d: 'KeyD', e: 'KeyE', f: 'KeyF', p: 'KeyP', m: 'KeyM', v: 'KeyV', q: 'KeyQ', ' ': 'Space', 1: 'Digit1', 2: 'Digit2', 3: 'Digit3' };
export const VERSION = 'v9';      // shown on the title screen, to tell which copy a phone has loaded
const DIRS = ['up', 'down', 'left', 'right'];

// Which ways is a thumb pointing? One way, or two at once (both) when left and right mean "turn", so that you can walk round a corner.
export const padWays = (x, y, both) => { const len = Math.hypot(x, y), wide = Math.abs(x) > Math.abs(y), h = x > 0 ? 'right' : 'left', v = y > 0 ? 'down' : 'up'; return !both ? [wide ? h : v] : [...(Math.abs(y) > len * 0.38 ? [v] : []), ...(Math.abs(x) > len * 0.38 ? [h] : [])]; };

export class Input {
  constructor() {
    this.held = [];              // directions being held, newest last
    this.queue = new Map();      // action -> when it was pressed
    this.attackHeld = false; this.go = null;      // go(): VR says which way to walk, as [x, z]
    this.onAny = () => {}; this.onAction = () => {};
    addEventListener('keydown', e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      this.onAny();
      const a = this.actionFor(e);
      if (!a) return;
      e.preventDefault();
      if (!e.repeat) this.press(a);
    });
    addEventListener('keyup', e => { const a = this.actionFor(e); if (a) this.release(a); });
    addEventListener('blur', () => this.releaseAll());
    addEventListener('pointerdown', () => this.onAny(), true);
    addEventListener('pointerup', () => this.onAny(), true);
    this.stopZoom();
    document.getElementById('version').textContent = VERSION;
  }
  // iPads and iPhones ignore "user-scalable=no", so two thumbs look like a pinch and fast taps like a
  // double-tap. Refuse both. Menu buttons are left alone, because they need their normal tap.
  stopZoom() {
    const no = e => { if (e.cancelable) e.preventDefault(); }, opts = { passive: false };
    const isMenu = e => e.target.closest?.('button:not(.round), a, input');
    for (const g of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(g, no, opts);
    for (const t of ['touchstart', 'touchend']) document.addEventListener(t, e => { if (!isMenu(e)) no(e); }, opts);
    document.addEventListener('touchmove', no, opts);
    document.addEventListener('dblclick', no, opts);
    let last = 0, lastTarget = null;               // a menu button tapped twice, fast
    document.addEventListener('touchend', e => { if (e.target === lastTarget && e.timeStamp - last < 350) no(e); last = e.timeStamp; lastTarget = e.target; }, opts);
    // If a zoom still gets through, setting the page's scale again asks Safari to go back to normal.
    const meta = document.querySelector('meta[name=viewport]'), normal = meta.content;
    window.visualViewport?.addEventListener('resize', () => {
      if (visualViewport.scale < 1.01) return;
      meta.content = normal + ', minimum-scale=1'; setTimeout(() => { meta.content = normal; scrollTo(0, 0); }, 50);
    });
  }
  actionFor(e) { return KEYS[e.code] || KEYS[e.key] || KEYS[BY_LETTER[(e.key || '').toLowerCase()]]; }

  press(a) {
    if (DIRS.includes(a)) { this.held = this.held.filter(d => d !== a); this.held.push(a); }
    if (a === 'attack') this.attackHeld = true;
    this.queue.set(a, performance.now());
    this.onAction(a);
  }
  release(a) {
    this.held = this.held.filter(d => d !== a);
    if (a === 'attack') this.attackHeld = false;
  }
  releaseAll() { this.held = []; this.attackHeld = false; this.queue.clear(); }
  get dir() { return this.held[this.held.length - 1] || null; }   // the newest key wins
  take(a) {
    const t = this.queue.get(a);
    this.queue.delete(a);
    return t !== undefined && performance.now() - t < 250;
  }

  // On-screen buttons: a direction pad you can slide your thumb around, and round buttons.
  bindTouch(pad, buttons) {
    let padId = null, padDirs = [];
    const knob = pad.querySelector('.knob');
    const setDirs = list => {
      for (const d of padDirs) if (!list.includes(d)) this.release(d);
      for (const d of list) if (!padDirs.includes(d)) this.press(d);
      padDirs = list; pad.dataset.dir = list[0] || '';
    };
    const move = e => {
      const r = pad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      const len = Math.hypot(x, y), k = Math.min(1, r.width * 0.32 / (len || 1));
      knob.style.transform = `translate(${x * k}px, ${y * k}px)`;
      if (len < r.width * 0.09) return setDirs([]);
      setDirs(padWays(x, y, this.both));
    };
    const end = e => { if (e.pointerId !== padId) return; padId = null; knob.style.transform = ''; setDirs([]); };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); padId = e.pointerId; pad.setPointerCapture(padId); move(e); });
    pad.addEventListener('pointermove', e => { if (e.pointerId === padId) move(e); });
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    for (const b of buttons) {
      const a = b.dataset.action, off = () => { b.classList.remove('down'); this.release(a); };
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); this.press(a); });
      b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
    }
  }
}
