// progress.js: what this device remembers after a game is finished.
const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

// Extreme stays locked until Hard has been finished.
export const hardDone = () => read('krampus-hard-done') === '1';
export const finishHard = () => write('krampus-hard-done', '1');

// The trophy is the best Extreme time in seconds (0 = not won yet). With it, the elf wears a golden hat.
export const trophy = () => Math.max(0, Number(read('krampus-trophy')) || 0);
export const winTrophy = seconds => { const old = trophy(), time = Math.max(1, Math.round(seconds)), best = !old || time < old; if (best) write('krampus-trophy', String(time)); return { first: !old, best }; };
export const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
