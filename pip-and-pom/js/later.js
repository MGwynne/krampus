// ---------------------------------------------------------------------------
// later.js: the parts of the game that are only downloaded when somebody wants them, so the title page comes up quickly.
//   whenReady(['sleigh'], go)   gets what is missing, and then calls go. If it is already here, that is at once.
// ---------------------------------------------------------------------------
const PARTS = {
  house: [() => import('./house.js'), 'House'], duel: [() => import('./duel.js'), 'Duel'], sleigh: [() => import('./sleigh.js'), 'Sleigh'], tower: [() => import('./tower.js'), 'Tower'], mask: [() => import('./mask.js'), 'Mask'], baddie: [() => import('./baddies.js'), 'Baddies'], castle: [() => import('./castle.js'), 'Castle'], catapult: [() => import('./catapult.js'), 'Siege'], sack: [() => import('./sack.js'), 'Sack'],
  hack: [() => import('./hack.js'), 'Hack'], skit: [() => import('./skits.js'), 'Skit'], ending: [() => import('./ending.js'), 'Ending'], dark: [() => import('./darkfilm.js'), 'DarkFilm'], final: [() => import('./finalfilm.js'), 'FinalFilm'], shop: [() => import('./workshop.js'), 'Workshop'], live: [() => import('./coder.js'), 'LiveCode'],
};
const got = {}, box = () => document.getElementById('loading');
export const ALL = Object.keys(PARTS), part = id => got[id], ready = ids => ids.every(id => got[id]);
export const need = ids => Promise.all(ids.map(async id => { const [load, name] = PARTS[id]; got[id] ??= (await load())[name]; }));
export const busy = () => !box().classList.contains('hidden');                // nothing can be pressed while this is on the screen
export const early = ids => { need(ids).catch(() => { /* it is tried again when it is wanted */ }); };
export function whenReady(ids, go, sorry) {
  if (ready(ids)) { go(); return; } box().classList.remove('hidden'); const shut = () => box().classList.add('hidden');
  need(ids).then(() => { shut(); go(); }, () => { shut(); sorry(); });
}
