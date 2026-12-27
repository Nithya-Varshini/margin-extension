// Small helpers shared by the sidebar and the full page
import { getSettings, setSettings } from './db.js';
const NS = 'http://www.w3.org/2000/svg';
const ICONS = {
  star: 'M12 3l2.7 5.6 6.3.9-4.5 4.3 1 6.2-5.5-3-5.5 3 1-6.2L3 9.5l6.3-.9z', ask: 'M9 9a3 3 0 1 1 4 2.8c-.8.4-1 1-1 2.2M12 18v.1', quote: 'M4 12h5v5H4zM4 12c0-3 1-5 4-6M14 12h5v5h-5zM14 12c0-3 1-5 4-6',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14M20 20l-4-4', cam: 'M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3zM12 10a3 3 0 1 0 0 6a3 3 0 1 0 0-6', plus: 'M5 12h14M12 5v14', under: 'M7 4v6a5 5 0 0 0 10 0V4M4 20q2-3 4 0t4 0 4 0 4 0', pen: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  link: 'M15 3h6v6M10 14L21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6', set: 'M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4M16 4a2 2 0 1 0 0 4a2 2 0 1 0 0-4M8 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4M14 16a2 2 0 1 0 0 4a2 2 0 1 0 0-4', down: 'M6 9l6 6 6-6', right: 'M9 6l6 6-6 6', close: 'M18 6L6 18M6 6l12 12', check: 'M20 6L9 17l-5-5',
  more: 'M5 12h.01M12 12h.01M19 12h.01', trash: 'M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2', books: 'M4 4h4v16H4zM10 4h4v16h-4zM16.5 5l3.5-1 3 15-3.5 1z', board: 'M4 4h4v16H4zM10 4h4v11h-4zM16 4h4v14h-4z', list: 'M4 5h16v5H4zM4 14h16v5H4z', mark: 'M7 4h10v16l-5-4-5 4z', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', move: 'M4 7h9M4 12h9M4 17h5M17 9v10M13 15l4 4 4-4', up: 'M12 19V5M6 11l6-6 6 6', dn: 'M12 5v14M6 13l6 6 6-6', file: 'M6 3h8l5 5v13H6zM14 3v5h5'
};
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'style') Object.assign(e.style, v); else if (k === 'data') Object.assign(e.dataset, v);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2).toLowerCase(), v); else if (k === 'value') e.value = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(9).filter((x) => x != null && x !== false)); return e;
}
export function icon(name, z = 17) {
  const s = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ width: z, height: z, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': name === 'more' ? 3.4 : 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', ICONS[name]); s.append(p); return s;
}
export function logo(z = 38, reversed = true) {
  const s = document.createElementNS(NS, 'svg'); for (const [k, v] of Object.entries({ width: z, height: z, viewBox: '0 0 64 64', fill: 'none', 'aria-hidden': 'true' })) s.setAttribute(k, v);
  const [a, m] = reversed ? ['--logo-a', '--logo-m'] : ['--rail', '--rail-t'];
  const add = (n, at, css) => { const x = document.createElementNS(NS, n); for (const k in at) x.setAttribute(k, at[k]); Object.assign(x.style, css); s.append(x); };
  add('rect', { width: 64, height: 64, rx: 15 }, { fill: `var(${a})` });
  add('path', { d: 'M17 35V16M17 23.5a7.5 7.5 0 0 1 15 0V35M32 23.5a7.5 7.5 0 0 1 15 0V35', 'stroke-width': 6.8, 'stroke-linecap': 'round' }, { stroke: `var(${m})` });
  add('path', { d: 'M14 48c4-5 8-5 12 0s8 5 12 0 8-5 12 0', 'stroke-width': 5, 'stroke-linecap': 'round' }, { stroke: 'var(--logo-w)' });
  return s;
}
export const btn = (label, onclick, { ic, kind = '', ...p } = {}) => h('button', { type: 'button', class: 'btn ' + kind, onclick, ...p }, ic && icon(ic), label);
export const ib = (ic, label, onclick, p = {}) => h('button', { type: 'button', class: 'ib', 'aria-label': label, title: label, onclick, ...p }, icon(ic, 19));
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export const toggle = (on, label, change) => h('button', { type: 'button', class: 'toggle', role: 'switch', 'aria-checked': String(!!on), 'aria-label': label, onclick: (e) => { const v = e.currentTarget.getAttribute('aria-checked') !== 'true'; e.currentTarget.setAttribute('aria-checked', String(v)); change(v); } });

// Theme: Nano follows the device unless the person picks one
export let S = await getSettings();
const dark = matchMedia('(prefers-color-scheme: dark)');
export const themeNow = () => (S.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : S.theme);
const paint = () => { document.documentElement.dataset.theme = themeNow(); document.documentElement.dataset.hand = S.handwriting ? 'on' : 'off'; };
const subs = new Set(); export const onSettings = (f) => subs.add(f);
paint(); dark.addEventListener('change', () => { paint(); subs.forEach((f) => f()); });
chrome.storage.onChanged.addListener((ch, area) => { if (area !== 'local') return; for (const k in ch) S[k] = ch[k].newValue; paint(); subs.forEach((f) => f()); });
export const set = (patch) => { Object.assign(S, patch); paint(); return setSettings(patch); };

