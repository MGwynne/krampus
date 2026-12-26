// ---------------------------------------------------------------------------
// coder.js: the blocks on the screen.
//   codePage   the "Code" page in the Workshop, where you put blocks together by tapping
//   LiveCode   during a game: shows the blocks, and lights up the one that is running. Off until you press 🧩.
// ---------------------------------------------------------------------------
import { BLOCKS, COMPARE, HAS, SPELL, MODES, MOST_MINE, MOST_VARS, PARTS, READY, SAVED, SEE, SUMS, blockName, canAdd, choices, cleanCode, cleanList, cleanMine, cleanVars, fill, isAsk, newBlock, nowCode, palette } from './brain.js';
import { CHALLENGES, HELP } from './help.js';
import { toScript } from './script.js';
import { sfx } from './audio.js';

const make = (tag, cls = '', text = '') => { const e = document.createElement(tag); e.className = cls; e.textContent = text; return e; };
const copy = o => JSON.parse(JSON.stringify(o));
const nameOf = b => { const o = BLOCKS[b]; return `${o.icon} ${o.text.map(t => (o.of?.[t] ? '...' : t)).join(' ')}${o.or ? ', otherwise ...' : ''}`; };
// The palette, one drawer at a time. The last five are only there after you press 🧪 Advanced.
const DRAWERS = { big: ['⭐', 'Big'], move: ['👟', 'Move'], fight: ['⚔️', 'Do'], control: ['❓', 'If'], mine: ['🧱', 'Mine'], number: ['🔢', 'Numbers', true], loop: ['🔁', 'Loops', true], mode: ['🎭', 'Modes', true], extra: ['🎇', 'Extras', true] };
const drawerOf = b => { const o = BLOCKS[b]; return o.box || (['fetch', 'explore'].includes(b) ? 'big' : o.kind === 'hat' ? 'control' : o.kind); };

