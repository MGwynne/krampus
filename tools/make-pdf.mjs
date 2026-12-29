// Prints the guides: each question on one page, its answers on the next pages.
// Start the server (./play.sh), then: node tools/make-pdf.mjs   ->   share/*.pdf
import { launch, BASE } from '../tests/browser.mjs';
const b = await launch();
async function print(path, name) {
  const p = await b.newPage({ viewport: { width: 1180, height: 820 } }); await p.goto(`${BASE}/guide/${path}`); await p.evaluate(() => document.fonts.ready); await p.waitForLoadState('networkidle');
  const pages = await p.evaluate(async first => {
    const $ = q => document.querySelector(q), swap = (a, z) => { let n = 0; document.querySelectorAll('p, .ask').forEach(e => { if (e.innerHTML.includes(a)) { e.innerHTML = e.innerHTML.replace(a, z); n++; } }); if (!n) throw new Error('text not found: ' + a); };
    const own = ['grow.html', 'who.html'].includes(first), jobs = first === 'who.html' ? [[' Or press the one that sounds like <b>your</b> game.', ' Or find the one that sounds like <b>your</b> game.'], ['Now run it yourself, one line at a time. Before each press, point at where you think the string will go.', 'Here all four lines have run, and then we said "destroy <b>gingerbread</b>". Follow the strings!'], ['Pick an answer. If it is wrong, read why, and try again.', 'Choose your answers, and then turn the page.']] : first === 'grow.html' ? [['press the yellow button', 'turn the page'], [' Press it to jump there.', ''], [' Press a monster.', ' Follow the gold column.'], [' Play with this one.', '']] : first ? [['press the yellow button', 'turn the page'], ['Tap a colour to see where it goes. Copy it', 'Copy one']] : [['before you press the yellow button', 'before you turn the page'], ['Press the arrows and watch the two numbers.', 'The two numbers change when the elf moves.'], ['Tap each one.', 'Follow the arrows.'], ['Slide the gingerbread closer.', 'Imagine the gingerbread walks closer.']];
    jobs.forEach(j => swap(...j));
    document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); document.querySelectorAll('.slide a').forEach(a => a.removeAttribute('href'));   // they would point at this computer
    window.fillBag?.(); window.fillTags?.(); const out = document.createElement('main'), slides = [...document.querySelectorAll('.slide')];
    const take = (s, answers) => {
      const c = s.cloneNode(true); c.classList.add('on'); const was = [...s.querySelectorAll('canvas')];
      c.querySelectorAll('canvas').forEach((q, i) => { const m = new Image(); m.src = was[i].toDataURL(); m.id = q.id; m.style.cssText = q.id ? '' : 'width:140px;height:140px;image-rendering:pixelated'; q.replaceWith(m); });
      c.querySelectorAll('#palette button').forEach(e => { const q = document.createElement('span'); q.innerHTML = e.innerHTML; q.style.marginRight = '.8em'; e.replaceWith(q); });
      c.querySelectorAll('.opts button').forEach(e => { const q = document.createElement('span'), yes = e.dataset.yes; q.textContent = answers ? `${yes ? '✔' : '✖'} ${e.textContent}: ${yes || e.dataset.no}` : `▢ ${e.textContent}`; q.style.cssText = `border:3px solid #1b1230;border-radius:12px;padding:.25em .8em;${answers ? `width:100%;font-size:.88em;background:${yes ? '#d3f3df' : '#fff'}` : ''}`; e.replaceWith(q); });
      c.querySelectorAll('button, input[type=range], #loop-say').forEach(e => e.remove()); const g = document.createElement('div'); g.className = `page${s.classList.contains('cover') ? ' dark' : ''}`; g.append(c); out.append(g);
    };
    for (const s of slides) {
      if (s.querySelector('#dots')) { for (const w of ['elf', 'gingerbread', 'pie', 'swing']) { window.drawDots(w); take(s); } continue; }
      take(s); if (s.classList.contains('quiz')) take(s, true); const steps = [...s.querySelectorAll('.step')], labels = s.querySelector('#labels');
      if (labels) { labels.classList.add('on'); take(s); }
      if (s.querySelector('#reach')) { const r = $('#reach'); r.value = 130; r.oninput(); }
      for (const x of steps) { if (own) steps.forEach(y => y.classList.remove('open')); x.classList.add('open'); take(s); }   // long answers get a page each
    }
    document.body.replaceChildren(out);
    const st = document.createElement('style'); st.textContent = `@page { size: 1180px 820px; margin: 0 } html, body { height: auto; overflow: visible } * { animation: none !important; -webkit-print-color-adjust: exact } .page { position: relative; width: 1180px; height: 820px; overflow: hidden; break-after: page; background: var(--ice); display: flex; align-items: center } .page:last-child { break-after: auto } .page.dark { background: #25365c } .page .slide { position: static; flex: none; overflow: visible; width: 1180px; transform-origin: 0 50%; padding: 30px 47px }`; document.head.append(st);
    await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); let small = 1;
    document.querySelectorAll('.page .slide').forEach(s => { const z = Math.min(1, 800 / s.offsetHeight); small = Math.min(small, z); s.style.transform = `translateX(${(1 - z) * 590}px) scale(${z})`; });
    return { pages: out.children.length, smallest: +small.toFixed(2) };
  }, path);
  await p.pdf({ path: new URL(`../share/${name}.pdf`, import.meta.url).pathname, preferCSSPageSize: true, printBackground: true }); console.log(name, pages); await p.close();
}
await Promise.all([print('', 'How-Would-You-Build-It'), print('first-level.html', 'Build-Your-First-Level'), print('grow.html', 'Grow-Your-Game'), print('who.html', 'Which-One-Did-I-Hit')]); await b.close();
