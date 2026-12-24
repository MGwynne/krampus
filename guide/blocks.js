// Draws Scratch blocks from short text, so the slides are easy to edit.
//   One block per line. Start with its colour group. Two spaces of indent = inside the block above.
//   {10} a white number or word   [health] a dropdown   (var:health) a round block   <sense:touching [elf]?> a pointy block
const COLORS = { motion: '#4C97FF', looks: '#9966FF', sound: '#CF63CF', event: '#E6AC00', control: '#FFAB19', sense: '#5CB1D6', op: '#59C059', var: '#FF8C1A' };
function words(s) {
  let out = '', i = 0;
  const until = (open, close) => { let d = 1, j = i + 1; while (j < s.length && d) { if (s[j] === open) d++; if (s[j] === close) d--; j++; } const t = s.slice(i + 1, j - 1); i = j; return t; };
  s = s.replace(/ LT /g, ' ‹ ');               // a real < would look like the start of a pointy block
  while (i < s.length) {
    const c = s[i];
    if (c === '{') out += `<span class="slot">${until('{', '}')}</span>`;
    else if (c === '[') out += `<span class="drop">${until('[', ']')} ▾</span>`;
    else if (c === '(' || c === '<') { const t = until(c, c === '(' ? ')' : '>'), k = t.indexOf(':'); out += `<span class="${c === '(' ? 'round' : 'point'}" style="--c:${COLORS[t.slice(0, k)]}">${words(t.slice(k + 1))}</span>`; }
    else { out += c === '&' ? '&amp;' : c === '‹' ? '&lt;' : c; i++; }
  }
  return out;
}
export function blocks(text) {
  const lines = text.replace(/^\n|\s+$/g, '').split('\n'), pad = Math.min(...lines.filter(l => l.trim()).map(l => l.search(/\S/)));
  const list = lines.filter(l => l.trim()).map(l => { const t = l.trim(), k = t.indexOf(':'); return { depth: (l.search(/\S/) - pad) / 2, group: t.slice(0, k), text: t.slice(k + 1).trim() }; });
  const build = (at, depth) => {
    let html = '';
    while (at.i < list.length && list[at.i].depth >= depth) {
      const b = list[at.i++], inside = list[at.i]?.depth > depth, hat = b.group === 'event' && /^when/.test(b.text) || /^when I start as/.test(b.text);
      if (b.text === 'else') { html = html.replace(/<div class="foot"><\/div><\/div>$/, '') + `<div class="line">else</div><div class="in">${build(at, depth + 1)}</div><div class="foot"></div></div>`; continue; }
      html += `<div class="b${hat ? ' hat' : ''}${inside ? ' c' : ''}" style="--c:${COLORS[b.group]}"><div class="line">${words(b.text)}</div>${inside ? `<div class="in">${build(at, depth + 1)}</div><div class="foot"></div>` : ''}</div>`;
    }
    return html;
  };
  return `<div class="stack">${build({ i: 0 }, 0)}</div>`;
}
