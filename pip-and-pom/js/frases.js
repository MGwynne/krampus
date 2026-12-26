// ---------------------------------------------------------------------------
// frases.js: whole sentences in Spanish: fill in the word that is missing, put the words in order, and choose the right
// verb. Also the mystery that runs through the five floors: who stole the Christmas Star? A wrong answer never hurts.
// It says why it is wrong, and that card goes away. It is only downloaded with the Spanish world (see spain.js).
// ---------------------------------------------------------------------------
import { progress, keepProgress } from './extras.js';
import { speak } from './words.js';
import { sfx } from './audio.js';
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, pick = a => a[Math.floor(Math.random() * a.length)];

// ------------------------------------------------------------------- verbs ---
// Who does it: I, you, he or she, we, they. Every verb has a word for each.
export const WHO = [['yo', 'I', '🙋'], ['tú', 'you', '👉'], ['él / ella', 'he / she', '👧'], ['nosotros', 'we', '🧑‍🤝‍🧑'], ['ellos', 'they', '👥']];
const V = (name, es, en) => ({ name, es: es.split(' '), en: en.split(', ') }), now = (a, b) => `${a}, ${a}, ${b}, ${a}, ${a}`, then = a => now(a, a);
export const VERBS = {
  ser: V('to be', 'soy eres es somos son', 'am, are, is, are, are'), estar: V('to be somewhere', 'estoy estás está estamos están', 'am, are, is, are, are'), ir: V('to go', 'voy vas va vamos van', 'am going, are going, is going, are going, are going'),
  tener: V('to have', 'tengo tienes tiene tenemos tienen', now('have', 'has')), querer: V('to want', 'quiero quieres quiere queremos quieren', now('want', 'wants')), comer: V('to eat', 'como comes come comemos comen', now('eat', 'eats')), beber: V('to drink', 'bebo bebes bebe bebemos beben', now('drink', 'drinks')),
  hablar: V('to talk', 'hablo hablas habla hablamos hablan', now('talk', 'talks')), bailar: V('to dance', 'bailo bailas baila bailamos bailan', now('dance', 'dances')), llevar: V('to wear', 'llevo llevas lleva llevamos llevan', now('wear', 'wears')),
  comio: V('to eat, yesterday', 'comí comiste comió comimos comieron', then('ate')), robo: V('to steal, yesterday', 'robé robaste robó robamos robaron', then('stole')),
};
// The verb the little donkey shows you on each floor.
export const LEARN = ['ser', 'ir', 'comer', 'tener', 'comio'];

