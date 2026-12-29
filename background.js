import * as db from './db.js';

const ALL = { origins: ['<all_urls>'] };
const allowed = () => chrome.permissions.contains(ALL);

// The page script runs everywhere only after the person allows it
async function syncScripts(injectNow) {
  const has = await allowed();
  const old = await chrome.scripting.getRegisteredContentScripts({ ids: ['margin'] });
  if (old.length) await chrome.scripting.unregisterContentScripts({ ids: ['margin'] });
  if (!has) return;
  await chrome.scripting.registerContentScripts([{ id: 'margin', matches: ['http://*/*', 'https://*/*', 'file:///*'], js: ['content.js'], css: ['content.css'], runAt: 'document_idle' }]);
  if (injectNow) for (const t of await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] })) inject(t.id);
}
async function inject(tabId) {
  try {
    await chrome.scripting.insertCSS({ target: { tabId }, files: ['content.css'] });
    await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
    return true;
  } catch { return false; } // Chrome's own pages and the Web Store do not allow extensions
}
function menus() {
  chrome.contextMenus.removeAll(() => chrome.contextMenus.create({ id: 'save', title: 'Save to Margin', contexts: ['selection'] }));
}
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  menus(); await syncScripts(true);
  if (reason === 'install') chrome.tabs.create({ url: 'app.html#/welcome' });
});
chrome.runtime.onStartup.addListener(() => { db.setSettings({ autoCollect: false }); syncScripts(); menus(); });
chrome.permissions.onAdded.addListener(() => syncScripts(true));
chrome.permissions.onRemoved.addListener(() => syncScripts());

// The mark on a PDF links to an address that does not exist. Catch it and open that book.
chrome.tabs.onUpdated.addListener((tabId, { url }) => {
  const id = url?.match(/^https:\/\/margin\.invalid\/book\/([\w-]+)$/)?.[1];
  if (id) chrome.tabs.update(tabId, { url: chrome.runtime.getURL('app.html#/book/' + id) });
});

chrome.action.onClicked.addListener((tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId }).catch(() => {});
  inject(tab.id);
});
chrome.commands.onCommand.addListener(async (cmd, tab) => {
  if (cmd !== 'save-selection' || !tab?.id) return;
  await inject(tab.id);
  chrome.tabs.sendMessage(tab.id, { type: 'saveSelection' }).catch(() => {});
});
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (tab?.id > 0 && await inject(tab.id)) {
    const r = await chrome.tabs.sendMessage(tab.id, { type: 'saveSelection' }).catch(() => null);
    if (r?.ok) return;
  }
  const text = (info.selectionText || '').trim();
  if (text) await db.addClip({ bookId: (await activeBook()).id, text, url: info.pageUrl || tab?.url, title: tab?.title });
});

async function activeBook() {
  const { activeBook: id } = await db.getSettings();
  let b = id && await db.getBook(id);
  if (!b) { b = (await db.listBooks())[0] || await db.createBook('My first book'); await db.setSettings({ activeBook: b.id }); }
  return b;
}
export async function openApp(hash) {
  const url = chrome.runtime.getURL('app.html');
  const [ctx] = await chrome.runtime.getContexts({ contextTypes: ['TAB'] }).then((l) => l.filter((c) => c.documentUrl?.startsWith(url)));
  if (ctx) { await chrome.tabs.update(ctx.tabId, { active: true, url: url + hash }); chrome.windows.update(ctx.windowId, { focused: true }); }
  else await chrome.tabs.create({ url: url + hash });
}
const brief = ({ id, name, count }) => ({ id, name, count });

const handlers = {
  async init({ url }, sender) {
    const settings = await db.getSettings();
    const books = (await db.listBooks()).map(brief);
    const active = books.find((b) => b.id === settings.activeBook) || books[0] || null;
    const key = 'reveal' + sender.tab?.id;
    const reveal = (await chrome.storage.session.get(key))[key] || null;
    if (reveal) await chrome.storage.session.remove(key);
    return { settings, books, active, clips: await db.clipsForPage(url), reveal: reveal && await db.getClip(reveal) };
  },
  async save({ clip }) {
    const bookId = clip.bookId || (await activeBook()).id;
    const saved = await db.addClip({ ...clip, bookId });
    return { clip: saved, book: await db.getBook(bookId) };
  },
  async patch({ id, note, flag }) {
    const p = {}; if (typeof note === 'string') p.note = note.slice(0, 50000); if (flag !== undefined) p.flag = flag;
    return db.updateClip(id, p);
  },
  remove: ({ id }) => db.deleteClip(id),
  restore: ({ snap }) => db.restore(snap).then(() => true),
  async createBook({ name }) { const b = await db.createBook(name); await db.setSettings({ activeBook: b.id }); return b; },
  setActive: ({ id }) => db.setSettings({ activeBook: id }).then(() => true),
  openApp: ({ hash }) => openApp(hash || '#/books').then(() => true),
  async openSource({ id }) {
    const c = await db.getClip(id); if (!c?.url) return false;
    if (await allowed()) {
      const t = await chrome.tabs.create({ url: 'about:blank' });
      await chrome.storage.session.set({ ['reveal' + t.id]: id });
      await chrome.tabs.update(t.id, { url: c.url });
    } else {
      const w = (c.text || '').replace(/\s+/g, ' ').trim().split(' '), e = encodeURIComponent, enc = (x) => e(x.join(' ')).replace(/-/g, '%2D');
      const frag = !w[0] ? '' : (c.url.includes('#') ? '' : '#') + ':~:text=' + (w.length > 12 ? enc(w.slice(0, 5)) + ',' + enc(w.slice(-5)) : enc(w));
      await chrome.tabs.create({ url: c.url + frag });
    }
    return true;
  }
};
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  if (m.type === 'openPanel') { // must run straight away, while Chrome still counts it as a click
    chrome.sidePanel.open({ windowId: sender.tab.windowId }).then(() => reply({ ok: true }), () => reply({ ok: false }));
    return true;
  }
  const f = Object.hasOwn(handlers, m.type) && handlers[m.type];
  if (!f) return;
  Promise.resolve(f(m, sender)).then((data) => reply({ ok: true, data }), (e) => reply({ ok: false, error: e.message }));
  return true;
});
