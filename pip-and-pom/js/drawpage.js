// ---------------------------------------------------------------------------
// drawpage.js: the 🖍️ Draw page of the Workshop. Take a photo of a drawing, cut it out, and then make a monster or a
// boss out of it, fight it straight away, or hang it on the wall. The cutting itself is in drawn.js.
// ---------------------------------------------------------------------------
import { BOSS, BOSS_1, LEVEL_1, LIMITS, MONSTER, MONSTER_1, ROOM_1, surprise } from './parts.js';
import { HUNG, MOST, addDrawing, cutOut, drawing, drawings, dropDrawing, easel, hungUp, keepDrawings, sheet } from './drawn.js';
import { sfx } from './audio.js';

const $ = id => document.getElementById(id), make = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text }), BITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const LOOKS = ['body', 'head', 'eyes', 'mouth', 'top', 'arms', 'legs', 'back', 'skin', 'color', 'color2'];
// Everything about a drawn baddie except the looks is a surprise. You can change it on its own page.
const fresh = (d, form, base, kind) => ({ ...surprise(form.filter(f => !LOOKS.includes(f.key)), { ...base, legs: 'slime' }, kind), name: d.name, drawing: d.id });
const monsterOf = d => ({ ...fresh(d, MONSTER, MONSTER_1, 'monster'), size: 110 }), bossOf = d => ({ ...fresh(d, BOSS, BOSS_1, 'boss'), size: 160 });

export function drawPage(shop) {
  const L = drawings(), form = $('shop-form'), at = Math.min(shop.at.drawings, Math.max(0, L.length - 1)), d = L[at], photo = () => $('draw-file').click(); shop.at.drawings = at; $('shop-pages').replaceChildren(); shop.where = '';
  $('shop-list').replaceChildren(...L.map((q, i) => { const b = shop.button('', 'who' + (i === at && !shop.photo ? ' chosen' : ''), () => { shop.photo = null; shop.at.drawings = i; shop.show(true); }), m = make('img'); m.alt = ''; m.src = q.pic; b.append(m, make('span', '', q.name + (q.hung ? ' 🖼️' : ''))); return b; }), ...(L.length < MOST ? [shop.button('📷 New drawing', 'who', photo)] : []));
  $('shop-tools').replaceChildren(...(d && !shop.photo ? [shop.button('🗑️', 'bin', b => { if (!b.sure) { b.sure = true; b.textContent = '🗑️ Really?'; return; } dropDrawing(d.id); shop.faces.clear(); shop.show(true); })] : []));
  if (shop.photo) { form.replaceChildren(cutting(shop)); return; } if (!d) { const box = make('div', 'field'); box.append(make('h4', '', '🖍️ Put your own drawing in the game!'), make('p', 'tip', '1. Draw a monster on white paper, with thick pens. 2. Take a photo of it, with nothing else in the picture. 3. Now it is alive.'), shop.button('📷 Take a photo of a drawing', 'opt big', photo), make('p', 'tip', 'Your drawings stay on this device. They are not sent anywhere.')); form.replaceChildren(box); return; }
  const D = shop.designs, box = make('div', 'field'), row = make('div', 'opts'), room = (key, most) => D[key].length < most, add = (tab, q) => { shop.visit(tab); shop.add(q); shop.page[tab] = 0; shop.say(`${d.name} is alive! 🖍️`); }, full = () => { sfx('no'); shop.say('Your Workshop is full! Put one in the bin first.'); };
  row.append(shop.button('⚔️ Fight it now!', 'opt', () => fight(shop, d)), shop.button('👾 Make it a monster', 'opt', () => (room('monsters', LIMITS.monsters) ? add('monsters', monsterOf(d)) : full())), shop.button('👹 Make it a boss', 'opt', () => (room('bosses', LIMITS.bosses) ? add('bosses', bossOf(d)) : full())), shop.button(d.hung ? '🖼️ On the wall ✓' : '🖼️ Hang it on the wall', 'opt' + (d.hung ? ' chosen' : ''), () => { if (!d.hung && hungUp().length >= HUNG) { sfx('no'); shop.say(`There is only room for ${HUNG}. Take one down first.`); return; } d.hung = !d.hung; keepDrawings(); shop.show(); }));
  box.append(make('h4', '', 'What will it be?'), row, make('p', 'tip', 'Pictures on the wall hang in your house (in More games), and in Santa\'s castle.')); const name = shop.field({ key: 'name', label: 'Name', type: 'name' }, d); form.replaceChildren(name, box);
}
// It fights you straight away, three small ones and then a very big one. Nothing in your own levels changes.
function fight(shop, d) {
  const D = shop.ready(), room = { ...ROOM_1, things: ['crystal', 'gifts'], amount: 4 }, level = { ...LEVEL_1, id: 'l1', name: `${d.name} is here!`.slice(0, 24), boss: 'b1', bossRoom: room, rooms: [{ ...room, chest: 'bigheart', monsters: { m1: 3 } }] }; shop.save(); shop.game.playMine({ level, designs: { ...D, monsters: [{ ...monsterOf(d), id: 'm1', size: 80 }], bosses: [{ ...bossOf(d), id: 'b1', health: 220 }], levels: [level] } });
}

