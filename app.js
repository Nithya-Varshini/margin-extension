import * as db from './db.js';
import { h, icon, logo, btn, ib, S, set, onSettings, themeNow, toggle, permission, send, toast, oops, menu, dialog, field, bookDialog, plural, download } from './ui.js';
import { clipCard, editing } from './cards.js';
import { makePdf } from './pdf.js';
const app = document.getElementById('app');
const DAY = 864e5, FLAG = { star: 'var(--star)', ask: 'var(--ask)', quote: 'var(--quote)' };
const run = (p) => Promise.resolve(p).catch(oops);
const dueText = (b) => { if (!b.exam) return ''; const n = Math.round((new Date(b.exam + 'T00:00') - new Date(new Date().toDateString())) / DAY); return n < 0 ? '' : n === 0 ? 'Exam is today' : n === 1 ? 'Exam is tomorrow' : `Exam in ${n} days`; };
const ago = (t) => { const n = Math.round((new Date(new Date().toDateString()) - new Date(new Date(t).toDateString())) / DAY); return n <= 0 ? 'Used today' : n === 1 ? 'Used yesterday' : n < 30 ? `Used ${n} days ago` : 'Used ' + new Date(t).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); };
let turn = 0, query = '', dragged = null, target = null, waiting = false;

const newBook = () => bookDialog(null, async (d) => { const b = await db.createBook(d.name, d); await set({ activeBook: b.id }); location.hash = '#/book/' + b.id; });

function rail(books, on) {
  const pick = (id, name, a, b) => h('button', { class: S.theme === id || (S.theme === 'auto' && themeNow() === id) ? 'on' : '', 'aria-pressed': String(themeNow() === id), title: name, onclick: () => (S.theme === 'auto' && themeNow() === id ? null : set({ theme: id }).then(draw)) }, h('i', { class: 'dot', style: { background: `linear-gradient(90deg,${a} 50%,${b} 50%)` } }), h('span', {}, name));
  return h('nav', { class: 'rail', 'aria-label': 'Margin' }, h('a', { class: 'brand', href: '#/books' }, logo(38), h('span', { class: 'word' }, 'Margin')),
    h('div', { style: { display: 'contents' } }, h('a', { class: 'nav' + (on === 'books' ? ' on' : ''), href: '#/books', title: 'My books' }, icon('books', 18), h('span', { class: 'word' }, 'My books')),
      h('div', { class: 'spines' }, books.map((b) => h('a', { class: 'spine' + (on === b.id ? ' on' : ''), href: '#/book/' + b.id, 'aria-current': on === b.id ? 'page' : null, style: { background: `var(--b${b.color})`, color: `var(--b${b.color}-o)` } }, h('b', {}, b.name), plural(b.count, 'clip'), b.flags.slice(0, 3).map((f, i) => h('i', { style: { top: 9 + i * 15 + 'px', background: FLAG[f] } })))), h('button', { class: 'nav', style: { width: '206px' }, onclick: newBook }, icon('plus', 18), 'New book'))),
    h('div', { class: 'themes' }, h('p', {}, S.theme === 'auto' ? 'Theme, matches your device' : 'Theme'), S.theme !== 'auto' && h('button', { title: 'Match my device', onclick: () => set({ theme: 'auto' }).then(draw) }, h('i', { class: 'dot', style: { background: 'linear-gradient(135deg,#E8EDF2 50%,#2C3947 50%)' } }), h('span', {}, 'Match my device')),
      pick('light', 'Nano light', '#E8EDF2', '#547A95'), pick('dark', 'Nano dark', '#2C3947', '#C2A56D'), pick('pop', 'Pop', '#6420AA', '#FF3EA5'), pick('scrible', 'Scrible', '#F7D6D0', '#4A4A4A'), h('a', { class: on === 'settings' ? 'on' : '', href: '#/settings', title: 'Settings' }, icon('set', 20), h('span', {}, 'Settings'))));
}
const head = (title, sub, ...acts) => h('header', { class: 'head' }, h('div', {}, h('h1', {}, title), sub && h('p', { class: 'soft' }, sub)), h('div', { class: 'acts' }, acts));
const searchBtn = () => btn('Search', () => { location.hash = '#/search'; }, { ic: 'search' });
const empty = (t, p, ...a) => h('div', { class: 'empty' }, logo(84, false), h('h2', {}, t), h('p', { class: 'soft' }, p), a);
function show(books, on, ...kids) { const old = app.querySelector('.scroll'), y = old?.scrollTop, x = old?.scrollLeft, key = location.hash.split('/').slice(0, 3).join('/'), sy = app.querySelector('.spines')?.scrollTop; app.replaceChildren(rail(books, on), h('main', { class: 'content' }, kids)); const s = app.querySelector('.scroll'); if (s && app.dataset.key === key) { s.scrollTop = y || 0; s.scrollLeft = x || 0; } app.dataset.key = key; if (sy) app.querySelector('.spines').scrollTop = sy; }

