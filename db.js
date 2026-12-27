// Margin's local database. Everything stays in this browser (IndexedDB + chrome.storage.local).
export const DEFAULTS = {
  theme: 'auto', handwriting: true, popup: true, flagsOnPage: true, view: 'column',
  autoCollect: false, activeBook: null, blocked: [], lastBackup: 0, remind: true, onboarded: false,
  flagNames: { star: 'Must learn', ask: 'Ask about this', quote: 'Good example' }
};
export const getSettings = () => chrome.storage.local.get(DEFAULTS);
export const setSettings = (patch) => chrome.storage.local.set(patch);

const channel = new BroadcastChannel('margin');
const listeners = new Set();
channel.onmessage = () => listeners.forEach((f) => f());
export const onChange = (f) => listeners.add(f);
const changed = () => { channel.postMessage('changed'); listeners.forEach((f) => f()); };

let opening;
const open = () => (opening ??= new Promise((ok, no) => {
  const r = indexedDB.open('margin', 1);
  r.onupgradeneeded = () => {
    const d = r.result;
    d.createObjectStore('books', { keyPath: 'id' });
    d.createObjectStore('subs', { keyPath: 'id' }).createIndex('bookId', 'bookId');
    const c = d.createObjectStore('clips', { keyPath: 'id' });
    c.createIndex('bookId', 'bookId'); c.createIndex('pageKey', 'pageKey');
    d.createObjectStore('images', { keyPath: 'id' });
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => { opening = null; no(r.error); };
}));
const ask = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const STORES = ['books', 'subs', 'clips', 'images'];
async function tx(mode, work) {
  const t = (await open()).transaction(STORES, mode);
  const done = new Promise((ok, no) => { t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); });
  let out;
  try { out = await work((n) => t.objectStore(n)); } catch (e) { try { t.abort(); } catch {} done.catch(() => {}); throw e; }
  await done;
  if (mode === 'readwrite') changed();
  return out;
}
const read = (w) => tx('readonly', w), write = (w) => tx('readwrite', w);
export const uid = () => crypto.randomUUID();

