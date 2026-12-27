// The clip card: saved text, the note merged at its end, underlines, a flag and a menu
import * as db from './db.js';
import { h, icon, ib, S, menu, closeMenu, toast, oops, send, dialog } from './ui.js';

export const editing = () => !!document.querySelector('.clip.editing');
const when = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function textNodes(c) { // splits the text where underlines begin and end
  const out = []; let at = 0;
  for (const u of [...(c.underlines || [])].sort((a, b) => a.s - b.s)) { if (u.s < at) continue; if (u.s > at) out.push(c.text.slice(at, u.s)); out.push(h('u', {}, c.text.slice(u.s, u.e))); at = u.e; }
  out.push(c.text.slice(at)); return out;
}
const run = (p) => Promise.resolve(p).catch(oops);

export function clipCard(c, ctx = {}) {
  const el = h('article', { class: 'clip' + (c.type === 'note' ? ' bare' : ''), id: 'c-' + c.id, data: { id: c.id } });
  const more = ib('more', 'Clip options', () => options(more)); more.classList.add('more');
  const top = h('div', { class: 'top' }, c.type === 'note' ? h('span', { class: 'src' }, icon('pen', 13), h('span', {}, 'Your note'))
    : c.url ? h('button', { class: 'src', title: 'Open the web page', onclick: () => run(send('openSource', { id: c.id })) }, icon(c.type === 'shot' ? 'cam' : 'link', 13), h('span', {}, c.title || c.url))
      : h('span', { class: 'src' }, h('span', {}, c.title || 'Saved ' + when(c.created))), more);
  const flag = h('button', { class: 'flag ' + (c.flag ? 'f-' + c.flag : 'none'), title: c.flag ? S.flagNames[c.flag] : 'Add a flag', 'aria-label': c.flag ? 'Flag: ' + S.flagNames[c.flag] : 'Add a flag', onclick: () => pickFlag(flag) }, icon(c.flag || 'mark', 15));
  el.append(top);
  let text;
  if (c.type === 'shot') {
    const img = h('img', { class: 'shot', alt: 'Screenshot of ' + (c.title || 'a web page'), loading: 'lazy' }); db.getImage(c.imageId).then((d) => { if (d) img.src = d; });
    img.addEventListener('click', () => { const d = h('dialog', { class: 'pic', 'aria-label': 'Screenshot', onclick: () => d.close(), onclose: () => d.remove() }, h('img', { src: img.src, alt: img.alt })); document.body.append(d); d.showModal(); }); el.append(img);
  } else if (c.type === 'text') {
    text = h('p', { class: 'text' }, textNodes(c)); el.append(text);
    if (c.text.length > 700) { text.classList.add('long'); const b = h('button', { class: 'expand', onclick: () => { b.textContent = text.classList.toggle('long') ? 'Show all' : 'Show less'; } }, 'Show all'); el.append(b); }
  }
  const slot = h('div', {}); el.append(slot, flag); drawNote();

  function drawNote() {
    el.classList.remove('editing');
    if (c.note) { const n = h('div', { class: 'note hand cut', tabindex: 0, role: 'button', 'aria-label': 'Your note: ' + c.note + '. Press Enter to edit.', onclick: () => edit(), onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); edit(); } } }, c.note); slot.replaceChildren(n); }
    else slot.replaceChildren(h('button', { class: 'addnote', onclick: () => edit() }, 'Write a note'));
  }
  function edit() {
    if (el.classList.contains('editing')) return;
    el.classList.add('editing'); let gone = false;
    const ta = h('textarea', { class: 'hand', rows: 1, 'aria-label': 'Your note', placeholder: 'Write your note here', value: c.note });
    const stop = async (keep) => { if (gone) return; gone = true; const v = ta.value.trim(); if (c.type === 'note' && !v && !c.note) { el.classList.remove('editing'); return run(db.deleteClip(c.id)); } if (keep && v !== c.note) { c.note = v; drawNote(); await run(db.updateClip(c.id, { note: v })); } else { drawNote(); ctx.settled?.(); } };
    ta.addEventListener('blur', () => stop(true)); ta.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); stop(false); } if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) stop(true); });
    slot.replaceChildren(ta); ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); el.scrollIntoView({ block: 'nearest' });
  }
  el.edit = edit;
  function pickFlag(at) { menu(at, [...['star', 'ask', 'quote'].map((f) => ({ label: S.flagNames[f], node: h('span', { class: 'f-' + f, style: { width: '28px', height: '28px', borderRadius: '8px', display: 'grid', placeItems: 'center' } }, icon(f, 15)), do: () => run(db.updateClip(c.id, { flag: f })) })), c.flag && { ic: 'close', label: 'Remove flag', do: () => run(db.updateClip(c.id, { flag: null })) }]); }
  function options(at) {
    menu(at, [c.url && { ic: 'link', label: 'Open the web page', do: () => run(send('openSource', { id: c.id })) }, { ic: 'pen', label: c.note ? 'Edit note' : 'Write a note', do: edit }, { ic: c.flag || 'mark', label: 'Change flag', do: () => pickFlag(at) },
      ctx.subs?.length > 0 && { ic: 'move', label: 'Move to a subtopic', do: () => menu(at, [{ cap: 'Move to' }, ...ctx.subs.filter((s) => s.id !== c.subId).map((s) => ({ ic: 'right', label: s.name, do: () => ctx.move(c, s.id) })), c.subId && { ic: 'right', label: 'Others', do: () => ctx.move(c, null) }]) },
      { ic: 'books', label: 'Move to another book', do: async () => { const l = (await db.listBooks()).filter((b) => b.id !== c.bookId); if (!l.length) return toast('Make another book first'); menu(at, [{ cap: 'Move to' }, ...l.map((b) => ({ ic: 'right', label: b.name, do: async () => { const old = { bookId: c.bookId, subId: c.subId }; await run(db.updateClip(c.id, { bookId: b.id, subId: null })); toast('Moved to ' + b.name, 'Undo', () => run(db.updateClip(c.id, old))); } }))]); } },
      ctx.shift && { ic: 'up', label: 'Move up', do: () => ctx.shift(c, -1) }, ctx.shift && { ic: 'dn', label: 'Move down', do: () => ctx.shift(c, 1) },
      c.type !== 'shot' && { ic: 'copy', label: 'Copy text', do: () => navigator.clipboard.writeText([c.text, c.note].filter(Boolean).join('\n\n')).then(() => toast('Copied'), oops) },
      { ic: 'trash', label: c.type === 'note' ? 'Delete note' : 'Delete clip', danger: true, do: async () => { try { const snap = await db.deleteClip(c.id); toast(c.type === 'note' ? 'Note deleted' : 'Clip deleted', 'Undo', () => run(db.restore(snap))); } catch (e) { oops(e); } } }]);
  }
  if (ctx.drag) {
    top.draggable = true;
    top.addEventListener('dragstart', (e) => { if (el.classList.contains('editing')) return e.preventDefault(); e.dataTransfer.setData('text/margin', c.id); e.dataTransfer.effectAllowed = 'move'; const b = el.getBoundingClientRect(); e.dataTransfer.setDragImage(el, e.clientX - b.left, e.clientY - b.top); ctx.drag(c); requestAnimationFrame(() => el.classList.add('drag')); });
    top.addEventListener('dragend', () => { el.classList.remove('drag'); ctx.drop?.(); });
  }
  if (text) text.addEventListener('mouseup', () => setTimeout(() => selectBar(c, text, edit), 0));
  return el;
}