export const permission = { has: () => chrome.permissions.contains({ origins: ['<all_urls>'] }), ask: () => chrome.permissions.request({ origins: ['<all_urls>'] }), drop: () => chrome.permissions.remove({ origins: ['<all_urls>'] }) };
export const send = async (type, data) => { const r = await chrome.runtime.sendMessage({ type, ...data }); if (!r?.ok) throw new Error(r?.error || 'Something went wrong.'); return r.data; };

const box = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.append(box); let tt;
export function toast(msg, label, act, ic = 'check') {
  clearTimeout(tt); const close = () => box.replaceChildren();
  box.replaceChildren(h('div', { class: 'toast' }, icon(ic, 18), h('span', {}, msg), label && h('button', { onclick: () => { close(); act(); } }, label)));
  tt = setTimeout(close, label ? 7000 : ic === 'close' ? 4000 : 2000);
}
export const oops = (e) => { console.error(e); toast(e?.message || 'That did not work. Please try again.', null, null, 'close'); };

let openMenu; export const closeMenu = () => { openMenu?.remove(); openMenu = null; };
export function menu(at, items) {
  closeMenu(); const from = document.activeElement;
  const m = h('div', { class: 'menu', role: 'menu', onkeydown: (e) => {
    const l = [...m.querySelectorAll('button')], i = l.indexOf(document.activeElement);
    if (e.key === 'Escape') { closeMenu(); from?.focus?.(); } if (e.key === 'ArrowDown') { e.preventDefault(); l[(i + 1) % l.length].focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); l[(i - 1 + l.length) % l.length].focus(); } } },
    items.filter(Boolean).map((i) => (i.cap ? h('div', { class: 'cap' }, i.cap) : h('button', { role: 'menuitem', class: i.danger ? 'danger' : '', onclick: () => { closeMenu(); i.do(); } }, i.node || icon(i.ic), h('span', {}, i.label)))));
  document.body.append(m); openMenu = m; const b = at.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, b.right - m.offsetWidth)) + 'px';
  m.style.top = (b.bottom + 6 + m.offsetHeight > innerHeight ? Math.max(8, b.top - m.offsetHeight - 6) : b.bottom + 6) + 'px'; m.querySelector('button')?.focus();
}
addEventListener('mousedown', (e) => { if (openMenu && !openMenu.contains(e.target)) closeMenu(); }, true);
addEventListener('scroll', (e) => { if (openMenu && !openMenu.contains(e.target)) closeMenu(); }, true);

export function dialog(title, text, body, ok, done, extra) {
  const d = h('dialog', { 'aria-label': title, onclose: () => d.remove() });
  d.append(h('form', { method: 'dialog', onsubmit: async (e) => { e.preventDefault(); try { if ((await done(d)) !== false) d.close(); } catch (x) { oops(x); } } },
    h('div', {}, h('h2', {}, title), text && h('p', { class: 'soft', style: { marginTop: '4px' } }, text)), body, h('div', { class: 'acts' }, extra, btn('Cancel', () => d.close()), h('button', { class: 'btn main' }, ok))));
  document.body.append(d); d.showModal(); d.querySelector('input')?.select(); return d;
}
export const field = (label, p = {}) => h('label', { class: 'field' }, label, h('input', { type: 'text', maxlength: 120, ...p }));
export function bookDialog(book, done) {
  let color = book?.color ?? 0; const today = new Date().toLocaleDateString('en-CA');
  const sw = [0, 1, 2].map((i) => h('button', { type: 'button', 'aria-label': 'Cover ' + (i + 1), 'aria-pressed': String(i === color), style: { background: `var(--b${i})` }, onclick: () => { color = i; sw.forEach((x, k) => x.setAttribute('aria-pressed', String(k === i))); } }));
  dialog(book ? 'Edit book' : 'New book', book ? '' : 'One topic per book works best.', [field('Book name', { name: 'name', value: book?.name || '', required: true, placeholder: 'Biology final' }), field('Exam or due date (optional)', { name: 'exam', type: 'date', value: book?.exam || '', min: book ? null : today }), h('div', { class: 'field' }, 'Cover', h('div', { class: 'swatches' }, sw))],
    book ? 'Save' : 'Create book', (d) => { const f = new FormData(d.querySelector('form')), name = f.get('name').trim(); if (!name) { d.querySelector('input').focus(); return false; } return done({ name, exam: f.get('exam'), color }); });
}
export function download(name, data, type) { const a = h('a', { href: URL.createObjectURL(new Blob([data], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