// ------------------------------------------------ the white part of a block ---
// "at" says where it is: o[key]. A number can hold a sum, and a question can hold two more questions, so slots go inside slots.
function slot(o, key, of, ctx) {
  const { who, tap } = ctx, v = o[key], on = tap?.at.pill?.q === o && tap.at.pill.t === key, open = () => tap.pill(ctx.list, ctx.i, ctx.deep, on ? null : { q: o, t: key }), pill = (text, fn = open) => { const p = make(tap ? 'button' : 'b', 'pill', text); if (tap) p.onclick = e => { e.stopPropagation(); fn(); }; return p; };
  if (on) ctx.open = chooser(o, key, of, ctx); const inner = (a, how = of) => slot(v, a, how, ctx), next = (L, k) => pill(L[v[k]].text || L[v[k]], () => { const K = Object.keys(L); v[k] = K[(K.indexOf(v[k]) + 1) % K.length]; tap.changed(); }), group = (...parts) => { const g = make('span', 'expr'); g.append(...parts); if (tap) g.append(pill('▾')); return g; };
  if (of === 'text') return pill(v);
  if (of.num) {
    if (typeof v !== 'object') return pill(String(v)); if (v.n === 'var') return pill(`📦 ${who.vars?.find(q => q.id === v.k)?.name ?? '?'}`); if (v.n === 'see') return pill(`👁 ${SEE[v.k].text}`); if (v.n === 'arg') return pill('🔢 the number');
    return v.n === 'rnd' ? group('🎲', inner('a'), 'to', inner('b')) : group(inner('a'), next(SUMS, 'o'), inner('b'));
  }
  if (isAsk(of) && typeof v === 'object') return v.c === 'cmp' ? group(inner('a', NUM), next(COMPARE, 'o'), inner('b', NUM)) : v.c === 'not' ? group('not', inner('a')) : v.c === 'mode' ? group('mode is', next(MODES, 'm')) : v.c === 'can' ? group('I have the mana for', slot(v, 's', SPELL, ctx)) : v.c === 'has' ? group('my item is', slot(v, 'i', HAS, ctx)) : v.c === 'is' ? group('my target is', next(SAVED, 's')) : group(inner('a'), v.c, inner('b'));
  if (of === HAS || of === SPELL) return pill(of[v].text);
  const C = choices(of === 'vars' ? { b: 'set' } : isAsk(of) ? { b: 'if' } : o, of === 'vars' ? 'v' : isAsk(of) ? 'c' : key, who); return pill(C[v] ?? C.any ?? '?');
}
const NUM = { num: true, def: 1, quick: [0, 1, 2, 5, 10, 50], by: 1 };
// Everything that you can put there.
function chooser(o, key, of, { who, tap }) {
  const box = make('div', 'pill-list'), v = o[key], set = q => { o[key] = q; tap.at.pill = null; tap.changed(); }, add = (text, fn, on = false) => { const b = make('button', 'pill' + (on ? ' on' : ''), text); b.onclick = e => { e.stopPropagation(); fn(); }; box.append(b); };
  if (of === HAS || of === SPELL) { for (const [k, q] of Object.entries(of)) add(q.text, () => set(k), k === v); return box; }
  if (of === 'text') { const i = make('input'); i.type = 'text'; i.className = 'var-name'; i.maxLength = 18; i.value = v; i.setAttribute('aria-label', 'The name of this folder'); i.onclick = e => e.stopPropagation(); i.onchange = () => set(blockName(i.value, 'my idea')); i.onkeydown = e => { if (e.key === 'Enter' || e.key === 'Escape') i.blur(); }; box.append(i); add('OK', () => set(blockName(i.value, 'my idea'))); return box; }
  if (of.num) {
    const n = typeof v === 'number' ? v : of.def, step = k => { o[key] = Math.max(-999, Math.min(999, Math.round((n + k) * 10) / 10)); tap.changed(); }; add('➖', () => step(-of.by)); add(String(n), () => set(n), typeof v === 'number'); add('➕', () => step(of.by)); for (const q of of.quick) if (q !== n) add(String(q), () => set(q));
    if (who.arg) add('🔢 the number', () => set({ n: 'arg' })); if (tap.adv) { for (const q of who.vars || []) add(`📦 ${q.name}`, () => set({ n: 'var', k: q.id }), v?.k === q.id); for (const [k, q] of Object.entries(SEE)) if (!q.who || who.kind === 'my' || q.who.includes(who.kind)) add(`👁 ${q.text}`, () => set({ n: 'see', k }), v?.k === k); add('🎲 a random number', () => set({ n: 'rnd', a: 1, b: 6 })); add('🧮 a sum', () => set({ n: 'math', o: '+', a: v, b: 1 })); }
    return box;
  }
  const C = choices(of === 'vars' ? { b: 'set' } : isAsk(of) ? { b: 'if' } : o, of === 'vars' ? 'v' : isAsk(of) ? 'c' : key, who); for (const [k, text] of Object.entries(C)) add(text, () => set(k), k === v); if (isAsk(of) && ['hero', 'my'].includes(who.kind)) { add('🎒 my item is ...', () => set({ c: 'has', i: 'none' }), v?.c === 'has'); add('🔮 I have the mana for ...', () => set({ c: 'can', s: 'missile' }), v?.c === 'can'); }
  if (isAsk(of) && tap.adv) { const was = v; add('🔢 compare two numbers', () => set({ c: 'cmp', o: '>', a: who.vars?.[0] ? { n: 'var', k: who.vars[0].id } : 1, b: 3 })); add('... and ...', () => set({ c: 'and', a: was, b: 'luck' })); add('... or ...', () => set({ c: 'or', a: was, b: 'luck' })); add('not ...', () => set({ c: 'not', a: was })); add('🎭 mode is ...', () => set({ c: 'mode', m: 'red' })); add('🎯 my target is ...', () => set({ c: 'is', s: 'star' })); }
  return box;
}

