// Keeps loaded reports in this browser (IndexedDB), so reopening one is free.
const open = () => new Promise((ok, bad) => {
  const r = indexedDB.open('forever-log-audit', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('reports');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => bad(r.error);
});
async function run(mode, fn) {
  try {
    const db = await open();
    return await new Promise((ok, bad) => {
      const t = db.transaction('reports', mode);
      const q = fn(t.objectStore('reports'));
      t.oncomplete = () => { db.close(); ok(q.result); };
      t.onerror = t.onabort = () => { db.close(); bad(t.error); };
    });
  } catch (e) { console.warn('Report cache unavailable', e); }  // the app still works without it
}
export const cacheGet = k => run('readonly', s => s.get(k));
export const cachePut = (k, v) => run('readwrite', s => s.put(v, k));
export const cacheClear = () => run('readwrite', s => s.clear());
