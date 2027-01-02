// ---------------------------------------------------------------------------
// photos.js: the camera, and the monster book. You find the camera after the first boss. Look through your elf's eyes,
// point it at somebody, and click! The book keeps the best picture of everybody.
//   shot(game, i)       who is in front of the camera of player i, and how good is the picture? 1 to 3 stars
//   snap(game, i)       take the picture
//   showBook(game)      fill the page of the book
// The pictures are small (about 10 kB). There is one of each, so all of them together are about half a megabyte. They
// are in "Save to a file", but not in the older copies that the game keeps by itself: those would hold them six times.
// ---------------------------------------------------------------------------
import { get, json, put } from './store.js';
import * as T from '../../game/lib/three.module.js';
import { BOSSES, MINIONS } from './config.js';
import { FLOORS, MAIN } from './floors.js';
import { areaOf } from './areas.js';
import { GAME_BOSSES, GAME_MONSTERS } from './parts.js';
import { progress } from './extras.js';
import { person } from './models.js';
import { angleTo, dist } from '../../game/js/actor.js';
import { sfx } from './audio.js';

const KEY = 'pip-and-pom-photos', W = 256, H = 192, FAR = 11, $ = id => document.getElementById(id), make = (tag, text = '', cls = '') => Object.assign(document.createElement(tag), { textContent: text, className: cls });
const FACTS = {
  santaSwing: 'Grumpy because somebody ate his breakfast. It was the reindeer.', santaThrow: 'Wraps every present himself. They all look like potatoes.', elfSword: 'Practises on snowmen. The snowmen have complained.', elfBow: 'Has never hit an apple on somebody\'s head. Has hit many hats.', elfBauble: 'Took them off the tree. The tree is furious.',
  splitSanta: 'Looks big, but it is really a lot of small Santas in one coat.', miniSanta: 'Goes down the chimney without holding his tummy in.', snowThrow: 'Always has cold hands. So do you, now.', snowIce: 'His favourite food is ice cream. With ice. And cream.', snowShield: 'The shield is a tea tray.', treeBauble: 'Loses needles everywhere, and never hoovers.', treeStar: 'Thinks it is the top of every tree.', treeSpin: 'Gets dizzy. Never learns.',
  giftHop: 'What is inside? Teeth, mostly.', crossCard: 'It says "Merry Christmas", but it does not mean it.', thornpup: 'Wants to play fetch. Please do not throw your arm.', thornhound: 'Has eaten eleven postmen\'s socks.', sporecap: 'If you sneeze, it sneezes back.', dreamling: 'Made of a dream about homework.',
  robotElf: 'Runs on batteries. Batteries not included.', sockBot: 'It has 4,012 socks, and no feet.', loader: 'Nearly ready... nearly ready... nearly ready...', bug: 'Somebody forgot a bracket, and then there was this.', miniBug: 'It is not a bug. It is a small bug.', popup: 'You are our one millionth elf! Click here! (Do not click there.)', lagGhost: 'It is here. No, there. No, h', cursor: 'Is lost without its mouse.', invader: 'Goes left. Goes down a bit. Goes right. Is very proud of it.', snake: 'Has never once eaten a vegetable. An apple is a fruit.',
  megaElf: 'Ate all his sprouts, and then everybody else\'s.', smallSanta: 'Do NOT call him small.', snowman: 'Has been on holiday to the fridge.', reindeer: 'The nose is a real light bulb.', masterSanta: 'Practises his evil laugh in the bath.', gnarlwick: 'Is older than Christmas, and just as wrinkly.', mamaBramble: 'Gives very prickly hugs.', nightwhisper: 'Whispers at night. Mostly about cheese.', krampus: 'Is scared of glitter.',
  foreman: 'Has a clipboard. Nobody knows what is on it.', washer: 'This is where all your other socks went.', santa2: 'New and improved! (He is not improved.)', kingPixel: 'Has only got 64 pixels, and is proud of every one.', gameOver: 'Always wants the last word.',
  churro: 'Tastes best with hot chocolate. Is very worried about hot chocolate.', turroncito: 'Has broken eleven teeth. None of them were his.', castanuela: 'Clack! That means hello. Clack clack! That means run.', pinata: 'Full of sweets. Would like you NOT to know that.', caramelo: 'Sticks to your teeth, on purpose.', abanico: 'Is her own biggest fan.',
  tioncito: 'A log who poops presents. This is a real Christmas thing. Really!', cactus: 'Nobody has ever hugged him twice.', camellito: 'Can spit over a house. Has done it.', racimo: 'They never agree about which way to walk.', uvita: 'Would like to be wine when he grows up. He never will.', campanita: 'Goes "talán" all night. The neighbours have moved.',
  donTurron: 'So hard that knives are scared of him.', granPinata: 'Has seven points, and every one of them is about sweets.', granTio: 'Eats all of December, and then... stand back.', reyCamello: 'Carried a king once. Now he thinks that he is one.', medianoche: 'Has never, ever been late.',
  yorkie: 'Rises at seven o\'clock. Sinks if you open the door.', gravyBlob: 'Is never, ever lumpy. Do not say lumpy.', spud: 'Crunchy outside, fluffy inside, furious all over.', carrot: 'Can see in the dark, and does not like what it sees.', piglet: 'It is not a costume. It is a lifestyle.', cracker: 'Knows one joke. You have heard it.', sprout: 'Nobody ever asks for a second one.', sproutlet: 'Parp.', parsnip: 'Would like you to know that it is NOT a white carrot.', custard: 'Has a skin. Is proud of it.', mincepie: 'There is no mince in it. It is a secret.',
  gravyBoat: 'The only ship that sails on Sundays.', kingEdward: 'Has eyes everywhere. He is a potato.', bigPig: 'Has been asleep since last Christmas, and wants five more minutes.', brusselMuscle: 'Lifts two roast potatoes with one hand. Parps with the effort.', baronPudding: 'Was made in October, and has been getting crosser ever since.',
  goblin: 'Stole this camera once. Gave it back: it was too heavy.', goblinSling: 'Never misses. It was aiming at the ceiling.', mimic: 'Says it is a chest. Chests do not say that.', jelly: 'You can see what it had for lunch. It was a knight, and a sock.', lich: 'Was told to go to bed in the year 1204. Is still up.', owlbear: 'Turns its head all the way round to see if you have any honey.', soulgem: 'Somebody has put his whole life into it.', archlich: 'Has 9,000 books, and has lent one out. In 1422. He has not forgotten.', cinderclaw: 'Age: 4,000. Favourite food: toast. Best friend: Teddy.', redDragon: 'Sleeps on gold. Says it is good for the back.', jellyBit: 'Wobbles when you shout.', eyebat: 'Always wins at staring.', skeleton: 'Has nobody to go to the party with. No body!', hoodie: 'Is chanting his shopping list, very slowly.', cavebat: 'Sleeps upside down, so its dreams fall out.', diceling: 'Has six faces, and they are all cross.', figurine: 'Somebody painted his shoes green, and he has never forgotten it.',
  goblinKing: 'The crown is a biscuit cutter.', megaMimic: 'Ate a whole treasure room, and then the room next to it.', beholder: 'Ten eyes on sticks, and still cannot find its glasses.', demogorgon: 'Demi likes cats. Gorgon likes dogs. They have not had a quiet day in a thousand years.', dungeonSanta: 'Knows if you have been bad, good, or a level 4 wizard.',
  plus: 'Always sees the good side. Adds to every conversation.', minus: 'Takes things. Will not give them back.', multiply: 'Hit it, and there are more. What did you expect?', timeslet: 'Small times.', divide: 'Shares everything fairly, including headaches.', nine: 'It was SEVEN who did it. Nobody believes him.', setsquare: 'Is always right. Has one angle to prove it.', compass: 'Goes round in circles, and calls it work.', chip: 'Chocolate inside. Very bitter chocolate.', cardman: 'Was nearly a king. Was dealt the wrong hand.', joker: 'Can be any card he wants. Wants to be a duck.', pawn: 'Dreams about the other side of the board.', knave: 'Is telling the truth about lying.',
  bigX: 'Has been marked on a lot of treasure maps, and never got any treasure.', exwhy: 'They finish each other\'s sums.', triangus: 'His three corners always add up. His stories do not.', theHouse: 'Always wins. Has no friends. Is beginning to see why.', infinity: 'Has never finished counting his toes.',
  cat: 'Did not say you could take a picture. Looks lovely anyway.', snowfriend: 'Said "cheese". Then ate some.', pip: 'Put a mince pie in each pocket today.', pom: 'Can do eleven hops on one leg.',
};
export const PEOPLE = [...GAME_MONSTERS.map(o => ({ id: o.id, name: o.name })), ...GAME_BOSSES.map(o => ({ id: o.id, name: o.name, boss: true })), { id: 'cat', name: 'The cat' }, { id: 'snowfriend', name: 'Your snowman' }, { id: 'pip', name: 'Pip' }, { id: 'pom', name: 'Pom' }].map(o => ({ ...o, fact: FACTS[o.id] }));
// In ghost mode everybody can be photographed again, for the ghost page. Their name in the book is the usual one with -ghost behind it.
const BOO = ['Has been practising this face all night.', 'Went through a wall. Forgot why.', 'You can see its dinner.', 'Says it is not scared of you. It is.', 'Weighs nothing. Still broke a chair.', 'Used to be solid. Did not like it.', 'Is only here for the snacks, which fall straight through.'];
export const GHOSTS = PEOPLE.filter(o => MINIONS[o.id] || BOSSES[o.id]).map((o, i) => ({ ...o, id: o.id + '-ghost', of: o.id, name: `Ghost of ${o.name}`, fact: BOO[i % BOO.length] }));
const BY = Object.fromEntries([...PEOPLE, ...GHOSTS].map(o => [o.id, o])), count = L => L.filter(o => pages()[o.id]).length;
// Where to look for somebody who is not in the book yet. The secret places stay secret.
const HINTS = { miniSanta: 'Jumps out of a Splitting Santa', miniBug: 'Jumps out of a big bug', caramelo: 'Jumps out of a piñata', uvita: 'Jumps out of a bunch of grapes', sproutlet: 'Jumps out of a big sprout', jellyBit: 'Jumps out of a jelly cube', timeslet: 'Jumps out of a times sign', cat: 'Your pet', snowfriend: 'Call your snowman', pip: 'Take one when two of you play', pom: 'Take one when two of you play' };
const where = (id, game) => { if (HINTS[id]) return HINTS[id]; const i = FLOORS.findIndex(f => f.boss === id || Object.values(f.minions).includes(id)); return i < 0 ? 'Keep looking!' : i < MAIN ? `On floor ${i + 1}` : areaOf(i).where[game[areaOf(i).best] || (areaOf(i).late && game[areaOf(i).found]) ? 0 : 1]; };

