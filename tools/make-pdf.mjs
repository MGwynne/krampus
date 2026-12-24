// Prints the guide: each question on one page, its answer on the next.
// Start the server (./play.sh), then: node tools/make-pdf.mjs   ->   share/How-Would-You-Build-It.pdf
import { launch, BASE } from '../tests/browser.mjs';
const b = await launch(), p = await b.newPage({ viewport: { width: 1180, height: 820 } }); await p.goto(`${BASE}/guide/`); await p.evaluate(() => document.fonts.ready);
const pages = await p.evaluate(async () => {
  const swap = (a, z) => { const n = document.body.innerHTML.includes(a); if (!n) throw new Error('text not found: ' + a); document.querySelectorAll('p').forEach(e => { if (e.innerHTML.includes(a)) e.innerHTML = e.innerHTML.replace(a, z); }); };
  swap('before you press the yellow button', 'before you turn the page'); swap('Press the arrows and watch the two numbers.', 'The two numbers change when the elf moves.'); swap('Tap each one.', 'Follow the arrows.'); swap('Tap a picture to save it.', 'The picture files are in the guide\'s <b>sprites</b> folder.');
  const slide5 = document.querySelector('#reach').closest('.slide'); slide5.querySelector('.ask').innerHTML = slide5.querySelector('.ask').innerHTML.replace('Slide the gingerbread closer.', 'Imagine the gingerbread walks closer.');
  document.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
  document.querySelectorAll('.slide a').forEach(a => a.removeAttribute('href'));   // they would point at this computer
  const out = document.createElement('main'), slides = [...document.querySelectorAll('.slide')];
  const take = s => { const c = s.cloneNode(true); c.classList.add('on'); c.querySelectorAll('button, input[type=range]').forEach(e => e.remove()); const g = document.createElement('div'); g.className = `page${s.classList.contains('cover') ? ' dark' : ''}`; g.append(c); out.append(g); };
  for (const s of slides) {
    take(s); const steps = [...s.querySelectorAll('.step')], labels = s.querySelector('#labels');
    if (labels) { labels.classList.add('on'); take(s); }
    if (s === slide5) { const r = document.querySelector('#reach'); r.value = 130; r.oninput(); }
    if (steps.length) { steps.forEach(x => x.classList.add('open')); take(s); }
  }
  document.body.replaceChildren(out);
  const st = document.createElement('style'); st.textContent = `@page { size: 1180px 820px; margin: 0 } html, body { height: auto; overflow: visible } * { animation: none !important; -webkit-print-color-adjust: exact } .page { position: relative; width: 1180px; height: 820px; overflow: hidden; break-after: page; background: var(--ice); display: flex; align-items: center } .page:last-child { break-after: auto } .page.dark { background: #25365c } .page .slide { position: static; flex: none; overflow: visible; width: 1180px; transform-origin: 0 50%; padding: 30px 47px }`; document.head.append(st);
  await Promise.all([...document.images].map(i => i.decode().catch(() => {})));
  document.querySelectorAll('.page .slide').forEach(s => { const z = Math.min(1, 800 / s.offsetHeight); s.style.transform = `translateX(${(1 - z) * 590}px) scale(${z})`; });
  return out.children.length;
});
const pdf = new URL('../share/How-Would-You-Build-It.pdf', import.meta.url).pathname; await p.pdf({ path: pdf, preferCSSPageSize: true, printBackground: true }); console.log(`guide: ${pages} pages`); await b.close();