export function safeUrl(u) {
  try { const x = new URL(u); return ['http:', 'https:', 'file:'].includes(x.protocol) ? x.href : ''; } catch { return ''; }
}
export function pageKey(u) {
  try {
    const x = new URL(u);
    if (!/^#[!/]/.test(x.hash)) x.hash = '';
    for (const k of [...x.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/.test(k)) x.searchParams.delete(k);
    return x.href;
  } catch { return ''; }
}

// Books
export const getBook = (id) => read((s) => ask(s('books').get(id)));
export const listBooks = () => read(async (s) => {
  const [books, clips] = [await ask(s('books').getAll()), await ask(s('clips').getAll())];
  const by = {};
  for (const c of clips) (by[c.bookId] ??= []).push(c);
  return books.map((b) => {
    const list = by[b.id] || [];
    const shots = list.filter((c) => c.type === 'shot' && c.imageId).sort((x, y) => y.created - x.created);
    return { ...b, count: list.length, shots: shots.slice(0, 3).map((c) => c.imageId), shotCount: shots.length, pages: new Set(list.map((c) => c.pageKey).filter(Boolean)).size,
      flags: list.sort((x, y) => y.created - x.created).map((c) => c.flag).filter(Boolean).slice(0, 5) };
  }).sort((a, b) => b.updated - a.updated);
});
export async function createBook(name, extra = {}) {
  const now = Date.now();
  const n = (await read((s) => ask(s('books').count())));
  const b = { id: uid(), name: name.trim().slice(0, 120) || 'Untitled book', color: extra.color ?? n % 3, exam: extra.exam || '', created: now, updated: now };
  await write((s) => ask(s('books').put(b)));
  return b;
}
const patchRow = (store, id, patch) => write(async (s) => {
  const row = await ask(s(store).get(id));
  if (!row) return null;
  Object.assign(row, patch); await ask(s(store).put(row)); return row;
});
export const updateBook = (id, patch) => patchRow('books', id, patch);
export const deleteBook = (id) => write(async (s) => {
  const snap = { books: [await ask(s('books').get(id))], subs: await ask(s('subs').index('bookId').getAll(id)), clips: await ask(s('clips').index('bookId').getAll(id)), images: [] };
  for (const c of snap.clips) { if (c.imageId) { const im = await ask(s('images').get(c.imageId)); if (im) snap.images.push(im); s('images').delete(c.imageId); } s('clips').delete(c.id); }
  snap.subs.forEach((x) => s('subs').delete(x.id));
  s('books').delete(id);
  return snap;
});
// Puts back anything a delete returned
export const restore = (snap) => write(async (s) => {
  for (const n of STORES) for (const row of snap[n] || []) if (row?.id) s(n).put(row);
});

// Subtopics, always oldest first
export const listSubs = (bookId) => read(async (s) => (await ask(s('subs').index('bookId').getAll(bookId))).sort((a, b) => a.created - b.created));
export async function createSub(bookId, name) {
  const sub = { id: uid(), bookId, name: name.trim().slice(0, 120) || 'Untitled', created: Date.now(), closed: false };
  await write((s) => ask(s('subs').put(sub)));
  return sub;
}
export const updateSub = (id, patch) => patchRow('subs', id, patch);
export const deleteSub = (id) => write(async (s) => {
  const sub = await ask(s('subs').get(id)); if (!sub) return null;
  const clips = (await ask(s('clips').index('bookId').getAll(sub.bookId))).filter((c) => c.subId === id);
  const snap = { subs: [sub], clips: clips.map((c) => ({ ...c })) };
  clips.forEach((c) => { c.subId = null; s('clips').put(c); });
  s('subs').delete(id);
  return snap;
});

// Clips
export const listClips = (bookId) => read(async (s) => (await ask(s('clips').index('bookId').getAll(bookId))).sort((a, b) => a.order - b.order));
export const allClips = () => read((s) => ask(s('clips').getAll()));
export const getClip = (id) => read((s) => ask(s('clips').get(id)));
export const clipsForPage = (url) => { const k = pageKey(url); return k ? read((s) => ask(s('clips').index('pageKey').getAll(k))) : []; };
export const getImage = (id) => read(async (s) => (await ask(s('images').get(id)))?.data || '');
export async function addClip(d) {
  const now = Date.now(), url = safeUrl(d.url || '');
  const c = { id: uid(), bookId: d.bookId, subId: d.subId || null, type: d.type || 'text', text: (d.text || '').slice(0, 50000), note: d.note || '',
    underlines: [], flag: d.flag || null, url, pageKey: url ? pageKey(url) : '', title: (d.title || '').slice(0, 300), anchor: d.anchor || null,
    scrollY: d.scrollY || 0, imageId: null, created: now, order: now };
  await write(async (s) => {
    const book = await ask(s('books').get(c.bookId));
    if (!book) throw new Error('That book no longer exists.');
    if (d.image) { c.imageId = uid(); s('images').put({ id: c.imageId, data: d.image }); }
    s('clips').put(c); book.updated = now; s('books').put(book);
  });
  return c;
}
export const updateClip = (id, patch) => patchRow('clips', id, patch);
export const deleteClip = (id) => write(async (s) => {
  const c = await ask(s('clips').get(id)); if (!c) return null;
  const snap = { clips: [c], images: [] };
  if (c.imageId) { const im = await ask(s('images').get(c.imageId)); if (im) snap.images.push(im); s('images').delete(c.imageId); }
  s('clips').delete(id);
  return snap;
});

// Backup
export const exportAll = () => read(async (s) => {
  const out = { app: 'margin', version: 1, exported: new Date().toISOString() };
  for (const n of STORES) out[n] = await ask(s(n).getAll());
  return out;
});
export async function importAll(data) {
  if (data?.app !== 'margin' || !Array.isArray(data.books) || !Array.isArray(data.clips)) throw new Error('This is not a Margin backup file.');
  const str = (v, n = 50000) => (typeof v === 'string' ? v.slice(0, n) : '');
  const num = (v) => (Number.isFinite(v) ? v : Date.now());
  const books = data.books.filter((b) => b?.id).map((b) => ({ id: str(b.id, 80), name: str(b.name, 120) || 'Untitled book', color: [0, 1, 2].includes(b.color) ? b.color : 0, exam: /^\d{4}-\d\d-\d\d$/.test(b.exam) ? b.exam : '', created: num(b.created), updated: num(b.updated) }));
  const known = new Set(books.map((b) => b.id));
  const subs = (data.subs || []).filter((x) => x?.id && known.has(x.bookId)).map((x) => ({ id: str(x.id, 80), bookId: x.bookId, name: str(x.name, 120) || 'Untitled', created: num(x.created), closed: !!x.closed }));
  const subIds = new Set(subs.map((x) => x.id));
  const images = (data.images || []).filter((x) => x?.id && /^data:image\/(png|jpeg|webp);base64,/.test(x.data)).map((x) => ({ id: str(x.id, 80), data: x.data }));
  const imageIds = new Set(images.map((x) => x.id));
  const clips = data.clips.filter((c) => c?.id && known.has(c.bookId)).map((c) => {
    const url = safeUrl(c.url), text = str(c.text), a = c.anchor;
    return { id: str(c.id, 80), bookId: c.bookId, subId: subIds.has(c.subId) ? c.subId : null, type: ['text', 'shot', 'note'].includes(c.type) ? c.type : 'text', text, note: str(c.note),
      underlines: (Array.isArray(c.underlines) ? c.underlines : []).filter((u) => u && u.s >= 0 && u.e > u.s && u.e <= text.length).map((u) => ({ s: u.s, e: u.e })),
      flag: ['star', 'ask', 'quote'].includes(c.flag) ? c.flag : null, url, pageKey: url ? pageKey(url) : '', title: str(c.title, 300),
      anchor: a && typeof a.exact === 'string' ? { exact: a.exact, prefix: str(a.prefix, 100), suffix: str(a.suffix, 100) } : null,
      scrollY: Number.isFinite(c.scrollY) ? c.scrollY : 0, imageId: imageIds.has(c.imageId) ? c.imageId : null, created: num(c.created), order: num(c.order) };
  });
  await restore({ books, subs, clips, images });
  return { books: books.length, clips: clips.length };
}
