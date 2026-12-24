// Moving between slides and opening answers. Used by both guides.
export const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
// Block pictures are drawn at double size, so show them smaller. data-s changes the size.
$$('img.blk').forEach(i => { const fit = () => { i.style.width = `${i.naturalWidth / 2 * (Number(i.dataset.s) || 0.8)}px`; }; if (i.complete) fit(); else i.onload = fit; });

// ---- moving between slides: arrow keys, buttons, swipes ----
const slides = $$('.slide'); let at = Math.min(slides.length - 1, Math.max(0, (Number(location.hash.slice(1)) || 1) - 1));
export function show(i) { at = Math.max(0, Math.min(slides.length - 1, i)); slides.forEach((s, k) => s.classList.toggle('on', k === at)); $('#where').textContent = `${at + 1} / ${slides.length}`; $('#bar i').style.width = `${(at + 1) / slides.length * 100}%`; $('#back').disabled = !at; $('#next').disabled = at === slides.length - 1; history.replaceState(null, '', `#${at + 1}`); slides[at].scrollTop = 0; }
$('#next').onclick = () => show(at + 1); $('#back').onclick = () => show(at - 1);
addEventListener('keydown', e => { if (e.target.matches('input, textarea')) return; if (['ArrowRight', 'PageDown'].includes(e.key)) show(at + 1); if (['ArrowLeft', 'PageUp'].includes(e.key)) show(at - 1); });
let tx = null, ty; addEventListener('touchstart', e => { tx = e.target.closest('input, .toy') ? null : e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 70 && Math.abs(dx) > 2 * Math.abs(dy)) show(at + (dx < 0 ? 1 : -1)); });
addEventListener('hashchange', () => show(Number(location.hash.slice(1)) - 1));

// ---- "show me" buttons open one step at a time ----
$$('.reveal').forEach(box => { const steps = $$(':scope > .step', box); let n = 0; const b = document.createElement('button'); b.className = 'more'; const label = () => { b.textContent = steps[n]?.dataset.label || 'Show me one way'; b.hidden = n >= steps.length; }; b.onclick = () => { const s = steps[n++]; s.classList.add('open'); label(); s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; box.appendChild(b); label(); });


// ---- tick lists, remembered on this device ----
export function ticks(box, key) {
  let done = []; try { done = JSON.parse(localStorage.getItem(key)) || []; } catch { /* private mode */ }
  $$('input', box).forEach((c, i) => { c.checked = done.includes(i); c.onchange = () => { try { localStorage.setItem(key, JSON.stringify($$('input', box).flatMap((q, k) => q.checked ? [k] : []))); } catch { /* private mode */ } }; });
}
show(at);
