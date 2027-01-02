// ---------------------------------------------------------------------------
// words.js: the Spanish of the Spanish world: the words, saying them out loud, the questions, and what the game's own
// messages are in Spanish. It is only downloaded when it is wanted (spain.js brings it along).
// A message is written 'en español|in English'. The English is shown small, and only the first few times.
// ---------------------------------------------------------------------------
import { progress, keepProgress } from './extras.js';
import { ITEMS, UPGRADES, SPELLS, OUTFITS } from './config.js';
import { WEAPONS } from './parts.js';
import { VERBS, WHO, notes } from './frases.js';
import * as sound from './audio.js';
const { sfx } = sound;

// id: [Spanish, English, picture, group]. The wrong answers of a question come from the same group.
const L = (group, o) => Object.fromEntries(Object.entries(o).map(([id, [es, en, icon]]) => [id, { id, es, en, icon, group }]));
export const WORDS = {
  ...L('colour', { rojo: ['rojo', 'red', '🔴'], azul: ['azul', 'blue', '🔵'], amarillo: ['amarillo', 'yellow', '🟡'], verde: ['verde', 'green', '🟢'] }),
  ...L('number', { n1: ['uno', 'one', '1️⃣'], n2: ['dos', 'two', '2️⃣'], n3: ['tres', 'three', '3️⃣'], n4: ['cuatro', 'four', '4️⃣'], n5: ['cinco', 'five', '5️⃣'] }),
  ...L('way', { izquierda: ['izquierda', 'left', '⬅️'], derecha: ['derecha', 'right', '➡️'], arriba: ['arriba', 'up', '⬆️'], abajo: ['abajo', 'down', '⬇️'] }),
  ...L('party', { fiesta: ['la fiesta', 'the party', '🎉'], musica: ['la música', 'the music', '🎵'], caramelo: ['el caramelo', 'the sweet', '🍬'], globo: ['el globo', 'the balloon', '🎈'] }),
  ...L('food', { pan: ['el pan', 'the bread', '🍞'], queso: ['el queso', 'the cheese', '🧀'], manzana: ['la manzana', 'the apple', '🍎'], leche: ['la leche', 'the milk', '🥛'], pescado: ['el pescado', 'the fish', '🐟'], huevo: ['el huevo', 'the egg', '🥚'] }),
  ...L('animal', { perro: ['el perro', 'the dog', '🐶'], gato: ['el gato', 'the cat', '🐱'], pajaro: ['el pájaro', 'the bird', '🐦'], caballo: ['el caballo', 'the horse', '🐴'] }),
  ...L('polite', { hola: ['hola', 'hello', '👋'], adios: ['adiós', 'goodbye', '🚪'], gracias: ['gracias', 'thank you', '🙏'], si: ['sí', 'yes', '👍'], no: ['no', 'no', '👎'] }),
  ...L('kings', { rey: ['el rey', 'the king', '👑'], camello: ['el camello', 'the camel', '🐪'], estrella: ['la estrella', 'the star', '⭐'], regalo: ['el regalo', 'the present', '🎁'] }),
  ...L('more', { n6: ['seis', 'six', '6️⃣'], n7: ['siete', 'seven', '7️⃣'], n8: ['ocho', 'eight', '8️⃣'], n9: ['nueve', 'nine', '9️⃣'], n10: ['diez', 'ten', '🔟'] }),
  ...L('night', { uva: ['la uva', 'the grape', '🍇'], campana: ['la campana', 'the bell', '🔔'], reloj: ['el reloj', 'the clock', '⏰'], luna: ['la luna', 'the moon', '🌙'] }),
};
// Somebody asks, and you answer. The first answer is the right one.
export const TALK = [
  { ask: '¿Cómo te llamas?|What is your name?', say: [['Me llamo Pip', 'My name is Pip', '🧝'], ['Tengo cinco años', 'I am five years old', '5️⃣'], ['¡Adiós!', 'Goodbye!', '🚪']] },
  { ask: '¿Cuántos años tienes?|How old are you?', say: [['Tengo cinco años', 'I am five years old', '5️⃣'], ['Me llamo Pip', 'My name is Pip', '🧝'], ['Una manzana', 'An apple', '🍎']] },
  { ask: '¿Qué tal?|How are you?', say: [['Muy bien, gracias', 'Very well, thank you', '😀'], ['Un camello', 'A camel', '🐪'], ['Soy rojo', 'I am red', '🔴']] },
  { ask: '¿Te gusta la Navidad?|Do you like Christmas?', say: [['¡Sí, mucho!', 'Yes, very much!', '😍'], ['Me llamo Pip', 'My name is Pip', '🧝'], ['El queso', 'The cheese', '🧀']] },
  { ask: '¿Qué quieres?|What do you want?', say: [['Un regalo, por favor', 'A present, please', '🎁'], ['Muy bien, gracias', 'Very well, thank you', '😀'], ['Tengo cinco años', 'I am five years old', '5️⃣']] },
  { ask: '¿Dónde está la estrella?|Where is the star?', say: [['Está arriba', 'It is up there', '⬆️'], ['¡Hola!', 'Hello!', '👋'], ['Un perro, por favor', 'A dog, please', '🐶']] },
];
// What each of the five floors teaches.
export const LESSONS = [
  ['rojo', 'azul', 'amarillo', 'verde', 'n1', 'n2', 'n3', 'n4', 'n5'], ['izquierda', 'derecha', 'arriba', 'abajo', 'fiesta', 'musica', 'caramelo', 'globo'], ['pan', 'queso', 'manzana', 'leche', 'pescado', 'huevo', 'perro', 'gato', 'pajaro', 'caballo'],
  ['hola', 'adios', 'gracias', 'si', 'no', 'rey', 'camello', 'estrella', 'regalo'], ['n6', 'n7', 'n8', 'n9', 'n10', 'uva', 'campana', 'reloj', 'luna'],
];
export const COUNT = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'];