// The newest screenshots, stacked like photos with the latest on top
function stack(b) {
  if (!b.shots.length) return null;
  const photos = [...b.shots].reverse().map((id) => { const img = h('img', { alt: '' }); db.getImage(id).then((d) => { if (d) img.src = d; }); return img; });
  return h('div', { class: 'stack', 'aria-label': plural(b.shotCount, 'screenshot'), role: 'img' }, photos, b.shotCount > 3 && h('em', {}, '+' + (b.shotCount - 3)));
}

async function draw() {
  if (editing() || dragged) { waiting = true; return; } waiting = false;
  const mine = ++turn, [, page = 'books', id, clip] = location.hash.split('/');
  if (page === 'welcome') return welcome(id || '1');
  const books = await db.listBooks(); if (mine !== turn) return;
  if (page === 'book') { const b = books.find((x) => x.id === id); if (b) return bookPage(books, b, clip, mine); location.hash = '#/books'; return; }
  if (page === 'search') return searchPage(books, mine); if (page === 'settings') return settingsPage(books, mine);
  document.title = 'My books | Margin'; const total = books.reduce((a, b) => a + b.count, 0), stale = S.remind && total > 0 && Date.now() - Math.max(S.lastBackup, Math.min(...books.map((b) => b.created))) > 14 * DAY;
  show(books, 'books', head('My books', books.length ? `${plural(books.length, 'book')}, ${plural(total, 'clip')}. Saved on this computer.` : 'Saved on this computer.', books.length > 0 && searchBtn(), btn('New book', newBook, { ic: 'plus', kind: 'main' })),
    h('div', { class: 'scroll' }, stale && h('div', { class: 'banner' }, h('span', {}, S.lastBackup ? 'It has been over two weeks since your last backup.' : 'Your clips live only on this computer. Keep a backup file somewhere safe.'), btn('Export backup', backup, { kind: 'main' })),
      books.length ? h('div', { class: 'shelf' }, books.map((b) => h('a', { class: 'book', href: '#/book/' + b.id, style: { background: `var(--b${b.color})`, color: `var(--b${b.color}-o)` } }, h('b', {}, b.name), stack(b), h('span', {}, plural(b.count, 'clip'), h('small', {}, dueText(b) || ago(b.updated))), b.flags.map((f, i) => h('i', { style: { top: 24 + i * 36 + 'px', background: FLAG[f] } })))))
        : empty('Start with one topic', 'Make a book for something you are studying. Clips from every page land there.', btn('Make my first book', newBook, { kind: 'main' }))));
}