// Draw a list of blocks. "tap" is for the Workshop: without it, the blocks are only to look at.
function draw(list, who, deep, tap, seen) {
  const box = make('div', 'code-list');
  list.forEach((q, i) => {
    const o = BLOCKS[q.b], e = make('div', `code ${o.kind}`), head = make('div', 'code-head'), here = tap && tap.at.list === list && tap.at.i === i && !tap.at.end, ctx = { who, tap, list, i, deep, open: null }; seen?.set(q, e); head.append(make('i', '', o.icon));
    for (const t of o.text) head.append(o.of?.[t] ? slot(q, t, o.of[t], ctx) : make('span', '', t)); if (q.b === 'my' && who.mine.find(m => m.id === q.k)?.input) { q.n ??= 3; head.append(make('span', '', 'with'), slot(q, 'n', NUM, ctx)); }
    const shut = tap && q.b === 'group' && q.shut; if (tap && q.b === 'group') { const b = make('button', 'code-tool fold', shut ? '▸' : '▾'); b.setAttribute('aria-label', shut ? 'Open this folder' : 'Shut this folder'); b.onclick = ev => { ev.stopPropagation(); if (shut) delete q.shut; else q.shut = true; tap.changed(); }; head.prepend(b); }
    e.append(head); if (ctx.open) e.append(ctx.open); if (tap) { head.onclick = () => tap.pick(list, i, deep); if (here) { e.classList.add('picked-code'); head.append(tap.tools(list, i, deep)); } }
    if (o.holds && !shut) e.append(draw(q.in, who, deep + 1, tap, seen)); if (o.or) e.append(make('div', 'code-or', 'otherwise'), draw(q.or, who, deep + 1, tap, seen)); box.append(e);
  });
  if (tap && deep) { const on = tap.at.list === list && tap.at.end, b = make('button', 'code-here' + (on ? ' on' : ''), on ? 'the next block goes here' : '＋'); b.onclick = () => tap.pick(list, list.length - 1, deep, true); box.append(b); }
  return box;
}
// The same thing in JavaScript, with a little colour. Only to read.
function drawScript(does, who) {
  const box = make('pre', 'script'), kinds = [[/^\/\/.*/, 'note'], [/^"(?:[^"\\]|\\.)*"/, 'text'], [/^(?:let|const|of|for|while|if|else|function|break|return|true|false|null)\b/, 'word'], [/^\d+(?:\.\d+)?/, 'num'], [/^[A-Za-z_$][\w$]*/, ''], [/^[\s\S]/, '']]; let rest = toScript(does, who);
  while (rest) { const [re, cls] = kinds.find(([re]) => re.test(rest)), [t] = re.exec(rest); if (cls) box.append(make('span', cls, t)); else box.append(t); rest = rest.slice(t.length); } return box;
}