// ------------------------------------------------------------- out loud ---
// The iPad, the phone and most computers can speak Spanish by themselves. We choose a voice that lives on the device.
let voice = null; const synth = () => window.speechSynthesis;
export function findVoice(all) { const es = all.filter(v => /^es([-_]|$)/i.test(v.lang)), here = es.filter(v => v.localService), Q = here.length ? here : es; return Q.find(v => /^es[-_]ES/i.test(v.lang)) || Q[0] || null; }
export const canSpeak = () => { try { voice ??= findVoice(synth()?.getVoices?.() || []); } catch { voice = null; } return !!voice && !sound.muted; };
try { synth()?.getVoices?.(); } catch { /* no voices here */ }              // some browsers only start looking when they are asked
export function speak(text) { if (!canSpeak()) return false; try { const u = new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s¿?¡!,.]/gu, '')); u.voice = voice; u.lang = voice.lang; u.rate = 0.85; synth().cancel(); synth().speak(u); return true; } catch { return false; } }

// ------------------------------------------------------- what you know ---
const known = () => (progress.words ??= {});
export const knows = id => known()[id] || 0;
export function learn(game, id, n = 1) { const w = known(), v = Math.max(0, Math.min(9, (w[id] || 0) + n)); if (WORDS[id] && v !== w[id]) { w[id] = v; keepProgress(game); } }
export const learned = () => Object.keys(WORDS).filter(id => knows(id) >= 3);
// The English is shown until this has been on the screen a few times (once for each visit).
let shown = new Set(); export const newVisit = () => { shown = new Set(); };
export function fresh(en) { const told = (progress.told ??= {}), k = en.slice(0, 26); if (!shown.has(k)) { shown.add(k); told[k] = Math.min(9, (told[k] || 0) + 1); } return told[k] <= 3; }