// --------------------------------------------------------------- sentences ---
// The right verb, but which form? The wrong ones belong to somebody else.
const form = (v, who, t, en) => ({ t, en, ok: VERBS[v].es[who], no: VERBS[v].es.filter((_, i) => i !== who), why: w => { const i = VERBS[v].es.indexOf(w); return `«${w}» es para «${WHO[i][0]}». Aquí es «${WHO[who][0]}».|"${w}" goes with "${WHO[i][1]}". Here it is "${WHO[who][1]}".`; } });
// The right form, but which verb? The wrong ones mean something else.
const verb = (v, who, t, en, not) => ({ t, en, ok: VERBS[v].es[who], no: not.map(q => VERBS[q].es[who]), why: w => `«${w}» es otro verbo.|"${w}" means "${VERBS[not.find(q => VERBS[q].es[who] === w)].en[who]}".` });
const word = (ok, no, t, en, why) => ({ t, en, ok, no, why: () => why });
export const FILL = [
  [form('ser', 0, 'Yo ___ un elfo.', 'I am an elf.'), form('ser', 1, 'Tú ___ mi amigo.', 'You are my friend.'), form('ser', 2, 'La estrella ___ amarilla.', 'The star is yellow.'), form('ser', 3, 'Nosotros ___ elfos.', 'We are elves.'), form('ser', 4, 'Las estrellas ___ rojas.', 'The stars are red.'),
    word('roja', ['rojo', 'rojas'], 'La estrella es ___.', 'The star is red.', 'Una estrella, con «la»: termina en -a.|One star, and it is a "la" word, so it ends in -a.'), word('azules', ['azul'], 'Quiero dos estrellas ___.', 'I want two blue stars.', 'Son dos: termina en -es.|There are two, so it ends in -es.')],
  [form('ir', 0, 'Yo ___ a la fiesta.', 'I am going to the party.'), form('ir', 1, '¿Tú ___ a la fiesta?', 'Are you going to the party?'), form('ir', 2, 'Lola ___ a la izquierda.', 'Lola is going left.'), form('ir', 3, 'Nosotros ___ a la derecha.', 'We are going right.'), form('ir', 4, 'Los elfos ___ a la fiesta.', 'The elves are going to the party.'),
    verb('bailar', 2, 'Lola ___ con la música.', 'Lola dances to the music.', ['comer', 'beber']), verb('comer', 0, 'Yo ___ un caramelo.', 'I eat a sweet.', ['bailar', 'hablar'])],
  [form('comer', 0, 'Yo ___ una manzana.', 'I eat an apple.'), form('comer', 2, 'El gato ___ pescado.', 'The cat eats fish.'), form('comer', 4, 'Los perros ___ pan.', 'The dogs eat bread.'), form('querer', 1, '¿Tú ___ leche?', 'Do you want milk?'), form('querer', 2, 'El tió ___ queso.', 'The log wants cheese.'),
    verb('beber', 2, 'El gato ___ leche.', 'The cat drinks milk.', ['comer', 'hablar']), verb('comer', 2, 'El caballo ___ una manzana.', 'The horse eats an apple.', ['beber', 'bailar']), word('El', ['La', 'Los'], '___ pájaro come pan.', 'The bird eats bread.', 'Es un pájaro: «el».|One bird, and it is an "el" word.')],
  [form('tener', 0, 'Yo ___ un regalo.', 'I have a present.'), form('tener', 1, '¿Tú ___ un perro?', 'Do you have a dog?'), form('tener', 2, 'El camello ___ una estrella.', 'The camel has a star.'), form('tener', 3, 'Nosotros ___ tres regalos.', 'We have three presents.'), form('tener', 4, 'Los reyes ___ tres camellos.', 'The kings have three camels.'),
    word('Tengo', ['Soy', 'Como'], '___ cinco años.', 'I am five years old.', 'En español, los años se tienen.|In Spanish you do not say "I am" five, you say "I have" five years.'), word('llamo', ['llamas', 'llama'], 'Me ___ Pip.', 'My name is Pip.', '«Me» soy yo: termina en -o.|"Me" is about me, so the verb ends in -o.')],
  [form('comio', 0, 'Ayer yo ___ doce uvas.', 'Yesterday I ate twelve grapes.'), form('comio', 2, 'Ayer Pepe ___ queso.', 'Yesterday Pepe ate cheese.'), form('comio', 3, 'Ayer nosotros ___ uvas.', 'Yesterday we ate grapes.'), form('robo', 2, 'Alguien ___ la estrella.', 'Somebody stole the star.'), form('estar', 4, 'Las campanas ___ arriba.', 'The bells are up there.'),
    word('comió', ['come', 'comen'], 'Ayer Rosa ___ pan.', 'Yesterday Rosa ate bread.', '«Ayer» ya pasó.|"Ayer" is yesterday. It has happened already.'), word('está', ['es', 'son'], 'La luna ___ arriba.', 'The moon is up there.', '«Está» dice dónde.|To say where something is, you need "está".')],
];
// Put the words in order. The last thing in each is a word that does not belong.
export const BUILD = [
  [['Quiero tres estrellas rojas', 'I want three red stars', 'rojo'], ['La estrella es azul', 'The star is blue', 'soy'], ['Yo soy un elfo', 'I am an elf', 'es'], ['Tú eres mi amigo', 'You are my friend', 'soy']],
  [['Yo voy a la fiesta', 'I am going to the party', 'va'], ['Lola va a la izquierda', 'Lola is going left', 'voy'], ['Nosotros bailamos en la fiesta', 'We dance at the party', 'bailo'], ['El globo está arriba', 'The balloon is up there', 'son']],
  [['El gato come pescado', 'The cat eats fish', 'como'], ['El caballo quiere una manzana', 'The horse wants an apple', 'quiero'], ['Los perros comen pan', 'The dogs eat bread', 'come'], ['Yo no quiero queso', 'I do not want cheese', 'quieres']],
  [['Los reyes tienen tres camellos', 'The kings have three camels', 'tengo'], ['Mi camello es muy grande', 'My camel is very big', 'soy'], ['Yo no tengo un camello', 'I do not have a camel', 'tiene'], ['Tú tienes un regalo', 'You have a present', 'tengo']],
  [['Ayer yo comí doce uvas', 'Yesterday I ate twelve grapes', 'comió'], ['Alguien robó la estrella', 'Somebody stole the star', 'robé'], ['El reloj está en el palacio', 'The clock is in the palace', 'son'], ['Ayer Lola comió queso', 'Yesterday Lola ate cheese', 'como']],
];
// A few at random, but not the ones you have just had.
const lately = []; export const fresher = (list, n = 1) => { const at = q => lately.lastIndexOf(q), out = shuffle([...list]).sort((a, b) => at(a) - at(b)).slice(0, n); lately.push(...out); while (lately.length > 24) lately.shift(); return out; };