// Select words in a saved clip to underline them or write a note
let bar; const closeBar = () => { bar?.remove(); bar = null; };
addEventListener('mousedown', (e) => { if (bar && !bar.contains(e.target)) closeBar(); }, true);
addEventListener('scroll', closeBar, true); addEventListener('keydown', (e) => { if (e.key === 'Escape') closeBar(); });
function selectBar(c, box, edit) {
  closeBar(); const s = getSelection(); if (!s.rangeCount || s.isCollapsed) return;
  const r = s.getRangeAt(0); if (!box.contains(r.startContainer) || !box.contains(r.endContainer)) return;
  const pos = (n, o) => { const x = document.createRange(); x.setStart(box, 0); x.setEnd(n, o); return x.toString().length; };
  let a = pos(r.startContainer, r.startOffset), b = pos(r.endContainer, r.endOffset); while (a < b && /\s/.test(c.text[a])) a++; while (b > a && /\s/.test(c.text[b - 1])) b--; if (a >= b) return;
  const hit = c.underlines.filter((u) => u.s < b && u.e > a), inside = hit.some((u) => u.s <= a && u.e >= b);
  const line = () => { closeBar(); s.removeAllRanges(); const rest = c.underlines.filter((u) => !hit.includes(u)); run(db.updateClip(c.id, { underlines: inside ? rest : [...rest, { s: Math.min(a, ...hit.map((u) => u.s)), e: Math.max(b, ...hit.map((u) => u.e)) }] })); };
  bar = h('div', { class: 'selbar', role: 'toolbar', 'aria-label': 'Selected words', onmousedown: (e) => e.preventDefault() }, h('button', { onclick: line }, icon('under', 16), inside ? 'Remove underline' : 'Underline'), h('button', { onclick: () => { closeBar(); s.removeAllRanges(); edit(); } }, icon('pen', 16), c.note ? 'Edit note' : 'Add note'));
  document.body.append(bar); const q = r.getBoundingClientRect(); bar.style.left = Math.max(8, Math.min(innerWidth - bar.offsetWidth - 8, q.left)) + 'px'; bar.style.top = (q.top > 60 ? q.top - 54 : q.bottom + 8) + 'px';
}
