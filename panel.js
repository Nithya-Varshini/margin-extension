import * as db from './db.js';
import { h, icon, logo, btn, ib, S, set, onSettings, toggle, permission, send, toast, oops, field, plural } from './ui.js';
import { clipCard, editing } from './cards.js';
const $ = (id) => document.getElementById(id), main = $('main'), foot = $('foot');
$('head').append(h('strong', {}, logo(30), 'Margin'), ib('books', 'My books', () => send('openApp', { hash: '#/books' }).catch(oops)), ib('set', 'Settings', () => send('openApp', { hash: '#/settings' }).catch(oops)), ib('close', 'Close sidebar', () => window.close()));
let view = 'clips', shot = null, limit = 40, turn = 0, picking = null; // the tab a screenshot is being chosen on
const go = (v) => { view = v; draw(); };

async function draw() {
  if (editing() && view === 'clips') return; const mine = ++turn;
  const [books, may] = [await db.listBooks(), await permission.has()]; const book = books.find((b) => b.id === S.activeBook) || books[0] || null;
  const clips = book ? (await db.listClips(book.id)).sort((a, b) => b.created - a.created) : []; if (mine !== turn) return;
  const y = main.scrollTop; main.replaceChildren(); foot.replaceChildren();
  if (view === 'new' || !book) return newBook(!book);
  if (view === 'shot') return shotSheet(book);
  const spine = (b) => h('i', { class: 'spine', style: { background: `var(--b${b.color})`, border: '1px solid var(--line)' } });
  main.append(h('button', { class: 'pickbook', 'aria-expanded': String(view === 'pick'), onclick: () => go(view === 'pick' ? 'clips' : 'pick') }, spine(book), h('span', {}, book.name), icon('down', 18)));
  if (view === 'pick') return main.append(h('div', { class: 'books' }, books.map((b) => h('button', { class: b.id === book.id ? 'on' : '', onclick: async () => { view = 'clips'; await set({ activeBook: b.id }); draw(); } }, spine(b), h('span', {}, b.name), h('small', { class: 'soft small' }, b.count))), h('button', { onclick: () => go('new') }, icon('plus', 18), h('span', {}, 'New book'))));
  if (!may) main.append(h('div', { class: 'ask' }, h('b', {}, 'Show the Save bar on every page'), h('p', { class: 'soft small' }, 'Right now Margin works only on a page after you click its icon there.'), btn('Allow on all sites', () => permission.ask().then(draw, oops), { kind: 'main' })));
  main.append(S.autoCollect ? h('div', { class: 'auto on' }, h('div', {}, h('b', {}, 'Auto-collect is on'), h('span', { class: 'soft small' }, 'Everything you select is saved here.')), h('button', { class: 'off', onclick: () => set({ autoCollect: false }).then(draw) }, 'Turn off'))
    : h('div', { class: 'auto' }, h('div', {}, h('b', {}, 'Auto-collect'), h('span', { class: 'soft small' }, 'Save every selection without asking.')), toggle(false, 'Auto-collect', (v) => set({ autoCollect: v }).then(draw))));
  if (!clips.length) main.append(h('div', { class: 'empty' }, logo(56, false), h('h2', {}, book.name + ' is ready'), h('p', { class: 'soft' }, 'Select some text on the page and press Save.')));
  else { main.append(...clips.slice(0, limit).map((c) => clipCard(c, { settled: draw }))); if (clips.length > limit) main.append(btn('Show older clips', () => { limit += 40; draw(); })); }
  foot.append(btn(picking ? 'Cancel screenshot' : 'Screenshot', capture, { ic: 'cam', kind: 'grow' }), btn('Open book', () => send('openApp', { hash: '#/book/' + book.id }).catch(oops), { kind: 'main grow' }));
  main.scrollTop = y;
}
function newBook(first) {
  const f = h('form', { class: 'sheet', onsubmit: async (e) => { e.preventDefault(); const name = new FormData(f).get('n').trim(); if (!name) return f.querySelector('input').focus(); try { const b = await db.createBook(name); view = 'clips'; await set({ activeBook: b.id }); draw(); } catch (x) { oops(x); } } },
    h('h2', {}, first ? 'Start your first book' : 'New book'), h('p', { class: 'soft' }, 'One topic per book works best.'), field('Book name', { name: 'n', placeholder: 'Biology final' }), h('div', { class: 'row' }, h('button', { class: 'btn main grow' }, 'Create'), !first && btn('Cancel', () => go('pick'), { kind: 'grow' })));
  main.append(f); f.querySelector('input').focus();
}
const activeTab = async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
async function crop(data, rect, viewWidth) {
  const img = new Image(); img.src = data; await img.decode();
  const k = img.width / viewWidth, c = document.createElement('canvas'); // screen pixels per page pixel, zoom included
  c.width = Math.max(1, Math.round(rect.w * k)); c.height = Math.max(1, Math.round(rect.h * k));
  c.getContext('2d').drawImage(img, rect.x * k, rect.y * k, rect.w * k, rect.h * k, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.92);
}
async function capture() {
  if (picking) return chrome.tabs.sendMessage(picking, { type: 'unpick' }).catch(() => { picking = null; draw(); });
  try {
    const tab = await activeTab();
    await chrome.scripting.insertCSS({ target: { tabId: tab.id }, files: ['content.css'] });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    picking = tab.id; draw();
    const chosen = await chrome.tabs.sendMessage(tab.id, { type: 'pick' }).catch(() => null);
    if (!chosen?.rect) return;
    let full;
    try {
      if ((await activeTab())?.id !== tab.id) return; // never capture a different tab
      full = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
    } finally { await chrome.tabs.sendMessage(tab.id, { type: 'show' }).catch(() => {}); }
    shot = { data: await crop(full, chosen.rect, chosen.viewWidth), url: tab.url || '', title: tab.title || '', scrollY: chosen.scrollY || 0, flag: null };
    picking = null; go('shot');
  } catch { toast(await permission.has() ? 'Chrome does not allow screenshots of this page' : 'Click the Margin icon on this page first', null, null, 'close'); }
  finally { if (picking) { picking = null; draw(); } }
}
function shotSheet(book) {
  const ta = h('textarea', { class: 'hand', rows: 1, placeholder: 'Write your note here' });
  const picks = ['star', 'ask', 'quote'].map((f) => h('button', { type: 'button', class: 'f-' + f, title: S.flagNames[f], 'aria-label': S.flagNames[f], 'aria-pressed': 'false', onclick: () => { shot.flag = shot.flag === f ? null : f; picks.forEach((p, i) => p.setAttribute('aria-pressed', String(['star', 'ask', 'quote'][i] === shot.flag))); } }, icon(f, 18)));
  main.append(h('div', { class: 'sheet' }, h('h2', {}, 'Save this screenshot'), h('div', { class: 'preview' }, h('img', { src: shot.data, alt: 'Preview of the captured page' })), h('label', { class: 'field' }, 'Your note', ta), h('div', { class: 'picks' }, picks),
    h('p', { class: 'soft' }, 'Saving to ' + book.name), h('div', { class: 'row' }, btn('Save', async () => { try { const { data, ...rest } = shot; const c = await db.addClip({ ...rest, type: 'shot', image: data, note: ta.value.trim(), bookId: book.id }); shot = null; go('clips'); toast('Screenshot saved', 'Undo', () => db.deleteClip(c.id).catch(oops)); } catch (e) { oops(e); } }, { kind: 'main grow' }), btn('Discard', () => { shot = null; go('clips'); }, { kind: 'grow' }))));
  ta.focus();
}
db.onChange(() => { if (view !== 'shot' && view !== 'new') draw(); }); onSettings(() => { if (view !== 'shot' && view !== 'new') draw(); }); draw().catch(oops);