// ------------------------------------------------------------- the scissors ---
export function openPhoto(shop, file) {
  if (!file) return; const url = URL.createObjectURL(file), img = new Image(), no = () => { URL.revokeObjectURL(url); sfx('no'); shop.say('That is not a picture.'); }; img.onerror = no;
  img.onload = () => { const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight)), c = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(img.naturalWidth * k)), height: Math.max(1, Math.round(img.naturalHeight * k)) }); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); shop.tab = 'drawings'; shop.photo = { pic: c, cut: 5, zoom: 0, whole: false }; sfx('good'); shop.show(true); }; img.src = url;
}
function cutting(shop) {
  const P = shop.photo, box = make('div', 'field'), view = Object.assign(document.createElement('canvas'), { className: 'cut-view', width: 336, height: 336 }), say = make('p', 'tip'), keep = shop.button('✅ Keep it!', 'opt big', () => { if (!P.out) { sfx('no'); return; } const n = addDrawing({ ...P.out, name: `Drawing ${drawings().length + 1}` }); if (!n) { sfx('no'); shop.say('This device is full! Put an old drawing in the bin.'); return; } shop.photo = null; shop.at.drawings = drawings().length - 1; sfx('level'); shop.spin = 1; shop.show(true); shop.say('Snip, snip! Now give it a name.'); });
  const draw = () => {
    P.out = cutOut(P.pic, P); const x = view.getContext('2d'), S = view.width; x.fillStyle = '#bfe0f5'; x.fillRect(0, 0, S, S); keep.disabled = !P.out; say.textContent = P.out ? 'Is a bit missing? Move the scissors slider to the left. Too much paper? To the right.' : 'I cannot find a drawing. Thick pens on white paper work best. Or try "The whole paper".';
    const o = P.out; if (!o) { const k = S / Math.max(P.pic.width, P.pic.height); x.globalAlpha = 0.5; x.drawImage(P.pic, (S - P.pic.width * k) / 2, (S - P.pic.height * k) / 2, P.pic.width * k, P.pic.height * k); x.globalAlpha = 1; return; }
    const img = new Image(); img.onload = () => { if (P.out !== o) return; const k = (S - 24) / Math.max(o.w, o.h), l = (S - o.w * k) / 2, t = (S - o.h * k) / 2; x.save(); x.beginPath(); for (let i = 0; i < o.w * o.h; i++) if (BITS.indexOf(o.mask[Math.floor(i / 6)]) >> (5 - i % 6) & 1) x.rect(l + i % o.w * k - 0.3, t + Math.floor(i / o.w) * k - 0.3, k + 0.6, k + 0.6); x.clip(); x.drawImage(img, l, t, o.w * k, o.h * k); x.restore(); }; img.src = o.pic;
  };
  const slide = (label, key, from, to) => { const f = make('div', 'field'), i = make('input'), r = make('div', 'opts slide'); Object.assign(i, { type: 'range', min: from, max: to, step: 1 }); i.value = P[key]; i.setAttribute('aria-label', label); i.oninput = () => { P[key] = Number(i.value); clearTimeout(P.soon); P.soon = setTimeout(draw, 90); }; r.append(i); f.append(make('h4', '', label), r); return f; };
  const whole = shop.button('📄 The whole paper', 'opt' + (P.whole ? ' chosen' : ''), b => { P.whole = !P.whole; b.classList.toggle('chosen', P.whole); draw(); }), row = make('div', 'opts'); row.append(keep, whole, shop.button('🗑️ Another photo', 'opt', () => { shop.photo = null; shop.show(true); $('draw-file').click(); })); draw(); box.append(make('h4', '', '✂️ Cut it out'), view, say, slide('✂️ Scissors: how much paper to cut away', 'cut', 0, 14), slide('🔍 Closer', 'zoom', 0, 9), row); return box;
}
// What stands in the middle of the Workshop while you are on this page.
export function drawModel(shop) { const d = drawings()[shop.at.drawings]; return !shop.photo && d ? [sheet(d.id), d.hung && easel(d.id)].filter(Boolean) : []; }
export { drawing };
