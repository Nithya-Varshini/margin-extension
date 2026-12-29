// Lays a book out and has Chrome's print engine save it, so text stays text and pictures stay pictures
import { h, logo, download } from './ui.js';

// PDF viewers will not open extension pages, so the mark links to an address that does not exist.
// background.js catches it and opens the book.
const MARK = 'https://margin.invalid/book/';

// sections: [{ title, clips }], where a screenshot clip carries its picture in `image`
// The debugger permission is used only here: on this tab, to make the PDF without the print window
async function toPdf() {
  const target = { tabId: (await chrome.tabs.getCurrent()).id };
  await chrome.debugger.attach(target, '1.3');
  try {
    const { data } = await chrome.debugger.sendCommand(target, 'Page.printToPDF', { printBackground: true, preferCSSPageSize: true });
    return Uint8Array.from(atob(data), (x) => x.charCodeAt(0));
  } finally { await chrome.debugger.detach(target).catch(() => {}); }
}

// Returns true once the file is downloaded, false if the print window had to be opened instead
export async function savePdf(book, sections, { handwriting = true } = {}) {
  document.getElementById('print')?.remove();
  const clip = (c) => h('article', {},
    c.type === 'text' && h('blockquote', {}, c.text),
    c.type === 'shot' && c.image && h('img', { src: c.image, alt: 'Screenshot' }),
    c.note && h('p', { class: handwriting ? 'mine hw' : 'mine' }, c.note),
    c.url && h('a', { class: 'from', href: c.url }, 'Source: ' + (c.title || c.url)));
  const body = [h('h1', {}, book.name), sections.filter((s) => s.clips.length).map((s) => h('section', {}, s.title && h('h2', {}, s.title), s.clips.map(clip)))];
  // With no page margin Chrome has nowhere to print its date, title and address. The empty table head
  // and foot repeat on every page, giving the top and bottom space instead and keeping room for the mark
  const sheet = h('div', { id: 'print' },
    h('table', {}, h('thead', {}, h('tr', {}, h('td', {}))), h('tbody', {}, h('tr', {}, h('td', {}, body))), h('tfoot', {}, h('tr', {}, h('td', {})))),
    h('a', { class: 'mark', href: MARK + book.id }, logo(18, false), 'Saved with Margin. Open this book'));
  document.body.append(sheet);
  await Promise.all(['400 16px Outfit', '600 16px Outfit', '16px "Gochi Hand"'].map((f) => document.fonts.load(f).catch(() => {})));
  await Promise.all([...sheet.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
  const name = book.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'Margin book';
  const title = document.title;
  document.title = name; // becomes the title of the PDF, and the file name in the print window
  const done = () => { sheet.remove(); document.title = title; };
  try {
    download(name + '.pdf', await toPdf(), 'application/pdf');
    done(); return true;
  } catch (e) { // another tool may be debugging this tab
    console.warn(e);
    addEventListener('afterprint', done, { once: true });
    print(); return false;
  }
}