// "Yo ___ un elfo." What is missing?
export function fill(game, p, f, done, quit = () => {}, quiet = false) {
  const me = t => t.replace('Pip', p.name), whole = me(f.t.replace('___', f.ok)), no = shuffle([...f.no]).slice(0, 2), all = shuffle([f.ok, ...no]), ask = gone => game.hud.choose(p.i, { title: me(f.t), sub: me(f.en), at: -1, slow: true, onClose: quit, cards: all.filter(w => !gone.includes(w)).map(w => ({ id: w, ok: w === f.ok, icon: '', name: w, text: '' })), onMark: c => speak(c.id), onPick: c => {
    if (c.id === f.ok) { sfx('solve'); speak(whole); if (!quiet) game.hud.toast(p.i, `✅ ${whole}|${me(f.en)}`, 3.2); done(); } else { sfx('no'); game.hud.toast(p.i, f.why(c.id), 6); ask([...gone, c.id]); }
  } }); ask([]);
}
// The words are all mixed up. The first one is there already.
export function build(game, p, [es, en, extra], done, quit = () => {}) {
  const words = es.split(' '), left = shuffle([...words.slice(1).map((w, i) => ({ w, n: i + 1 })), { w: extra, n: 0 }]), ask = (k, slips) => {
    if (k === words.length) { sfx('solve'); speak(es); game.hud.toast(p.i, `✅ ${es}.|${en}.`, 3.4); done(); return; }
    game.hud.choose(p.i, { title: words.slice(0, k).join(' ') + ' ___', sub: `${en}.`, talk: true, onClose: quit, cards: left.map(q => ({ id: q, ok: q.w === words[k], icon: '', name: q.w, text: '' })), onPick: c => {
      const q = c.id; speak(q.w); if (q.w === words[k]) { sfx('good'); left.splice(left.indexOf(q), 1); ask(k + 1, 0); return; }
      sfx('no'); if (!q.n) { left.splice(left.indexOf(q), 1); game.hud.toast(p.i, `«${q.w}» no va en esta frase.|"${q.w}" does not belong in this sentence.`, 4.5); } else game.hud.toast(p.i, slips ? `Ahora busca: «${words[k]}».|Now look for "${words[k]}".` : `Todavía no. «${q.w}» va después.|Not yet. "${q.w}" comes later.`, 4.5); ask(k, slips + 1);
    } });
  }; ask(1, 0);
}
// One of each for a floor, but never the same sentence twice.
export function pair(floor) { const [f] = fresher(FILL[floor]); return [f, ...fresher(BUILD[floor].filter(q => `${q[1]}.` !== f.en))]; }
// Some sentences, one after another. Each is { fill } or { build }.
export function sentences(game, p, list, done, quit) { const [f, ...rest] = list; if (!f) { done(); return; } (Array.isArray(f) ? build : fill)(game, p, f, () => sentences(game, p, rest, done, quit), quit); }
// The donkey's second page: one verb, and who it goes with.
export function table(game, p, floor, done) {
  const v = VERBS[LEARN[floor]], say = i => `${WHO[i][0].split(' ')[0]} ${v.es[i]}`, open = at => game.hud.choose(p.i, { title: `🫏 ${say(0)}, ${say(1)}...`, sub: `El verbo cambia: ¿quién es?|"${v.name}". The verb changes with who does it.`, at, slow: true, onClose: done, onMark: c => { if (c.id !== '') speak(say(c.id)); }, cards: [...WHO.map(([es, en, icon], i) => ({ id: i, icon, name: `${es} ${v.es[i]}`, text: `${en} ${v.en[i]}` })), { id: '', icon: '✅', name: '¡Vale!', text: "I'm ready!" }], onPick: c => { if (c.id === '') { sfx('solve'); done(); return; } speak(say(c.id)); open(c.id + 1); } }); open(0);
}

