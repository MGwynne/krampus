// ---------------------------------------------------------------------------
// store.js: the only file that touches the browser's storage. Everything else asks here (a test checks that).
//   get, put, del, json      one value. put says whether it worked, and makes room by dropping the oldest spare copies.
//   putTwice, readTwice      important things are written twice, so one damaged value is never the end of it
//   mirror, unmirror         a third copy in another part of the browser (IndexedDB), in case all of this disappears
// ---------------------------------------------------------------------------
export const COPIES = 'pip-and-pom-copies', TWIN = '-copy', OURS = /^(pip-and-pom|krampus)-[\w-]+$/;
export const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
export const json = (t, or = null) => { try { return JSON.parse(t) ?? or; } catch { return or; } };
export const del = k => { try { localStorage.removeItem(k); return true; } catch { return false; } };
export const keys = () => { const L = []; try { for (let i = 0; i < localStorage.length; i++) L.push(localStorage.key(i)); } catch { /* private mode */ } return L.filter(k => OURS.test(k)); };
const write = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
export function put(k, v) {
  if (v == null) return del(k); const text = String(v); if (get(k) === text || write(k, text)) return true; if (k === COPIES) return false;
  for (let L = json(get(COPIES), []); Array.isArray(L) && L.length;) { L.pop(); if (!L.length) del(COPIES); else if (!write(COPIES, JSON.stringify(L))) continue; if (write(k, text)) return true; } return false;
}
// The twin must never be older than the real one: if it does not fit, it goes.
export const putTwice = (k, o) => { const t = JSON.stringify(o), ok = put(k, t); if (ok && !write(k + TWIN, t)) del(k + TWIN); return ok; };
// field: what a good one always has. Damaged text can still look like something.
const real = (o, field) => (o && typeof o === 'object' && !Array.isArray(o) && o[field] !== undefined ? o : null);
export const readTwice = (k, field) => real(json(get(k)), field) || real(json(get(k + TWIN)), field);
export const canSave = () => { const ok = write('pip-and-pom-test', '1'); del('pip-and-pom-test'); return ok; };

const base = () => new Promise((ok, no) => { const r = indexedDB.open('pip-and-pom', 1); r.onupgradeneeded = () => r.result.createObjectStore('all'); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(r.error); });
const ask = async (mode, fn) => { const db = await base(); try { return await new Promise((ok, no) => { const t = db.transaction('all', mode), r = fn(t.objectStore('all')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { db.close(); } };
export const mirror = async text => { try { await ask('readwrite', s => s.put(text, 'all')); return true; } catch { return false; } };
export const unmirror = async () => { try { return (await ask('readonly', s => s.get('all'))) || null; } catch { return null; } };