let clip = null;                                   // what you copied. It stays when you go to another monster
export function codePage(shop, design, kind) {
  const D = shop.designs, mine = D.blocks, vars = D.vars, who = { kind, design, mine, vars }, adv = !!shop.advanced, hero = kind === 'hero', first = make('div', 'field'), row = make('div', 'opts'), code = design.code, out = [first], again = () => { shop.save(); shop.show(); };
  first.append(make('h4', '', hero ? 'Who plays this elf?' : 'What tells it what to do?'), row);
  const start = L => { if (hero) shop.trust(design); design.code = cleanCode({ on: true, does: copy(L) }, kind, design, mine, vars); shop.cursor = null; again(); };
  const ready = hero ? READY.hero : { '🔍 What it does by itself': nowCode(kind, design), ...READY[kind] }, begin = kind === 'pet' ? nowCode(kind, design) : hero && D.heroes.indexOf(design) >= 1 ? READY.hero['🤝 Helper'] : Object.values(ready)[0];
  row.append(shop.option({ icon: hero ? '🎮' : '🎲', name: hero ? 'You do' : 'It does it by itself' }, !code?.on, () => { if (hero) shop.trust(design); if (code) code.on = false; again(); }), shop.option({ icon: '🤖', name: 'Your code' }, !!code?.on, () => { if (hero) shop.trust(design); if (code) { code.on = true; again(); } else start(begin); }), shop.button('❓', 'opt help-me', () => showHelp(shop)));
  // One button to read it as JavaScript, and one for more blocks.
  const views = make('div', 'opts field'), js = !!shop.script, both = () => views.append(shop.button('🧩 Blocks', 'opt' + (js ? '' : ' chosen'), () => { shop.script = false; shop.show(); }), shop.button('{ } JavaScript', 'opt' + (js ? ' chosen' : ''), () => { shop.script = true; shop.show(); })), read = L => { const e = make('div', 'field'); e.append(drawScript(L, who), make('p', 'tip', 'This is only to read. Go back to 🧩 Blocks to change it.')); return e; };
  if (!code?.on) {
    if (hero) { first.append(make('p', 'tip', 'With code, this elf plays by itself. Choose 2 players and give one elf code: you play the other one on the whole screen, with a robot friend.')); return out; }
    both(); const now = make('div', 'field'); now.append(make('h4', '', 'What it does now'), views, js ? read(nowCode(kind, design)) : draw(nowCode(kind, design), who, 0)); const b = make('div', 'opts'); b.append(shop.button(code ? '✏️ Go back to your code' : '✏️ Change it', 'opt', () => { if (code) { code.on = true; again(); } else start(begin); })); now.append(b); out.push(now); return out;
  }
  both(); if (js) { out.push(views, read(code.does)); return out; } views.append(shop.button('🧪 Advanced', 'opt adv' + (adv ? ' chosen' : ''), () => { shop.advanced = !adv; try { localStorage.setItem('pip-and-pom-advanced', adv ? '' : 'yes'); } catch { /* private mode */ } if (adv && DRAWERS[shop.drawer]?.[2]) shop.drawer = 'big'; shop.show(); })); out.push(views);
  const from = make('div', 'field'), rr = make('div', 'opts'), sure = (b, text, fn) => { if (!b.sure) { b.sure = true; b.textContent = text; return; } fn(); }; from.append(make('h4', '', 'Start from a ready-made one'), rr);
  for (const [name, L] of Object.entries(ready)) if (!/💂|🥁/.test(name) || adv) rr.append(shop.button(name, 'opt', b => sure(b, `${name}: swap it?`, () => start(L)))); rr.append(shop.button('🧹 Empty', 'opt', b => sure(b, '🧹 Really?', () => start([{ b: 'forever', in: [] }]))));

  // Where does the next block go? At the end of "forever", until you tap somewhere else. "own" is one of your own blocks.
  const lists = new Map(), find = (L, own) => { lists.set(L, own); L.forEach(q => { if (q.in) find(q.in, own); if (q.or) find(q.or, own); }); }; find(code.does, null); mine.forEach(m => find(m.does, m));
  if (!shop.cursor || !lists.has(shop.cursor.list)) shop.cursor = { list: code.does[0].in, i: 0, deep: 1, end: true }; const at = shop.cursor; if (at.end) at.i = at.list.length - 1;
  const own = lists.get(at.list), ownWho = m => ({ kind: 'my', mine: mine.slice(0, mine.indexOf(m)), vars, arg: !!m.input }), here = own ? ownWho(own) : who, full = () => { sfx('no'); shop.say('That is a lot of blocks! No more fit here.'); };
  const small = (t, label, fn) => { const b = make('button', 'code-tool', t); b.setAttribute('aria-label', label); b.onclick = e => { e.stopPropagation(); fn(); }; return b; };
  // Put some blocks in, after the one you picked or where the next block goes.
  const add = (L, go = true) => {
    const hats = L.filter(q => BLOCKS[q.b].kind === 'hat'), rest = L.filter(q => BLOCKS[q.b].kind !== 'hat'); if (hats.length) { if (!canAdd(code.does, 0, hats)) return full(); code.does.push(...hats); if (go) shop.cursor = { list: hats[0].in, i: -1, deep: 1, end: true }; }
    if (rest.length) {
      const c = shop.cursor, hat = c.list === code.does, list = hat ? code.does[c.i].in : c.list, deep = hat ? 1 : c.deep, i = hat ? list.length : c.i + 1; if (!canAdd(own ? own.does : code.does, deep, rest)) return full();
      list.splice(i, 0, ...rest); const q = rest[0]; shop.cursor = go && q.in ? { list: q.in, i: -1, deep: deep + 1, end: true } : { list, i: i + rest.length - 1, deep, end: hat || c.end };
    } sfx('menu'); again();
  };
  const parts = q => (q.b === 'my' ? fill(mine.find(m => m.id === q.k)?.does, q.n) : PARTS[own ? 'monster' : kind][q.b]);
  const tap = {
    at, adv, changed: () => { sfx('menu'); again(); }, pick: (list, i, deep, end = false) => { sfx('menu'); shop.cursor = { list, i, deep, end }; shop.show(); }, pill: (list, i, deep, pill) => { sfx('menu'); shop.cursor = { list, i, deep, pill }; shop.show(); },
    tools: (list, i, deep) => {
      const t = make('span', 'code-tools'), q = list[i], low = list === code.does ? 1 : 0, move = k => { const j = i + k; if (i < low || j < low || j >= list.length) { sfx('no'); return; } [list[i], list[j]] = [list[j], list[i]]; at.i = j; tap.changed(); };
      if (q.b !== 'forever') t.append(small('⬆️', 'Up', () => move(-1)), small('⬇️', 'Down', () => move(1)));
      t.append(small('📋', 'Copy', () => { clip = copy(q.b === 'forever' ? q.in : [q]); if (!clip.length) { clip = null; sfx('no'); return; } sfx('good'); shop.say('Copied! 📋 Paste puts it where the next block goes.'); shop.show(); }));
      const inside = parts(q); if (inside) t.append(small('🔓', 'Open it up', () => { if (!canAdd(own ? own.does : code.does, deep, inside)) return full(); list.splice(i, 1, ...copy(inside)); shop.say('This is what was inside!'); tap.changed(); }));
      // The usual way is not good enough? Then it becomes a block of your own, with the same things inside, everywhere in this code.
      if (inside && q.b !== 'my' && !own) t.append(small('✏️', 'Change what it does', () => { if (mine.length >= MOST_MINE) return full(); let n = 1; while (mine.some(m => m.id === 'k' + n)) n++; const old = q.b, swap = L => L.forEach((c, k) => { if (c.b === old) L[k] = { b: 'my', k: 'k' + n }; else { swap(c.in || []); swap(c.or || []); } }); mine.push({ id: 'k' + n, name: BLOCKS[old].text[0].slice(0, 18), does: copy(inside) }); swap(code.does); const m = mine.at(-1); shop.cursor = { list: m.does, i: 0, deep: 1, end: true }; shop.scrollTo = true; shop.say('Now it is your own block. Change what is inside!'); again(); }));
      t.append(small('❓', 'What does it do?', () => showHelp(shop, q.b))); if (q.b !== 'forever') t.append(small('🗑️', 'Take away', () => { list.splice(i, 1); shop.cursor = null; tap.changed(); })); return t;
    },
  };
  const page = make('div', 'field'); page.append(make('h4', '', 'Your code. Tap ＋ to choose where the next block goes'), draw(code.does, who, 0, tap)); out.push(from, page);

  // The blocks you made yourself. Every elf, pet, monster and boss in this game can use them.
  const tidyAll = () => { D.blocks = cleanMine(D.blocks, D.vars); for (const [L, k] of [[D.heroes, 'hero'], [D.monsters, 'monster'], [D.bosses, 'boss'], [D.pets, 'pet'], [D.robots, 'robot']]) for (const d of L) if (d.code) d.code = cleanCode(d.code, k, d, D.blocks, D.vars); shop.cursor = null; sfx('menu'); again(); };
  const newVar = () => { if (vars.length >= MOST_VARS) return full(); let n = 1; while (vars.some(v => v.id === 'v' + n)) n++; vars.push({ id: 'v' + n, name: `number ${n}` }); again(); };
  if (adv) {
    const V = make('div', 'field'), row = make('div', 'opts'); V.append(make('h4', '', '📦 My variables'), make('p', 'tip', 'A variable remembers a number. Everybody has their own, unless you tap 👤 to share it. It starts at 0.'), row);
    for (const v of vars) { const e = make('div', 'count-in'), i = make('input'); i.type = 'text'; i.className = 'var-name'; i.maxLength = 18; i.value = v.name; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', 'The name of this variable'); i.onchange = () => { v.name = blockName(i.value, 'number'); again(); }; i.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === 'Escape') i.blur(); }; e.append('📦', i, shop.button(v.shared ? '🌍 shared' : '👤 own', 'opt', () => { if (v.shared) delete v.shared; else v.shared = true; again(); }), shop.button('🗑️', 'opt', b => sure(b, 'Really?', () => { D.vars = cleanVars(vars.filter(q => q !== v)); tidyAll(); }))); row.append(e); }
    row.append(shop.button('➕ Make a variable', 'opt', newVar)); out.push(V);
  }
  const box = make('div', 'field'); box.append(make('h4', '', '🧱 My own blocks')); if (!mine.length) box.append(make('p', 'tip', 'Make a block of your own, and use it as often as you like: here, and in any other elf, monster or boss.'));
  for (const m of mine) {
    const e = make('div', 'code mine'), head = make('div', 'code-head'), i = make('input'); i.type = 'text'; i.maxLength = 18; i.value = m.name; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('aria-label', 'The name of this block'); i.onchange = () => { m.name = blockName(i.value); again(); }; i.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === 'Escape') i.blur(); };
    // Without it, everything that used it has to go too.
    const bin = make('button', 'code-tool', '🗑️'); bin.setAttribute('aria-label', 'Throw this block away'); bin.onclick = () => sure(bin, 'Really?', () => { D.blocks = mine.filter(q => q !== m); tidyAll(); });
    head.append(make('i', '', '🧱'), i); if (adv || m.input) head.append(shop.button(m.input ? '🔢 with a number' : '➕ a number', 'pill' + (m.input ? ' on' : ''), () => { if (m.input) delete m.input; else m.input = true; tidyAll(); })); head.append(bin); e.append(head, draw(m.does, ownWho(m), 1, tap)); box.append(e);
  }
  const makeOne = () => { if (mine.length >= MOST_MINE) return full(); let n = 1; while (mine.some(m => m.id === 'k' + n)) n++; const m = { id: 'k' + n, name: mine.length ? `my block ${n}` : 'my block', does: [] }; mine.push(m); shop.cursor = { list: m.does, i: -1, deep: 1, end: true }; shop.scrollTo = '.code.mine:last-of-type'; again(); };
  const more = make('div', 'opts'); more.append(shop.button('➕ Make a block', 'opt', makeOne)); box.append(more); out.push(box);

  const dock = make('div', 'code-dock'), tabs = make('div', 'code-tabs'), bar = make('div', 'code-bar'), now = shop.drawer ??= 'big'; for (const [k, [icon, name, more]] of Object.entries(DRAWERS)) if (!more || adv) tabs.append(shop.button(`${icon} ${name}`, 'code-tab' + (k === now ? ' on' : ''), () => { shop.drawer = k; shop.codeBar = 0; shop.show(); }));
  if (clip) tabs.append(shop.button('📋 Paste', 'code-tab paste', () => { const hats = cleanList(clip, here, 0), rest = cleanList(clip, here, 1), L = [...hats, ...rest]; if (!L.length || (own && hats.length)) { sfx('no'); shop.say('Those blocks do not fit here.'); return; } add(L, false); }));
  if (now === 'mine') { bar.append(shop.button('📁 a folder', 'code group', () => add([newBlock('group', here)]))); for (const m of here.mine) bar.append(shop.button(`🧱 ${m.name}`, 'code mine', () => add([{ b: 'my', k: m.id }]))); bar.append(shop.button('➕ Make a block', 'code', makeOne)); }
  else for (const b of palette(kind, adv)) if (drawerOf(b) === now) bar.append(shop.button(nameOf(b), `code ${BLOCKS[b].kind}`, () => { if (Object.values(BLOCKS[b].of || {}).includes('vars') && !vars.length) vars.push({ id: 'v1', name: 'counter' }); add([newBlock(b, here)]); }));
  bar.onscroll = () => { shop.codeBar = bar.scrollLeft; }; dock.append(tabs, bar); out.push(dock);
  requestAnimationFrame(() => { bar.scrollLeft = shop.codeBar || 0; if (shop.scrollTo) { [...document.querySelectorAll('#shop-form .code.mine')].filter(e => e.querySelector('input')).pop()?.scrollIntoView({ block: 'center' }); shop.scrollTo = null; } }); return out;
}