async function bookPage(books, book, focus, mine) {
  const [subs, clips] = [await db.listSubs(book.id), await db.listClips(book.id)]; if (mine !== turn) return;
  document.title = book.name + ' | Margin'; const board = S.view === 'board' && subs.length > 0;
  const move = async (c, subId) => { const old = { subId: c.subId, order: c.order }; try { await db.updateClip(c.id, { subId, order: Date.now() }); toast('Moved to ' + (subs.find((s) => s.id === subId)?.name || 'Others'), 'Undo', () => run(db.updateClip(c.id, old))); } catch (e) { oops(e); } };
  const listOf = (id) => clips.filter((c) => (subs.some((s) => s.id === c.subId) ? c.subId : null) === id);
  const place = (list, i) => { const a = list[i - 1]?.order, b = list[i]?.order; return a == null && b == null ? Date.now() : a == null ? b - 1000 : b == null ? a + 1000 : (a + b) / 2; };
  const shift = (c, d) => { const l = listOf(c.subId), i = l.findIndex((x) => x.id === c.id), rest = l.filter((x) => x.id !== c.id); if (i + d < 0 || i + d > rest.length) return; run(db.updateClip(c.id, { order: place(rest, i + d) })); };
  const ctx = { subs, move, shift, settled: () => waiting && draw(), drag: (c) => { dragged = c; }, drop: () => { slot.remove(); dragged = null; target = null; if (waiting) draw(); } };
  const slot = h('div', { class: 'slot' }, 'Drop here');
  const zone = (id, list) => {
    const z = h('div', { class: 'zone' }, list.length ? list.map((c) => clipCard(c, ctx)) : subs.length > 0 && h('div', { class: 'hint' }, id ? 'Drag clips here' : 'Clips without a subtopic go here'));
    z.addEventListener('dragover', (e) => { if (!dragged) return; e.preventDefault(); const cards = [...z.querySelectorAll('.clip')].filter((x) => x.dataset.id !== dragged.id), next = cards.find((x) => { const b = x.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; }); target = { id, i: next ? cards.indexOf(next) : cards.length }; if (slot.nextSibling !== (next || null) || slot.parentNode !== z) z.insertBefore(slot, next || null); });
    z.addEventListener('drop', async (e) => { if (!dragged || !target) return; e.preventDefault(); const c = dragged, t = target, old = { subId: c.subId, order: c.order }, rest = listOf(t.id).filter((x) => x.id !== c.id); dragged = null; slot.remove(); try { await db.updateClip(c.id, { subId: t.id, order: place(rest, t.i) }); if (t.id !== c.subId) toast('Moved to ' + (subs.find((s) => s.id === t.id)?.name || 'Others'), 'Undo', () => run(db.updateClip(c.id, old))); } catch (x) { oops(x); } draw(); });
    return z;
  };
  const section = (s, list, title) => { const shut = s?.closed && !board, more = s && ib('more', 'Subtopic options', () => menu(more, [{ ic: 'pen', label: 'Rename', do: () => dialog('Rename subtopic', '', field('Subtopic name', { value: s.name }), 'Save', (d) => { const v = d.querySelector('input').value.trim(); return v ? db.updateSub(s.id, { name: v }) : false; }) }, { ic: 'trash', label: 'Delete subtopic', danger: true, do: async () => { try { const snap = await db.deleteSub(s.id); toast(list.length ? 'Subtopic deleted. Its clips are still in this book.' : 'Subtopic deleted', 'Undo', () => run(db.restore(snap))); } catch (e) { oops(e); } } }]));
    return h('section', { class: 'sub', id: 's-' + (s?.id || 'others') }, title && h('header', {}, s && !board && h('button', { class: 'fold', 'aria-expanded': String(!shut), 'aria-label': (shut ? 'Show ' : 'Hide ') + title, onclick: () => run(db.updateSub(s.id, { closed: !s.closed })) }, icon('down', 18)), h('h2', {}, title), h('span', { class: 'soft', style: { paddingLeft: '4px' } }, list.length), more), !shut && zone(s?.id || null, list)); };
  // Subtopics oldest first, then everything else, headed "Others" once the book has a subtopic.
  const others = listOf(null), sections = subs.map((s) => section(s, listOf(s.id), s.name));
  sections.push(section(null, others, subs.length ? 'Others' : ''));
  const addSub = () => dialog('New subtopic', subs.length ? 'It goes below your older subtopics.' : 'Use subtopics to group the clips in this book.', field('Subtopic name', { placeholder: 'Enzymes' }), 'Add subtopic', async (d) => { const v = d.querySelector('input').value.trim(); if (!v) return false; const s = await db.createSub(book.id, v); setTimeout(() => document.getElementById('s-' + s.id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' }), 150); });
  const addNote = async () => { try { const c = await db.addClip({ bookId: book.id, type: 'note' }); await draw(); const el = document.getElementById('c-' + c.id); el?.scrollIntoView({ block: 'center' }); el?.edit(); } catch (e) { oops(e); } };
  const opts = ib('more', 'Book options', () => menu(opts, [{ ic: 'pen', label: 'Edit book', do: () => bookDialog(book, (d) => db.updateBook(book.id, d)) }, { ic: 'file', label: 'Download as PDF', do: () => run(asPdf(book, subs, listOf)) }, { ic: 'trash', label: 'Delete book', danger: true, do: async () => { try { const snap = await db.deleteBook(book.id); location.hash = '#/books'; toast(book.name + ' deleted', 'Undo', () => run(db.restore(snap).then(() => { location.hash = '#/book/' + book.id; }))); } catch (e) { oops(e); } } }]));
  const view = (v, l, ic) => h('button', { 'aria-pressed': String((board ? 'board' : 'column') === v), onclick: () => set({ view: v }).then(draw) }, icon(ic, 16), l);
  const info = [clips.length ? plural(clips.length, 'clip') + (book.pages ? ' from ' + plural(book.pages, 'page') : '') : 'No clips yet', dueText(book)].filter(Boolean).join('. ');
  const scroll = h('div', { class: 'scroll' }, !clips.length && !subs.length ? empty('Go and read something', 'Select text on any page and press Save. It will show up here.', btn('Save clips to this book', () => set({ activeBook: book.id }).then(() => toast('New clips now go to ' + book.name)), { kind: 'main' }))
    : board ? h('div', { class: 'board' }, sections) : h('div', { class: 'cols' }, h('div', { class: 'col' }, sections), subs.length > 0 && h('aside', { class: 'index', 'aria-label': 'Subtopics' }, h('b', {}, 'Subtopics'), h('span', { class: 'soft small', style: { paddingBottom: '6px' } }, 'Oldest first'), [...subs, { id: 'others', name: 'Others' }].map((s, i) => h('button', { class: i ? '' : 'on', data: { to: s.id }, onclick: () => document.getElementById('s-' + s.id).scrollIntoView({ behavior: 'smooth' }) }, h('span', {}, s.name), h('span', {}, listOf(s.id === 'others' ? null : s.id).length))))));
  show(books, book.id, head(book.name, info, subs.length > 0 && h('div', { class: 'vs', role: 'group', 'aria-label': 'View' }, view('board', 'Board', 'board'), view('column', 'One column', 'list')), searchBtn(), btn('Add note', addNote, { ic: 'pen' }), btn('New subtopic', addSub, { ic: 'plus', kind: 'main' }), opts), scroll);
  const spy = () => { const top = scroll.getBoundingClientRect().top + 60; let cur; for (const s of scroll.querySelectorAll('.sub')) if (s.getBoundingClientRect().top < top) cur = s.id.slice(2); if (scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 4 && scroll.scrollTop > 0) cur = [...scroll.querySelectorAll('.sub')].at(-1)?.id.slice(2); scroll.querySelectorAll('.index button').forEach((b) => b.classList.toggle('on', b.dataset.to === cur)); };
  if (!board) { scroll.addEventListener('scroll', spy, { passive: true }); if (scroll.scrollTop) spy(); }
  if (focus) { const c = clips.find((x) => x.id === focus), s = subs.find((x) => x.id === c?.subId); history.replaceState(null, '', '#/book/' + book.id); if (s?.closed) { await db.updateSub(s.id, { closed: false }); await draw(); } const el = document.getElementById('c-' + focus); el?.scrollIntoView({ block: 'center' }); el?.classList.add('found'); }
}
async function asPdf(book, subs, listOf) {
  const sections = [...subs.map((s) => ({ title: s.name, clips: listOf(s.id) })), { title: subs.length ? 'Others' : '', clips: listOf(null) }];
  for (const s of sections) s.clips = await Promise.all(s.clips.map(async (c) => (c.type === 'shot' ? { ...c, image: await db.getImage(c.imageId) } : c)));
  const pdf = await makePdf(book.name, sections, { handwriting: S.handwriting });
  download((book.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'Margin book') + '.pdf', pdf, 'application/pdf'); toast('PDF saved to Downloads');
}

async function searchPage(books, mine) {
  const all = await db.allClips(); if (mine !== turn) return; document.title = 'Search | Margin';
  const input = h('input', { type: 'search', 'aria-label': 'Search all clips', placeholder: 'Search all clips', value: query }), title = h('h1', {}, 'Search'), info = h('p', { class: 'soft' }), out = h('div', { class: 'col' });
  const find = () => {
    query = input.value; const words = query.toLowerCase().split(/\s+/).filter(Boolean), hit = words.length ? all.filter((c) => { const s = [c.text, c.note, c.title, books.find((b) => b.id === c.bookId)?.name].join(' ').toLowerCase(); return words.every((w) => s.includes(w)); }) : [];
    const groups = books.map((b) => [b, hit.filter((c) => c.bookId === b.id)]).filter((g) => g[1].length); title.textContent = words.length ? `Results for "${query.trim()}"` : 'Search'; info.textContent = !words.length ? 'Looks through your clips, notes and page titles.' : hit.length ? `${plural(hit.length, 'clip')} in ${plural(groups.length, 'book')}` : 'Nothing found. Try fewer or different words.';
    out.replaceChildren(...groups.map(([b, l]) => h('section', { class: 'sub' }, h('header', {}, h('h2', {}, h('a', { href: '#/book/' + b.id }, b.name)), h('span', { class: 'soft', style: { paddingLeft: '4px' } }, l.length)), h('div', { class: 'zone' }, l.slice(0, 50).map((c) => clipCard(c, { settled: () => waiting && draw() }))))));
  };
  input.addEventListener('input', find); show(books, 'search', h('header', { class: 'head' }, h('div', {}, title, info), h('div', { class: 'search' }, icon('search', 18), input)), h('div', { class: 'scroll' }, out)); find(); if (!document.querySelector('dialog[open]')) input.focus();
}

async function backup() { try { const d = await db.exportAll(); download('Margin backup ' + new Date().toLocaleDateString('en-CA') + '.json', JSON.stringify(d), 'application/json'); await set({ lastBackup: Date.now() }); toast('Backup saved to Downloads'); draw(); } catch (e) { oops(e); } }
async function settingsPage(books, mine) {
  const may = await permission.has(); if (mine !== turn) return; document.title = 'Settings | Margin';
  const line = (a, b, ...k) => h('div', { class: 'line' }, h('div', {}, h('b', {}, a), b && h('span', { class: 'soft small' }, b)), k), sw = (key, a, b) => line(a, b, toggle(S[key], a, (v) => run(set({ [key]: v }))));
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { try { let d; try { d = JSON.parse(await file.files[0].text()); } catch { throw new Error('This is not a Margin backup file.'); } const r = await db.importAll(d); toast(`Added ${plural(r.books, 'book')} and ${plural(r.clips, 'clip')}`); } catch (e) { oops(e); } file.value = ''; } });
  const addSite = () => dialog('Turn Margin off on a site', '', field('Website', { placeholder: 'mail.example.com' }), 'Add', (d) => { let v = d.querySelector('input').value.trim().toLowerCase(); try { v = new URL(/^[a-z]+:\/\//.test(v) ? v : 'https://' + v).hostname; } catch { v = ''; } if (!v) { d.querySelector('input').focus(); return false; } return set({ blocked: [...new Set([...S.blocked, v])] }).then(draw); });
  show(books, 'settings', head('Settings', ''), h('div', { class: 'scroll' },
    h('section', { class: 'box' }, h('h2', {}, 'Backup'), h('p', {}, 'Your clips live only on this computer. Removing Margin from Chrome deletes them.'), line('Last backup', S.lastBackup ? new Date(S.lastBackup).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : 'Never', file, btn('Import', () => file.click()), btn('Export backup', backup, { kind: 'main' })), sw('remind', 'Remind me every 2 weeks', 'A small reminder on My books, never a pop-up')),
    h('section', { class: 'box' }, h('h2', {}, 'Reading and notes'), sw('handwriting', 'Handwritten notes', 'Turn off to show your notes in the standard font'), line('Open books in one column', 'Turn off to start on the board', toggle(S.view === 'column', 'Open books in one column', (v) => run(set({ view: v ? 'column' : 'board' }))))),
    h('section', { class: 'box' }, h('h2', {}, 'Flags'), ['star', 'ask', 'quote'].map((f) => h('label', { class: 'line' }, h('span', { class: 'tick f-' + f }, icon(f, 16)), h('div', {}, h('b', {}, db.DEFAULTS.flagNames[f])), h('input', { value: S.flagNames[f], maxlength: 24, 'aria-label': 'Name for this flag', onchange: (e) => { const v = e.target.value.trim() || db.DEFAULTS.flagNames[f]; e.target.value = v; run(set({ flagNames: { ...S.flagNames, [f]: v } })); } })))),
    h('section', { class: 'box' }, h('h2', {}, 'On web pages'), line('Margin on all websites', may ? 'Allowed. The Save bar appears when you select text.' : 'Off. Margin works on a page after you click its icon there.', may ? btn('Turn off', () => permission.drop().then(draw, oops)) : btn('Allow', () => permission.ask().then(draw, oops), { kind: 'main' })), sw('popup', 'Show the Save bar when I select text', 'Turn off to save with the right-click menu or Alt+S'), sw('flagsOnPage', 'Show my flags on web pages', 'Marks the text you saved when you visit a page again')),
    h('section', { class: 'box' }, h('h2', {}, 'Sites where Margin is off'), S.blocked.map((s) => line(s, '', btn('Remove', () => set({ blocked: S.blocked.filter((x) => x !== s) }).then(draw)))), line('Add a site', 'Margin will not show anything there', btn('Add', addSite)))));
}

async function welcome(step) {
  document.title = 'Welcome to Margin'; const card = (n, t, p, ...k) => app.replaceChildren(h('main', { class: 'setup' }, h('div', { class: 'step' }, logo(48, false), h('span', { class: 'soft' }, `Step ${n} of 3`)), h('div', {}, h('h1', {}, t), h('p', { class: 'soft', style: { marginTop: '8px' } }, p)), k));
  if (step === '2') return card(2, 'Let Margin work on the pages you read', 'Chrome will ask you to allow Margin on all websites. Here is what it does with that.', h('ul', {}, ['Shows a small Save bar when you select text', 'Keeps every clip on this computer', 'Can be turned off for any site'].map((x) => h('li', {}, h('span', { class: 'tick' }, icon('check', 17)), x))), h('div', { class: 'acts' }, btn('Allow on all sites', () => permission.ask().then((ok) => { if (ok) location.hash = '#/welcome/3'; }, oops), { kind: 'main' }), btn('Only when I click it', () => { location.hash = '#/welcome/3'; })));
  if (step === '3') { const f = h('form', { onsubmit: async (e) => { e.preventDefault(); const v = f.querySelector('input').value.trim(); if (!v) return f.querySelector('input').focus(); try { const b = await db.createBook(v); await set({ activeBook: b.id, onboarded: true }); location.hash = '#/book/' + b.id; } catch (x) { oops(x); } }, style: { display: 'flex', flexDirection: 'column', gap: '26px' } }, field('Book name', { placeholder: 'Biology final' }), h('div', { class: 'acts' }, h('button', { class: 'btn main' }, 'Start my book'), btn('Skip for now', () => { set({ onboarded: true }); location.hash = '#/books'; }))); card(3, 'What are you studying first?', 'Each topic gets its own book. You can rename it later.', f, h('p', { class: 'soft small' }, 'Tip: click the puzzle icon in Chrome and pin Margin, so it is always one click away.')); return f.querySelector('input').focus(); }
  const tile = (id, name, bg, c, note, tag) => h('button', { class: 'tile', 'aria-pressed': String(S.theme === id || (S.theme === 'auto' && themeNow() === id)), style: { background: bg, color: c }, onclick: () => set({ theme: id === (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') ? 'auto' : id }).then(() => welcome('1')) }, h('div', {}, h('p', {}, 'Shade cools a street more than you would expect.'), h('div', { class: 'hand', style: { color: note } }, 'plant trees near the school!')), h('strong', {}, name, tag && h('small', {}, tag)));
  app.replaceChildren(h('main', { class: 'look' }, h('section', { class: 'left' }, h('div', { class: 'brand' }, logo(46), 'Margin'), h('div', {}, h('h1', {}, "Don't lose the things worth remembering."), h('p', {}, 'Save text from any page, flag it, and write your own note right on it.')), btn('Continue', () => { location.hash = '#/welcome/2'; })),
    h('section', { class: 'right' }, h('div', {}, h('h2', {}, 'Pick your look'), h('p', { class: 'soft', style: { fontSize: '17px', marginTop: '6px' } }, 'Nano follows your device, light by day and dark by night. You can change this any time.')), h('div', { class: 'tiles' }, tile('light', 'Nano light', '#FFFFFF', '#2C3947', '#3F637E', 'Light mode default'), tile('dark', 'Nano dark', '#2C3947', '#E8EDF2', '#EBD5A5', 'Dark mode default'), tile('pop', 'Pop', '#FFB5DA', '#2E0E52', '#6420AA'), tile('scrible', 'Scrible', '#F7D6D0', '#4A4A4A', '#8F3A53')))));
}
addEventListener('hashchange', () => { waiting = false; draw().catch(oops); });
let soon; const later = () => { clearTimeout(soon); soon = setTimeout(() => { const p = location.hash.split('/')[1]; if (p === 'welcome') return; if (p === 'settings' && document.activeElement?.tagName === 'INPUT') return; if (p === 'search' && document.activeElement?.type === 'search') return; draw().catch(oops); }, 30); };
db.onChange(later); onSettings(later); draw().catch(oops);
