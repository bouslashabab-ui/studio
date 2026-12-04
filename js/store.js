// store.js — مكتبة محلية (IndexedDB) للصور والفيديوهات
const DB = 'studio_db', VER = 1, STORE = 'items';
let dbp = null;

function open(){
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains(STORE)){
        const s = db.createObjectStore(STORE, { keyPath: 'id' });
        s.createIndex('ts', 'ts');
        s.createIndex('kind', 'kind');
      }
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}

export async function put(item){
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(item);
    tx.oncomplete = () => res(item.id);
    tx.onerror = () => rej(tx.error);
  });
}

export async function all(){
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).index('ts').getAll();
    req.onsuccess = () => res((req.result || []).sort((a,b) => b.ts - a.ts));
    req.onerror = () => rej(req.error);
  });
}

export async function del(id){
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => res(true);
    tx.onerror = () => rej(tx.error);
  });
}

export async function clearAll(){
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => res(true);
    tx.onerror = () => rej(tx.error);
  });
}

// مفتاح الكاش: نفس البرومبت + نفس المقاس + نفس السيد = نفس الصورة
export const cacheKey = (prompt, w, h, seed) => `img|${w}x${h}|${seed}|${prompt}`;

export async function findCached(key){
  const items = await all();
  return items.find(i => i.kind === 'image' && i.key === key) || null;
}