let book = null; const pages = () => { if (!book) { book = json(get(KEY)); if (!book || typeof book !== 'object' || Array.isArray(book)) book = {}; for (const [k, v] of Object.entries(book)) if (!BY[k] || !/^data:image\/(jpeg|png);base64,[\w+/=]+$/.test(v?.p)) delete book[k]; } return book; };
export const Photos = { shot: (...a) => shot(...a), snap: (...a) => snap(...a), showBook: (...a) => showBook(...a), taken: () => Object.keys(pages()).length };
export const taken = () => Object.keys(pages()).length;

// --------------------------------------------------------- taking a picture ---
const everybody = (game, i) => [
  ...new Set([...game.enemies, ...(game.boss ? [game.boss] : [])].filter(e => e.state !== 'dying' && (MINIONS[e.type] || BOSSES[e.type]))),
  ...game.pets.filter(q => q.x !== undefined && !game.mine).map(q => ({ x: q.x, z: q.z, room: q.room, type: 'cat', size: 0.6, radius: 0.3 })), ...game.friends.map(q => ({ x: q.x, z: q.z, type: 'snowfriend', size: 0.9, radius: 0.35 })), ...game.players.filter(p => p.i !== i && !p.role).map(p => ({ x: p.x, z: p.z, type: p.i ? 'pom' : 'pip', size: 1, radius: 0.35 })),
];
const at = new T.Vector3();
export function shot(game, i) {
  const p = game.players[i], cam = game.eyes[i].camera; let best = null; if (!p?.first || p.down) return null; cam.updateMatrixWorld();
  for (const e of everybody(game, i)) {
    const d = dist(p, e), size = Math.max(0.6, e.size || 1) * (e.isBoss ? 1.5 : 1); if (d > FAR || d < 0.7) continue; at.set(e.x, size * 0.75, e.z).applyMatrix4(cam.matrixWorldInverse); if (at.z > -0.2) continue; at.applyMatrix4(cam.projectionMatrix); if (Math.abs(at.x) > 0.75 || Math.abs(at.y) > 0.95) continue;
    if (game.world.reach(p.x, p.z, angleTo(p, e), 0.12, d) < d - (e.radius || 0.4) - 0.4) continue;                       // something is in the way
    const stars = 1 + (Math.abs(at.x) < 0.3 ? 1 : 0) + (d < 2.4 + size * 2.2 ? 1 : 0), score = stars * 10 - Math.abs(at.x) * 6 - d + (e.isBoss ? 3 : 0); if (!best || score > best.score) best = { id: e.ghost ? e.type + '-ghost' : e.type, e, d, size, stars, score, x: at.x, y: at.y };
  }
  return best;
}
export function snap(game, i) {
  const p = game.players[i], q = game.hud.halves[i]; if (p.down || p.snapWait > game.clock) return null; p.snapWait = game.clock + 0.9; sfx('click');
  const { w, h } = game.size, views = game.alone !== null ? 1 : game.count, vw = views === 1 ? w : Math.floor(w / 2), left = views === 1 ? 0 : i * vw, src = game.renderer.domElement, k = src.width / w;
  game.snapping = true; game.renderer.setScissorTest(true); game.drawFirst(i, left, vw, h, 0); game.snapping = false;            // once more, without your hand in the way
  const s = shot(game, i); if (!s) { game.hud.toast(i, '📷 Nobody is in the picture! Turn to face somebody.', 2.5); return null; }
  const tall = Math.max(h * 0.3, Math.min(h, vw * H / W, h * 2.1 * s.size / s.d)), wide = tall * W / H, cx = (s.x + 1) / 2 * vw, cy = (1 - s.y) / 2 * h, x = Math.max(0, Math.min(vw - wide, cx - wide / 2)), y = Math.max(0, Math.min(h - tall, cy - tall / 2));
  if (s.e.ghost) s.e.lit = Math.max(s.e.lit || 0, 3);                                            // the flash makes a ghost solid
  const c = make('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(src, (left + x) * k, y * k, wide * k, tall * k, 0, 0, W, H); const url = c.toDataURL('image/jpeg', 0.72), B = pages(), old = B[s.id], isNew = !old, better = !old || s.stars >= old.s, set = s.e.ghost ? GHOSTS : PEOPLE; p.safe = Math.max(p.safe, 1);
  if (better) { B[s.id] = { p: url, s: s.stars }; if (!game.sandbox) { for (const [k, o] of Object.entries(json(get(KEY), {}))) if (o?.p && k !== s.id && !(B[k]?.s >= o.s)) B[k] = o; } if (!game.sandbox && !put(KEY, JSON.stringify(B))) { if (old) B[s.id] = old; else delete B[s.id]; game.hud.toast(i, 'This device is full, so the picture could not be kept.', 4); return null; } }
  q.polaroid?.remove(); const o = q.polaroid = make('div', '', 'polaroid'), img = make('img'); img.src = url; img.alt = ''; o.append(img, make('b', BY[s.id].name), make('span', '⭐'.repeat(s.stars)), make('small', isNew ? `New! ${count(set)} of ${set.length} in your book` : better ? 'In your book!' : 'The old one was better')); q.root.append(o); setTimeout(() => o.remove(), 2600); sfx(isNew ? 'good' : 'menu');
  if (isNew && count(set) === set.length) game.after(1, () => { sfx('level'); game.hud.toastAll(`📖 The ${s.e.ghost ? 'ghost page' : 'monster book'} is FULL! You are the best photographer in the North Pole!`, 7); }); return s;
}

// ---------------------------------------------------------------- the book ---
const shadows = {}; let round = 0;
// Somebody you have not found yet is only a shadow. It is drawn once, from the real model.
function shadow(game, id) {
  if (shadows[id] !== undefined) return shadows[id]; const type = { cat: '', snowfriend: 'snowThrow', pip: '', pom: '' }[id] ?? id; if (!type) return (shadows[id] = '');
  const N = 96, r = game.renderer, rt = new T.WebGLRenderTarget(N, N), s = new T.Scene(), { root } = person(type), cam = new T.PerspectiveCamera(24, 1, 0.1, 100), ink = new T.MeshBasicMaterial({ color: 0x3a3170 }); s.add(root); s.overrideMaterial = ink; root.rotation.set(0, 0.35, 0); root.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(root), mid = box.getCenter(new T.Vector3()), far = Math.max(box.max.x - box.min.x, box.max.y - box.min.y) * 2.7 + 0.6; cam.position.set(mid.x, mid.y + far * 0.12, mid.z + far); cam.lookAt(mid); const px = new Uint8Array(N * N * 4), was = r.getClearAlpha(), test = r.getScissorTest(); r.setScissorTest(false); r.setClearAlpha(0); r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setRenderTarget(null); r.setClearAlpha(was); r.setScissorTest(test);
  const c = make('canvas'), g = c.getContext('2d'); c.width = c.height = N; const d = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = (y * N + x) * 4, b = ((N - 1 - y) * N + x) * 4; d.data[a] = 58; d.data[a + 1] = 49; d.data[a + 2] = 112; d.data[a + 3] = px[b + 3]; } g.putImageData(d, 0, 0); rt.dispose(); ink.dispose(); return (shadows[id] = c.toDataURL());
}
export function showBook(game, ghosts = false) {
  const B = pages(), n = ++round, todo = [], L = ghosts ? GHOSTS : PEOPLE, tab = (text, to) => { const b = make('button', text, to === ghosts ? 'chosen' : ''); b.onclick = () => { sfx('menu'); showBook(game, to); }; return b; }; $('album-n').textContent = `${count(L)} of ${L.length}`; $('album-tabs').hidden = !progress.ghost && !game.ghosts && !count(GHOSTS); $('album-tabs').replaceChildren(tab('🧌 Everybody', false), tab('👻 Ghosts', true)); $('album-say').textContent = count(L) ? 'Tap a picture to read about it.' : ghosts ? 'Turn on ghost mode, and catch them with the camera!' : 'Look through your eyes 👁, face somebody, and press 📷';
  $('album-list').replaceChildren(...L.map(o => {
    const f = B[o.id], b = make('button', '', 'photo-card' + (f ? '' : ' none')), img = make('img'); img.alt = ''; b.dataset.who = o.id; if (f) img.src = f.p; else todo.push([o.of || o.id, img]);
    b.append(img, make('b', f ? o.name : '???'), make('small', f ? '⭐'.repeat(Math.max(1, Math.min(3, f.s || 1))) : where(o.of || o.id, game))); b.onclick = () => { sfx(f ? 'menu' : 'no'); if (f) one(o, f); }; return b;
  })); $('album-one').hidden = true; $('album-list').hidden = false;
  const next = () => { const t = todo.shift(); if (!t || n !== round || game.open !== 'album') return; const url = shadow(game, t[0]); if (url) t[1].src = url; else t[1].remove(); setTimeout(next, 8); }; setTimeout(next, 30);       // one at a time, so that the page is there at once
}
function one(o, f) {
  const img = make('img'); img.src = f.p; img.alt = o.name; const back = make('button', '📖 All of them', 'go'); back.onclick = () => { sfx('menu'); $('album-one').hidden = true; $('album-list').hidden = false; }; $('album-one').replaceChildren(img, make('h3', `${o.boss ? '👑 ' : ''}${o.name}`), make('p', o.fact), back); $('album-one').hidden = false; $('album-list').hidden = true;
}
