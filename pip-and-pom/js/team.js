// ---------------------------------------------------------------------------
// team.js: who plays a level from the Workshop. For each player: which hero, in whose costume, and who is in charge.
//   { who: 'x0', wear: '' | 'h:x1' | 'c:knight', by: '' | 'me' | 'h:x1' | 'r:🦁 Brave' }       '' = the hero's own
// ---------------------------------------------------------------------------
import { READY } from './brain.js';

const LOOKS = ['hat', 'face', 'coat', 'pattern', 'back', 'color', 'color2'], look = (icon, name, hat, face, coat, pattern, back, color, color2) => ({ icon, name, hat, face, coat, pattern, back, color, color2 });
export const COSTUMES = {
  knight: look('🛡️', 'Knight', 'viking', 'cross', 'armour', 'plain', 'cape', 0xffc93c, 0xe2273b),
  wizard: look('🧙', 'Wizard', 'witch', 'beard', 'robe', 'star', 'bag', 0x8a4fd1, 0xffc93c),
  royal: look('👑', 'Royal', 'crown', 'smile', 'skirt', 'spots', 'angel', 0xff7ac0, 0xffffff),
  ninja: look('🥷', 'Ninja', 'hair', 'mask', 'tunic', 'plain', 'bag', 0x3a3244, 0xe2273b),
  rocket: look('🚀', 'Rocket', 'bunny', 'glasses', 'puffy', 'stripes', 'jet', 0x2f6bff, 0xffffff),
  spooky: look('🎃', 'Spooky', 'pumpkin', 'glow', 'rags', 'bones', 'bat', 0xff8a1f, 0x3a3244),
};
const READIES = Object.keys(READY.hero).slice(0, 3), find = (D, id) => D.heroes.find(h => h.id === id), copy = o => JSON.parse(JSON.stringify(o));

// Two different heroes, and nothing that is not there any more.
export function cleanTeam(heroes, team) {
  const D = { heroes }, out = []; for (const i of [0, 1]) {
    const t = Array.isArray(team) && team[i] || {}, taken = out[0]?.who, who = find(D, t.who) && t.who !== taken ? t.who : [heroes[i], ...heroes].find(h => h.id !== taken).id, [w, k] = String(t.wear || '').split(':'), [b, n] = String(t.by || '').split(':');
    out.push({ who, wear: (w === 'h' && find(D, k)) || (w === 'c' && Object.hasOwn(COSTUMES, k)) ? t.wear : '', by: t.by === 'me' || (b === 'h' && find(D, n)?.code) || (b === 'r' && READIES.includes(n)) ? t.by : '' });
  } return out;
}
// The hero as this player will play it.
export function castOne(D, i) {
  const t = D.team[i], d = find(D, t.who), [w, k] = t.wear.split(':'), from = w === 'h' ? find(D, k) : COSTUMES[k], { code, ...out } = copy(d); if (from) for (const q of LOOKS) out[q] = from[q];
  const [b, n] = t.by.split(':'), does = b === 'h' ? find(D, n)?.code?.does : b === 'r' ? READY.hero[n] : null; if (does) out.code = { on: true, does: copy(does) }; else if (code && t.by !== 'me') out.code = code; return out;
}
export const cast = D => [castOne(D, 0), castOne(D, 1)];

// ------------------------------------------------------------- the screen ---
const el = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
export function showTeam(shop) {
  const D = shop.designs, { game } = shop, at = game.at, set = (i, more) => { Object.assign(D.team[i], more); shop.save(); showTeam(shop); };
  const pic = (d, i) => { const m = el('img'); m.alt = ''; m.src = shop.face(d, false, i); return m; }, row = (title, ...L) => { const f = el('div', 'field'), o = el('div', 'opts'); f.append(el('h4', '', title), o); o.append(...L); return f; };
  document.getElementById('team-form').replaceChildren(...D.team.slice(0, game.count).map((t, i) => {
    const box = el('div', 'one'), d = find(D, t.who), now = castOne(D, i), head = el('h3', '', `Player ${i + 1}: ${d.name}`), pick = (text, on, fn, icon) => shop.option({ icon, name: text }, on, fn); head.prepend(pic(now, i));
    const who = D.heroes.map(h => { const b = shop.button('', 'who' + (h === d ? ' chosen' : ''), () => { const other = D.team[1 - i]; if (h.id === t.who) return; if (other.who === h.id) { D.team.reverse(); set(i, {}); } else set(i, { who: h.id, wear: '', by: '' }); }); b.append(pic(h, i), el('span', '', h.name)); return b; });
    const wear = [pick('Own clothes', !t.wear, () => set(i, { wear: '' }), '👕'), ...Object.entries(COSTUMES).map(([k, c]) => pick(c.name, t.wear === 'c:' + k, () => set(i, { wear: 'c:' + k }), c.icon)), ...D.heroes.filter(h => h !== d).map(h => pick(`Like ${h.name}`, t.wear === 'h:' + h.id, () => set(i, { wear: 'h:' + h.id }), '🧥'))];
    const mine = t.by === 'h:' + d.id || (!t.by && d.code?.on), by = [pick('You', !now.code?.on, () => set(i, { by: 'me' }), '🎮'), ...(d.code ? [pick('Own code', mine, () => set(i, { by: 'h:' + d.id }), '🤖')] : []), ...READIES.map(k => { const [icon, name] = k.split(' '); return pick(name, t.by === 'r:' + k, () => set(i, { by: 'r:' + k }), icon); }), ...D.heroes.filter(h => h !== d && h.code).map(h => pick(`Like ${h.name}`, t.by === 'h:' + h.id, () => set(i, { by: 'h:' + h.id }), '🤖'))];
    box.append(head, row('Who?', ...who), row('Costume', ...wear), row('Who is in charge?', ...by)); return box;
  })); if (game.open === 'team') game.focus(Math.min(at ?? 0, game.buttons().length - 1));
}