// --------------------------------------------------- the game's own words ---
const N = {
  snowball: ['Bola de nieve mágica', '¡Tírala!'], heart: ['Corazón de Navidad', 'Te cura'], shield: ['Escudo estrella', 'Nada te hace daño'], bomb: ['Bomba de menta', 'La tiras y... ¡BUM!'], boomerang: ['Bumerán de caramelo', '¡Va y vuelve!'], treesword: ['Espada árbol', '¡Una espada gigante!'],
}, U = { heart: ['Corazón grande', 'Más vida'], sword: ['Bastón afilado', 'Pegas más fuerte'], magic: ['Poder mágico', 'Objetos más fuertes'], quick: ['Rápido, rápido', 'Los objetos vuelven antes'], tough: ['Elfo duro', 'Te hacen menos daño'], mana: ['Mucha magia', 'Más maná'], friend: ['Amigo de nieve', '¡Tira bolas de nieve!'] },
S = { missile: ['Misil mágico', 'Busca al malo más cercano'], ice: ['Anillo de hielo', 'Congela a todos'], sleep: ['Canción de cuna', 'Se duermen'], fire: ['Bola de fuego', 'Vuela y... ¡BUM!'], bolt: ['Rayo', 'Salta de malo en malo'], time: ['Parar el tiempo', 'Nadie se mueve'], giant: ['Mascota gigante', '¡Es ENORME!'] },
W = { sword: 'Espada', hammer: 'Martillo', spear: 'Lanza', dagger: 'Daguita', pan: 'Sartén', wand: 'Varita mágica', boomerang: 'Bumerán', scythe: 'Guadaña', staff: 'Bastón mágico', gravy: 'Lanzasalsas' },
O = { plain: 'Aventurero', explorer: 'Explorador', master: 'Maestro elfo', reindeer: 'Reno', snowman: 'Muñeco de nieve', ginger: 'Galleta de jengibre', guardian: 'Guardián', toy: 'Soldadito', pirate: 'Pirata', clock: 'Elfo de reloj', frost: 'Rey del hielo', dragon: 'Dragón', unicorn: 'Unicornio', lantern: 'Farolero', mushroom: 'Seta', bramble: 'Zarza', moth: 'Polilla', owl: 'Búho', krampus: 'Krampus', robot: 'Robot', sock: 'Calcetín', jet: 'Botas cohete', arcade: 'Récord', glitch: 'Glitch', king: 'Rey Mago', sombrero: 'Sombrero', flame: 'Fuego', blizzard: 'Ventisca', tornado: 'Tornado', storm: 'Rayo', ghost: 'Fantasma', firenado: 'Tornado de fuego', snowstorm: 'Tormenta de nieve', blueflame: 'Llama azul fantasma', santa: 'Papá Noel', gold: 'Estrella dorada', chef: 'Chef', stinky: 'Col apestosa', blanket: 'Cerdito con manta', pudding: 'Pudin de Navidad', fighter: 'Guerrero', wizard: 'Mago', cleric: 'Clérigo', rogue: 'Pícaro', master20: 'Capa del maestro', double: 'Por dos', roller: 'Gran apostador', infinity: 'Infinito' };
const DICT = {
  'Hooray! Room clear!': '¡Bien! ¡Sala libre!', 'You did it!': '¡Lo has hecho!', Open: 'Abrir', Unlock: 'Abrir', Locked: 'Cerrado', 'Next floor': 'Siguiente piso', 'Level up!': '¡Subes de nivel!', Wardrobe: 'Armario', 'Not now! Clear the room first.': 'Ahora no. Primero, los malos.', 'No time to change now!': '¡Ahora no hay tiempo!',
  'No special item yet. Look in chests!': 'No tienes objeto. ¡Mira en los cofres!', 'You have not learned a snowman friend yet.': 'Todavía no tienes amigo de nieve.', 'You need a pet for this spell!': '¡Necesitas una mascota!', 'Oof! Have a little rest...': '¡Uf! Descansa un poco...', '⏳ Time stands still! Quick!': '⏳ ¡El tiempo se para! ¡Rápido!', 'Getting up...': 'Me levanto...', 'Help is here!': '¡Ya llega la ayuda!', 'It was a trick! Look out!': '¡Es una trampa! ¡Cuidado!',
  '🎁 Open the chest, then go through the arch': '🎁 Abre el cofre y pasa por el arco', '⛄ Your snowman friend throws harder!': '⛄ ¡Tu amigo de nieve tira más fuerte!', '💪 You are strong now, so the baddies have been training too! They give you more stars.': '💪 Eres fuerte. ¡Los malos también! Dan más estrellas.', 'Back to the view from above.': 'Miras desde arriba.', 'A dark, dark night! Your elf glows.': '¡Qué noche tan oscura!',
  'Tap one!': '¡Toca uno!', choose: 'elegir', 'take it': 'tomar', close: 'cerrar', 'Blocked!': '¡Parado!', 'Whoosh!': '¡Fiu!', 'Critical!': '¡Zas!', 'Miss!': '¡Fallo!', 'Frozen!': '¡Hielo!', 'Yum!': '¡Ñam!',
};
const by = {}; for (const [from, to] of [[ITEMS, N], [UPGRADES, U], [SPELLS, S]]) for (const [id, o] of Object.entries(from)) if (to[id]) { by[o.name] = to[id][0]; by[o.text] = to[id][1]; }
for (const [id, o] of Object.entries(WEAPONS)) if (W[id]) by[o.name] = W[id]; for (const [id, o] of Object.entries(OUTFITS)) if (O[id]) by[o.name] = O[id];
const one = t => DICT[t] || by[t] || t, RULES = [
  [/^(.+) is beaten!$/, m => `¡${m[1]} ha perdido!`], [/^\+(\d+) stars?( each)?$/, m => `+${m[1]} estrellas${m[2] ? ' cada uno' : ''}`], [/^🚪 Find (.+)!$/, m => `🚪 ¡Busca a ${m[1]}!`], [/^Take (.+)$/, m => `Tomar: ${one(m[1])}`], [/^Stroke (.+)$/, m => `Acariciar a ${m[1]}`], [/^Hold to help (.+)$/, m => `Ayuda a ${m[1]}`],
  [/^(.+) can help you up!$/, m => `¡${m[1]} te puede ayudar!`], [/^Helping (.+)\.\.\.$/, m => `Ayudas a ${m[1]}...`], [/^(.+) needs a hug!.*$/, m => `¡${m[1]} necesita un abrazo!`], [/^(.+) is choosing\.\.\.$/, m => `${m[1]} está eligiendo...`], [/^Waiting for (.+)\.\.\.$/, m => `Esperamos a ${m[1]}...`], [/^(.+) is now level (\d+)\. Pick one!$/, m => `${m[1]} ya es nivel ${m[2]}. ¡Elige una carta!`],
  [/^What will (.+) wear( and carry)?\?$/, m => `¿Qué se pone ${m[1]}?`], [/^You are looking through (.+)'s eyes!.*$/, m => `¡Miras con los ojos de ${m[1]}!`], [/^⏱️ This floor took (.+?)\. .*$/, m => `⏱️ Tiempo: ${m[1]}`], [/^⏱️ (.+)! A new best time!$/, m => `⏱️ ¡${m[1]}! ¡Tu mejor tiempo!`], [/^⏱️ (.+?)\. Your best is (.+)\.$/, m => `⏱️ ${m[1]}. Tu mejor tiempo es ${m[2]}.`],
  [/^(.+) is having a nap at home\.$/, m => `${m[1]} duerme en casa.`], [/^(.+) is back!$/, m => `¡${m[1]} está aquí!`], [/^(\S+) (.+)! Press (.+?)\. (.+)$/, m => `${m[1]} ¡${one(m[2])}! Pulsa ${m[3]}. ${one(m[4])}`], [/^(\S+) New spell: (.+?)! .*$/, m => `${m[1]} Magia nueva: ¡${one(m[2])}!`], [/^(\S+) (.+?)! (.+?)(\. The wardrobe.*)?$/, m => (by[m[2]] ? `${m[1]} ¡${by[m[2]]}!${by[m[3]] ? ' ' + by[m[3]] : ''}` : null)],
];
// Gives 'español|English', or what it got if we do not know it.
export function toSpanish(t) { if (!t || t.includes('|')) return t; const w = DICT[t] || by[t]; if (w) return `${w}|${t}`; for (const [r, fn] of RULES) { const m = t.match(r), s = m && fn(m); if (s) return `${s}|${t}`; } return t; }

// ------------------------------------------------------------ questions ---
const shuffle = a => a.map(q => [Math.random(), q]).sort((x, y) => x[0] - y[0]).map(q => q[1]);
export const someOf = (ids, n) => shuffle([...ids]).sort((a, b) => Math.min(4, knows(a)) - Math.min(4, knows(b))).slice(0, n);     // the ones you know least come first
const hint = w => `${w.icon} ${w.es}`;
// Asks about each word. First you hear and read it, and find the picture. When you are better, you find the word. A wrong
// answer never hurts: you see what it was, and there is one card less.
export function quiz(game, p, ids, done, quit = () => {}) {
  const ask = (k, not = []) => {
    if (k === ids.length) { done(); return; }
    const w = WORDS[ids[k]], n = knows(w.id), kin = Object.values(WORDS).filter(q => q.group === w.group && q !== w && !not.includes(q.id)), more = kin.length + not.length < 2 ? Object.values(WORDS).filter(q => q.group !== w.group) : [], cards = shuffle([w, ...shuffle([...kin, ...more]).slice(0, 3 - Math.min(2, not.length))]), hear = n >= 4 && k % 2 === 1 && canSpeak(), read = !hear && n >= 2;
    if (!read) speak(w.es);
    game.hud.choose(p.i, { title: read ? w.icon : hear ? '🔊' : w.es, sub: read ? '¿Cómo se dice?|How do you say it?' : hear ? '¿Qué oyes?|What do you hear?' : '¿Qué es?|What is it?', cards: cards.map(q => ({ id: q.id, ok: q === w, icon: read ? '' : q.icon, name: read ? q.es : '', text: '' })), at: -1, slow: true, onMark: c => { if (read) speak(WORDS[c.id].es); }, onClose: quit, onPick: c => {
      if (c.id === w.id) { sfx('solve'); learn(game, w.id); game.hud.toast(p.i, `¡Muy bien! ${hint(w)}|Very good! ${w.en}`, 2.2); if (read) speak(w.es); ask(k + 1); } else { sfx('no'); learn(game, w.id, -1); const q = WORDS[c.id]; game.hud.toast(p.i, `¡Casi! Eso es ${hint(q)}. Busca: ${w.es}|Nearly! That is ${q.en}. Look for: ${w.en}`, 4); ask(k, [...not, c.id]); }
    } });
  }; ask(0);
}
// Somebody asks you something, and you choose what to say.
export function chat(game, p, talk, done, quit = () => {}) {
  const me = t => t.replace('Pip', p.name), ask = not => { speak(talk.ask.split('|')[0]); game.hud.choose(p.i, { title: talk.ask.split('|')[0], sub: fresh(talk.ask) ? talk.ask.split('|')[1] : '¿Qué dices?|What do you say?', cards: shuffle(talk.say.filter((_, i) => !not.includes(i)).map((s, i) => ({ id: talk.say.indexOf(s), ok: s === talk.say[0], icon: s[2], name: me(s[0]), text: not.length ? me(s[1]) : '' }))), at: -1, slow: true, onMark: c => speak(me(talk.say[c.id][0])), onClose: quit, onPick: c => {
    const s = talk.say[c.id]; if (c.id === 0) { sfx('solve'); done(); } else { sfx('no'); game.hud.toast(p.i, `¡Ja, ja! «${me(s[0])}» no es la respuesta.|That means "${me(s[1])}". Try again!`, 4); ask([...not, c.id]); }
  } }); }; ask([]);
}
// The lesson: a card for every word. Press one to hear it.
export function lesson(game, p, floor, done) {
  const ids = LESSONS[floor], open = at => game.hud.choose(p.i, { title: '🫏 ¡Vamos a aprender!', sub: 'Elige una palabra y escucha.|Pick a word, and listen.', cards: [...ids.map(id => ({ id, icon: WORDS[id].icon, name: WORDS[id].es, text: WORDS[id].en })), { id: '', icon: '✅', name: '¡Vale!', text: "I'm ready!" }], at, slow: true, onMark: c => { if (c.id) speak(WORDS[c.id].es); }, onClose: done, onPick: c => { if (!c.id) { sfx('solve'); done(); return; } if (!knows(c.id)) learn(game, c.id); speak(WORDS[c.id].es); open(ids.indexOf(c.id) + 1); } }); open(0);
}

// ------------------------------------------------------ your word book ---
// Every word, with how well you know it. Tap one to hear it. It is on the title page once you have found the flag.
export function showWords(game) {
  const $ = id => document.getElementById(id), n = learned().length, all = Object.values(WORDS); $('words-n').textContent = `${n} / ${all.length}`; $('words-say').textContent = canSpeak() ? 'Tap a word to hear it. The stars show how well you know it.' : 'The stars show how well you know it. (This browser has no Spanish voice, so it cannot say the words.)';
  $('words-list').replaceChildren(...all.map(w => { const b = document.createElement('button'), k = knows(w.id), put = (tag, t) => { b.append(Object.assign(document.createElement(tag), { textContent: t })); }; b.className = 'word' + (k >= 3 ? ' got' : ''); b.dataset.word = w.id; put('span', w.icon); put('b', w.es); put('small', w.en); put('i', '★'.repeat(Math.min(3, k)) + '☆'.repeat(3 - Math.min(3, k))); b.onclick = () => { sfx('menu'); speak(w.es); }; return b; }));
  // Then the verbs, and what you know about the thief.
  for (const v of Object.values(VERBS)) { const b = document.createElement('button'); b.className = 'word verb'; b.innerHTML = `<b>${v.es[0]}</b><small>${v.name}</small>` + v.es.map((q, i) => `<small>${WHO[i][0]} <strong>${q}</strong></small>`).join(''); b.onclick = () => { sfx('menu'); speak(v.es.map((q, i) => `${WHO[i][0].split(' ')[0]} ${q}`).join(', ')); }; $('words-list').append(b); }
  const c = progress.caso; $('words-case').textContent = c?.got && !c.solved ? '🔍 El ladrón: ' + notes(c, c.got).join(' ') : ''; $('words-case').hidden = !$('words-case').textContent;
}