// The ❓ page: how it works, some challenges, and every block with a sentence and an example.
function showHelp(shop, b = null) {
  const box = document.getElementById('shop-help'), body = document.getElementById('shop-help-body'), { kind } = shop.kindNow, who = { kind: 'my', mine: [], vars: [{ id: 'v1', name: 'counter' }] }, about = make('div', 'help-block'), tell = b => { const [text, example] = HELP[b]; about.replaceChildren(make('h3', '', nameOf(b).replace('🧱 ...', '🧱 Your own block').replace('📁 ...', '📁 A folder')), make('p', '', text)); if (example) about.append(make('p', 'tip', 'For example:'), draw(copy(example), who, 1)); body.scrollTop = 0; };
  const list = make('div', 'opts'); for (const k of ['forever', ...palette(kind, !!shop.advanced), 'my']) { const e = make('button', `code ${BLOCKS[k].kind}`, k === 'my' ? '🧱 your own block' : k === 'group' ? '📁 a folder' : nameOf(k)); e.onclick = () => { sfx('menu'); tell(k); }; list.append(e); }
  about.append(make('h3', '', 'How does it work?')); for (const t of [...(shop.advanced ? ['🧪 Anywhere there is a number, you can also put a variable, a sum, or something it can see. Tap ▾ to change a sum back.'] : []), 'Everything inside "forever" is done from top to bottom, again and again.', 'Tap a block to move it, copy it, open it up or take it away. Tap the white part to change it.', '⭐ Big blocks do a whole job in the usual way. 🔓 swaps one for what is inside. ✏️ makes it your own, so you can change how that job is done.', '📁 A folder does nothing by itself. It gives some blocks a name, and you can shut it to make your code shorter.', 'While you play, 🧩 shows the blocks at work.']) about.append(make('p', '', t));
  const tries = make('div', ''); tries.append(make('h3', '', 'Can you...?')); for (const [name, text, more] of CHALLENGES) if (!more || shop.advanced) { const p = make('p'); p.append(make('b', '', name + ' '), text); tries.append(p); }
  body.replaceChildren(about, make('h3', '', 'Tap a block to see what it does'), list, tries); if (b) tell(b); box.classList.remove('hidden'); body.scrollTop = 0; document.getElementById('shop-help-ok').onclick = () => { sfx('menu'); box.classList.add('hidden'); };
}

