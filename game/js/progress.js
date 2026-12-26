// progress.js: what this device remembers after a game is finished.
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

// Extreme stays locked until Hard has been finished.
export const hardDone = () => read('krampus-hard-done') === '1';
export const finishHard = () => write('krampus-hard-done', '1');

// The elf who won. You can play again with him, his level and his upgrades. If another elf wins later, the higher level stays.
export const hero = () => { try { const h = JSON.parse(read('krampus-hero')); return h?.stats?.level >= 1 && h.stats.maxHealth > 0 ? h : null; } catch { return null; } };
export const keepHero = (stats, difficulty) => { if (stats.level >= (hero()?.stats.level || 0)) write('krampus-hero', JSON.stringify({ stats, difficulty })); };

// The trophy is the best Extreme time in seconds (0 = not won yet). With it, the elf wears a golden hat.
const TIMES = { extreme: 'krampus-trophy', rush: 'krampus-rush', easy: 'krampus-time-easy', normal: 'krampus-time-normal', hard: 'krampus-time-hard' };
export const bestTime = mode => Math.max(0, Number(read(TIMES[mode])) || 0);
export const trophy = () => bestTime('extreme');
export const saveTime = (mode, seconds) => { const old = bestTime(mode), time = Math.max(1, Math.round(seconds)), best = !old || time < old; if (best) write(TIMES[mode], String(time)); return { first: !old, best }; };
export const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