// ------------------------------------------------------------- the mystery ---
// Who stole the Christmas Star? Every floor has one clue. Six people might have done it, and it is somebody else each time.
// They are not all equally different on purpose: this way there are enough clues for every thief (the tests check that).
export const PEOPLE = [
  { id: 'paca', name: 'Paca', icon: '👵', hat: 'rojo', pet: 'gato', food: 'pescado', specs: true }, { id: 'manolo', name: 'Manolo', icon: '🧔', hat: 'rojo', pet: 'perro', food: 'pan', specs: true },
  { id: 'lola', name: 'Lola', icon: '👩', hat: 'verde', pet: 'perro', food: 'queso', specs: true }, { id: 'curro', name: 'Curro', icon: '👦', hat: 'verde', pet: 'perro', food: 'pescado', specs: false },
  { id: 'rosa', name: 'Rosa', icon: '👧', hat: 'azul', pet: 'perro', food: 'pescado', specs: true }, { id: 'pepe', name: 'Pepe', icon: '👴', hat: 'verde', pet: 'pájaro', food: 'pescado', specs: true },
];
const EN = { rojo: 'red', azul: 'blue', verde: 'green', gato: 'cat', perro: 'dog', 'pájaro': 'bird', queso: 'cheese', pan: 'bread', pescado: 'fish' }, ICON = { rojo: '🔴', azul: '🔵', verde: '🟢', gato: '🐱', perro: '🐶', 'pájaro': '🐦', queso: '🧀', pan: '🍞', pescado: '🐟' };
// One thing about somebody: "Paca lleva un sombrero rojo". What = [verb, Spanish, English], for yes and for no.
const FACT = {
  hat: (v, yes) => ['llevar', yes ? `un sombrero ${v}` : `sombrero ${v}`, `a ${EN[v]} hat`], pet: (v, yes) => ['tener', yes ? `un ${v}` : v, `a ${EN[v]}`],
  food: v => ['comer', v, EN[v]], specs: () => ['llevar', 'gafas', 'glasses'],
};
const fits = (s, c) => (s[c.k] === c.v) === c.yes, DO = { llevar: 'wear', tener: 'have', comer: 'eat' };
// A clue as a sentence with a hole in it. On the first two floors you choose the verb, later on its form.
export function clue(c, floor) {
  const [v, es, en] = FACT[c.k](c.v, c.yes), no = c.yes ? '' : c.k === 'food' ? 'nunca ' : 'no ', t = `El ladrón ${no}___ ${es}.`, e = `The thief ${c.yes ? VERBS[v].en[2] : (c.k === 'food' ? 'never ' + VERBS[v].en[2] : 'does not ' + DO[v])} ${en}.`;
  return floor < 2 ? verb(v, 2, t, e, v === 'comer' ? ['llevar', 'hablar'] : ['comer', 'hablar']) : form(v, 2, t, e);
}
const about = (s, k) => { const v = k === 'specs' ? 'gafas' : s[k], yes = k !== 'specs' || s.specs, [q, es, en] = FACT[k](v, true); return `${s.name} ${yes ? '' : 'no '}${VERBS[q].es[2]} ${es} ${k === 'specs' ? '👓' : ICON[v]}.|${s.name} ${yes ? VERBS[q].en[2] : 'does not ' + DO[q]} ${en}.`; };
export const describe = s => `Lleva un sombrero ${s.hat}${s.specs ? ' y gafas' : ''}. Tiene un ${s.pet}. Come ${s.food}.`;
// Four clues that each leave fewer people, and a fifth that leaves only one.
export function newCase() {
  const all = []; for (const k of ['hat', 'pet', 'food']) for (const v of new Set(PEOPLE.map(s => s[k]))) for (const yes of [true, false]) all.push({ k, v, yes }); for (const yes of [true, false]) all.push({ k: 'specs', v: true, yes });
  const who = pick(PEOPLE), dig = (left, clues) => { if (clues.length === 5) return left.length === 1 ? clues : null; for (const c of shuffle(all.filter(q => fits(who, q)))) { const now = left.filter(s => fits(s, c)); if (now.length < left.length && (clues.length === 4 || now.length > 1)) { const r = dig(now, [...clues, c]); if (r) return r; } } return null; };
  return { who: who.id, clues: dig(PEOPLE, []), got: 0, solved: false };
}
// The case you are working on. When it is solved, the next visit has a new one.
export function theCase(game, floor) { const c = progress.caso; if (!c?.clues || !PEOPLE.some(s => s.id === c.who) || (c.solved && floor < 4)) { progress.caso = newCase(); keepProgress(game); } return progress.caso; }
export const suspects = (c, n) => PEOPLE.filter(s => c.clues.slice(0, n).every(q => fits(s, q)));
const full = (c, floor) => { const f = clue(c, floor); return f.t.replace('___', f.ok); };
export const notes = (c, n) => c.clues.slice(0, n).map((q, i) => full(q, i));
const card = s => ({ id: s.id, icon: s.icon, name: s.name, text: describe(s) });
// First the clue has a word missing. Then: who can it not be? On the last floor: who did it?
export function investigate(game, p, floor, done, quit = () => {}) {
  const c = theCase(game, floor), q = c.clues[floor], f = clue(q, floor), line = f.t.replace('___', f.ok), before = suspects(c, floor), got = () => { c.got = Math.max(c.got, floor + 1); keepProgress(game); };
  const rule = maybe => {
    const left = suspects(c, floor + 1); if (!before.some(s => !left.includes(s) && !maybe.includes(s))) { got(); game.hud.toast(p.i, `🔍 Quedan ${left.length === 2 ? 'dos' : left.length === 3 ? 'tres' : left.length === 4 ? 'cuatro' : 'cinco'} sospechosos.|${left.length} people could still be the thief.`, 4); done(); return; }
    game.hud.choose(p.i, { title: '¿Quién NO es el ladrón?|Who is NOT the thief?', sub: `🔍 ${line}|${f.en}`, talk: true, onClose: quit, cards: before.filter(s => !maybe.includes(s)).map(s => ({ ...card(s), ok: !left.includes(s) })), onPick: k => { const s = PEOPLE.find(o => o.id === k.id), out = !left.includes(s), [es, en] = about(s, q.k).split('|'); sfx(out ? 'good' : 'no'); speak(es); game.hud.toast(p.i, out ? `❌ ¡No es ${s.name}! ${es}|It is not ${s.name}! ${en}` : `🤔 ${es} ¡Puede ser!|${en} It could be ${s.name}!`, 5); rule([...maybe, s]); } });
  }, blame = not => game.hud.choose(p.i, { title: '¿Quién robó la estrella?|Who stole the star?', sub: `🔍 ${notes(c, 5).join(' ')}`, talk: true, onClose: quit, cards: before.filter(s => !not.includes(s)).map(s => ({ ...card(s), ok: s.id === c.who })), onPick: k => {
    const s = PEOPLE.find(o => o.id === k.id); if (s.id !== c.who) { const [es, en] = about(s, q.k).split('|'); sfx('no'); speak(es); game.hud.toast(p.i, `¡No! ${line} ${es}|No! ${f.en} ${en}`, 6); blame([...not, s]); return; }
    sfx('intro'); fill(game, p, { ...form('robo', 0, `${s.icon} ¡Sí! Yo ___ la estrella.`, `Yes! I stole the star. (says ${s.name})`) }, () => { got(); c.solved = true; keepProgress(game); game.hud.toastAll(`${s.icon} ¡Lo siento! La estrella está con Doña Medianoche.|I am sorry! Doña Medianoche has got the star.`, 6); done(); }, quit);
  } });
  fill(game, p, f, () => (floor === 4 ? blame([]) : rule([])), quit, true);
}