export class LiveCode {
  constructor(game) {
    this.game = game; this.on = false; this.who = null; this.views = []; this.button = document.getElementById('btn-code'); this.box = document.getElementById('live-code'); const head = make('div', 'live-head'), arrow = (t, k, label) => { const b = make('button', '', t); b.setAttribute('aria-label', label); b.onclick = () => this.next(k); return b; };
    this.title = make('b'); this.arrows = [arrow('◀', -1, 'The one before'), arrow('▶', 1, 'The next one')]; head.append(this.arrows[0], this.title, this.arrows[1]); this.body = make('div', 'live-body'); this.notes = make('div', 'live-notes'); this.box.append(head, this.notes, this.body, make('div', 'live-tip', 'Tap a monster or an elf to see its code')); this.button.onclick = () => this.toggle();
    this.marks = [0, 1].map(() => { const m = make('div', 'code-mark hidden', '🧩'); document.getElementById('view').after(m); return m; });
    // Every elf on code wears a little sign, so you can always see who is a robot.
    this.signs = [0, 1].map(() => [0, 1].map(() => { const m = make('div', 'bot-sign hidden', '🤖'); document.getElementById('view').after(m); return m; }));
    addEventListener('pointerdown', e => { if (this.showing && !e.target.closest?.('button, .pad, .round, .screen, #live-code')) this.tapped(e.clientX, e.clientY); });
  }
  get showing() { const { game } = this; return this.on && !!game.mine && !!game.coded && ['playing', 'cards'].includes(game.state) && !game.open; }
  toggle() { this.on = !this.on; sfx('menu'); this.button.classList.toggle('on', this.on); }
  reset() { [...this.signs.flat(), ...this.marks].forEach(m => m.classList.add('hidden')); this.on = false; this.who = null; this.shown = null; this.views = []; this.button.classList.remove('on'); }
  // Everybody with code who is awake in a room with an elf in it: the elves first, then every monster, one by one.
  all() { const { players, enemies } = this.game, rooms = players.map(p => p.room); return [...players, ...this.game.pets, ...enemies.filter(e => e.state !== 'dying' && e.state !== 'sleep' && rooms.includes(e.room))].filter(q => q.brain); }
  next(k) { const L = this.all(); if (L.length) this.who = L[(L.indexOf(this.who) + k + L.length) % L.length]; sfx('menu'); }
  // Which one is nearest to your finger?
  tapped(x, y) {
    const { game } = this; let best = null, low = 60;
    this.views.forEach(v => { if (!v || x < v.left || x > v.left + v.width) return; for (const q of [...game.players, ...game.pets, ...game.enemies]) { if (q.state === 'dying' || q.state === 'sleep') continue; const at = v.toScreen(q.x, q.isBoss ? 1.4 : 0.7, q.z), d = Math.hypot(at.x + v.left - x, at.y - y) - (q.isBoss ? 40 : 0); if (at.seen && d < low) { low = d; best = q; } } });
    if (!best) return; if (best.brain) { this.who = best; sfx('menu'); } else game.fx.text(best.x, best.tall || 1.9, best.z, 'No code', 'xp');
  }
  // game.js tells us how each half of the screen is drawn, so the 🧩 can sit on top of the one you picked.
  view(i, toScreen, left, width, first) {
    this.signs[i].forEach((m, k) => { const p = this.game.players[k], on = p?.brain && ['playing', 'cards'].includes(this.game.state) && !(first && k === i), at = on && toScreen(p.x, 2.05, p.z), see = !!at && at.seen && at.x > 0 && at.x < width; m.classList.toggle('hidden', !see); if (see) { m.style.setProperty('--me', p.i ? '#5aa9ff' : '#ff9a3c'); m.style.transform = `translate(${left + at.x}px, ${at.y}px) translate(-50%, -100%)`; } });
    this.views[i] = { toScreen, left, width }; const m = this.marks[i], q = this.showing && this.who, at = q && toScreen(q.x, q.isBoss ? 3.4 : q.s ? 2.9 : 2.1, q.z), see = !!at && at.x > -20 && at.x < width + 20 && toScreen(q.x, 0.5, q.z).seen; m.classList.toggle('hidden', !see); if (see) m.style.transform = `translate(${left + at.x}px, ${Math.max(34, at.y)}px) translate(-50%, -100%)`;
  }
  update() {
    if (!['playing', 'cards'].includes(this.game.state)) this.signs.flat().forEach(m => m.classList.add('hidden'));
    const { game } = this, show = this.showing; this.button.hidden = !(game.mine && game.coded && ['playing', 'cards', 'paused'].includes(game.state)); this.box.classList.toggle('hidden', !show); if (!show) { this.marks.forEach(m => m.classList.add('hidden')); return; }
    const L = this.all(); this.arrows.forEach(b => { b.hidden = L.length < 2; });
    if (!L.length) { this.who = this.shown = null; this.title.textContent = 'Nobody with code is awake here'; this.body.replaceChildren(); return; }
    if (!L.includes(this.who)) this.who = L[0]; const { brain } = this.who, name = this.who.name || brain.design.name, title = `${name}${L.length > 1 ? ` (${L.indexOf(this.who) + 1} of ${L.length})` : ''}`; if (this.title.textContent !== title) this.title.textContent = title;
    if (this.shown !== brain) { this.shown = brain; this.seen = new Map(); this.body.replaceChildren(draw(brain.code.does, { kind: brain.kind, design: brain.design, mine: brain.mine, vars: brain.names }, 0, null, this.seen)); this.body.scrollTop = 0; this.was = null; }
    // What is in its variables, and which mode is it in?
    const text = JSON.stringify(brain.code.does), notes = [...(text.includes('"mode"') || text.includes('"setmode"') ? [MODES[brain.mode].text] : []), ...brain.names.filter(v => text.includes(`"${v.id}"`)).map(v => `📦 ${v.name}: ${brain.num({ n: 'var', k: v.id })}`)].join('   '); if (this.notes.textContent !== notes) this.notes.textContent = notes;
    if (this.was === brain.now) return; this.seen.get(this.was)?.classList.remove('lit'); this.was = brain.now; const e = this.seen.get(brain.now); if (!e) return; e.classList.add('lit');
    const a = e.getBoundingClientRect(), b = this.body.getBoundingClientRect(); if (a.top < b.top || a.top + 30 > b.bottom) this.body.scrollTop += a.top - b.top - 40;
  }
}
