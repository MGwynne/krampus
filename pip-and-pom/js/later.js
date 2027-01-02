// ---------------------------------------------------------------------------
// later.js: the parts of the game that the title page does not need, so that it comes up quickly.
//   quietly()                   downloads them in the background, three at a time, once the title page is up
//   whenReady(['sleigh'], go)   gets what is missing, and then calls go. If it is already here, that is at once.
// ---------------------------------------------------------------------------
// Name: the file, and what we want from it. They are fetched in this order.
const PARTS = {
  live: ['coder', 'LiveCode'], shop: ['workshop', 'Workshop'], skit: ['skits', 'Skit'], ending: ['ending', 'Ending'],
  house: ['house', 'House'], duel: ['duel', 'Duel'], brothers: ['brothers', 'Brothers'], eve: ['eve', 'Eve'], sleigh: ['sleigh', 'Sleigh'], tower: ['tower', 'Tower'], mask: ['mask', 'Mask'], baddie: ['baddies', 'Baddies'], castle: ['castle', 'Castle'], catapult: ['catapult', 'Siege'], sack: ['sack', 'Sack'],
  hack: ['hack', 'Hack'], dark: ['darkfilm', 'DarkFilm'], final: ['finalfilm', 'FinalFilm'], glitch: ['glitch', 'Glitch'], spain: ['spain', 'Spain'], dinner: ['dinner', 'Dinner'], dungeon: ['dungeon', 'Dungeon'], casino: ['casino', 'CasinoGame'], rocket: ['rocket', 'RocketGame'], war: ['santawar', 'SantaWar'], maths: ['numbers', 'Numbers'], ghost: ['ghost', 'Ghost'], home: ['santahome', 'SantaHome'], photos: ['photos', 'Photos'], robots: ['robots', 'Robots'], control: ['control', 'Control'], advent: ['advent', 'Advent'],
};
const got = {}, box = () => document.getElementById('loading');
export const ALL = Object.keys(PARTS), part = id => got[id], ready = ids => ids.every(id => got[id]);
export const need = ids => Promise.all(ids.map(async id => { const [file, name] = PARTS[id]; got[id] ??= (await import(`./${file}.js`))[name]; }));
export const busy = () => !box().classList.contains('hidden');                // nothing can be pressed while this is on the screen
export const early = ids => { need(ids).catch(() => { /* it is tried again when it is wanted */ }); };
export function whenReady(ids, go, sorry) {
  if (ready(ids)) { go(); return; } box().classList.remove('hidden'); const shut = () => box().classList.add('hidden');
  need(ids).then(() => { shut(); go(); }, () => { shut(); sorry(); });
}
// Everything else, in the background. "more" is a list of other things to fetch afterwards. We look with fetch first: some
// browsers never try an import again once it has failed. Not for people who asked their browser to save data.
export async function quietly(more = []) {
  if (navigator.connection?.saveData) return; const wait = s => new Promise(ok => { setTimeout(ok, s * 1000); });
  let jobs = [...ALL.map(id => async () => { if (got[id]) return; const r = await fetch(new URL(`./${PARTS[id][0]}.js`, import.meta.url), { priority: 'low' }); if (!r.ok) throw new Error(id); await r.text(); await need([id]); }), ...more];
  await wait(1); for (let go = 1; jobs.length && go < 6; go++) { const again = [], lane = async () => { while (jobs.length) { const job = jobs.shift(); try { await job(); } catch { again.push(job); } await wait(0.05); } }; await Promise.all([lane(), lane(), lane()]); jobs = again; if (jobs.length) await wait(go * 5); }      // what did not come is tried again at the end
}
