// Runs on web pages: the save bar, page flags, highlights and notes.
(() => {
  if (window.__margin) { window.__margin.refresh(); return; }
  const THEMES = {
    light: { bar: '#2C3947', on: '#FFFFFF', card: '#FFFFFF', bg: '#E8EDF2', text: '#2C3947', soft: '#4B6478', line: '#C6D3DE', acc: '#C2A56D', onAcc: '#2C3947', note: '#3F637E', sel: '#EFE4CC', act: '#E3CB98', star: ['#8C6A2F', '#FFFFFF'], ask: ['#8DB4D0', '#1D2731'], quote: ['#E3CB98', '#1D2731'] },
    dark: { bar: '#1D2731', on: '#E8EDF2', card: '#3A4A5B', bg: '#2C3947', text: '#E8EDF2', soft: '#C3D0DB', line: '#5A7086', acc: '#C2A56D', onAcc: '#1D2731', note: '#EBD5A5', sel: '#5B6E81', act: '#E3CB98', star: ['#EBD5A5', '#1D2731'], ask: ['#8FC1E3', '#1D2731'], quote: ['#A07C3E', '#1D2731'] },
    pop: { bar: '#6420AA', on: '#FFFFFF', card: '#FFFFFF', bg: '#FFE3F1', text: '#2E0E52', soft: '#5C2A78', line: '#FF7ED4', acc: '#FF3EA5', onAcc: '#2E0E52', note: '#6420AA', sel: '#FFD6EC', act: '#FFB5DA', star: ['#B5005F', '#FFFFFF'], ask: ['#A970E8', '#2E0E52'], quote: ['#2E0E52', '#FFFFFF'] },
    scrible: { bar: '#4A4A4A', on: '#FFF5F5', card: '#FFF5F5', bg: '#F7D6D0', text: '#4A4A4A', soft: '#665557', line: '#E2B4BD', acc: '#D98C9C', onAcc: '#2E2A2B', note: '#8F3A53', sel: '#F7D6D0', act: '#F7D6D0', star: ['#8F3A53', '#FFFFFF'], ask: ['#B9735F', '#2E2A2B'], quote: ['#8A7285', '#FFFFFF'] }
  };
  const ICON = {
    star: ['M12 3l2.7 5.6 6.3.9-4.5 4.3 1 6.2-5.5-3-5.5 3 1-6.2L3 9.500l6.3-.9z'], ask: ['M9 9a3 3 0 1 1 4 2.800c-.8.4-1 1-1 2.200M12 18v.1'], quote: ['M4 12h5v5H4zM4 12c0-3 1-5 4-6M14 12h5v5h-5zM14 12c0-3 1-5 4-6'],
    down: ['M6 9l6 6 6-6'], plus: ['M5 12h14M12 5v14'], check: ['M20 6L9 17l-5-5'], close: ['M18 6L6 18M6 6l12 12'], mark: ['M7 4h10v16l-5-4-5 4z'], alert: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'M12 8v4M12 16v.1']
  };
  const CSS_TEXT = `
  :host{all:initial}*{box-sizing:border-box;margin:0}
  .r{position:fixed;inset:0;pointer-events:none;z-index:2147483647;font:400 16px/1.4 "Margin Outfit",system-ui,sans-serif;color:var(--text)}
  .r>*,.edge>*{pointer-events:auto}
  button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
  button:focus-visible,textarea:focus-visible,input:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
  svg{display:block;flex:none}
  .bar,.toast,.note,.menu{border:1px solid var(--line);box-shadow:0 6px 24px rgba(0,0,0,.28)}
  .bar{position:absolute;display:flex;align-items:center;height:40px;padding:0 3px;border-radius:11px;font-size:14px;background:var(--bar);color:var(--on);animation:in .14s ease-out}
  .bar>button{height:32px;display:flex;align-items:center;justify-content:center;border-radius:8px}
  .bar>button:hover{background:rgba(255,255,255,.12)}
  .bar .save{gap:6px;padding:0 8px 0 6px;font-weight:600;white-space:nowrap;max-width:170px}
  .bar .save span{overflow:hidden;text-overflow:ellipsis}
  .bar i{width:1px;height:20px;background:currentColor;opacity:.3}
  .fl{width:30px}.fl b{width:22px;height:22px;border-radius:6px;display:grid;place-items:center;transition:transform .12s}.fl:hover b{transform:translateY(-2px)}
  .menu{position:absolute;width:290px;max-height:330px;overflow:auto;padding:10px;border-radius:16px;background:var(--card);color:var(--text)}
  .menu>button{display:flex;align-items:center;gap:12px;width:100%;min-height:46px;padding:0 12px;border-radius:10px;text-align:left}
  .menu>button:hover{background:var(--sel)}.menu .on{background:var(--sel)}.menu span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500}.menu small{font-size:14px;color:var(--soft)}
  .spine{width:14px;height:24px;border-radius:4px 2px 2px 4px;background:var(--acc);flex:none}
  form{display:flex;gap:8px;padding:6px}input{flex:1;min-width:0;height:44px;padding:0 12px;border:2px solid var(--acc);border-radius:12px;background:var(--card);color:var(--text);font:inherit}
  .btn{min-height:44px;padding:0 16px;border-radius:12px;font-weight:600;white-space:nowrap}.main{background:var(--acc);color:var(--onAcc)}.alt{background:var(--card);color:var(--text)}
  .toast{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;min-height:56px;max-width:calc(100vw - 32px);padding:0 10px 0 18px;border-radius:14px;background:var(--bar);color:var(--on);animation:up .22s ease-out}
  .toast span{padding:0 8px 0 4px}.toast span:last-child{padding-right:12px}.toast button{min-height:44px;padding:0 10px;font-weight:600;color:var(--act);white-space:nowrap}
  .edge{position:absolute;right:0;top:0}
  .flag{position:absolute;right:0;display:flex;align-items:center;gap:8px;height:38px;width:34px;padding:0 9px;border-radius:10px 0 0 10px;overflow:hidden;white-space:nowrap;font-size:15px;font-weight:600;transition:width .18s ease-out}
  .flag:hover,.flag:focus-visible,.flag.open{width:var(--w)}.flag.new{animation:pop .5s cubic-bezier(.2,1.5,.4,1)}
  .note{position:absolute;right:20px;width:310px;max-width:calc(100vw - 40px);padding:8px;border-radius:16px;font-size:14px;background:var(--bar);animation:in .16s ease-out}
  .page{padding:10px 12px;border-radius:10px;background:var(--card);max-height:36vh;overflow:auto}
  .note .txt{font-size:15px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden}
  .note .btn,.note .text{min-height:36px}.note .pick{width:36px;height:36px;border-radius:10px}.note .pick b{width:24px;height:24px}
  .txt{font-size:20px;line-height:1.45;white-space:pre-wrap;overflow-wrap:anywhere}
  textarea{display:block;width:100%;margin-top:6px;border:0;outline:0;resize:none;background:none;color:var(--note);font:400 17px/1.25 "Margin Hand",cursive;field-sizing:content;min-height:30px}
  textarea:focus-visible{outline:0}.plain textarea{font:400 15px/1.4 "Margin Outfit",system-ui,sans-serif}textarea::placeholder{color:var(--soft);opacity:.85;font-family:"Margin Outfit",system-ui,sans-serif;font-size:16px}
  .row{display:flex;align-items:center;gap:6px;padding-top:8px}.row .btn{flex:1}.pick{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--card);border:2px solid transparent}.pick[aria-pressed=true]{border-color:var(--acc)}.pick b{width:28px;height:28px;border-radius:8px;display:grid;place-items:center}
  .text{color:var(--on);min-height:44px;padding:0 8px;font-weight:500}
  .gone{position:absolute;right:24px;bottom:24px;width:420px;max-width:calc(100vw - 32px);padding:24px;border-radius:22px;background:var(--bg);border:1px solid var(--line);display:flex;flex-direction:column;gap:14px}
  .gone h2{font-size:19px;font-weight:600;display:flex;gap:10px;align-items:center}.gone p{color:var(--soft)}.gone .btn.main{background:var(--bar);color:var(--on)}
  .picker{position:absolute;inset:0;overflow:hidden;cursor:crosshair;touch-action:none;user-select:none}
  .picker .box{position:absolute;width:0;height:0;outline:2px solid #C2A56D;box-shadow:0 0 0 200vmax rgba(10,16,24,.4);pointer-events:none}
  .picker .tip{position:absolute;left:50%;top:12px;transform:translateX(-50%);padding:8px 14px;border-radius:10px;background:#1D2731;color:#fff;font-size:14px;white-space:nowrap;pointer-events:none}
  @keyframes in{from{opacity:0;transform:translateY(5px)}}@keyframes up{from{opacity:0;transform:translate(-50%,16px)}}@keyframes pop{from{transform:translateX(100%)}}
  @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;

  const NS = 'http://www.w3.org/2000/svg';
  const svg = (name, z = 16, color = 'currentColor') => {
    const s = document.createElementNS(NS, 'svg');
    for (const [k, v] of Object.entries({ width: z, height: z, viewBox: '0 0 24 24', fill: 'none', stroke: color, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
    for (const d of ICON[name]) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); }
    return s;
  };
  const el = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) { if (v == null) continue; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') Object.assign(e.style, v); else e.setAttribute(k, v); }
    e.append(...kids.filter((x) => x != null)); return e;
  };
  const host = document.createElement('div'); host.id = 'margin-extension';
  const shadow = host.attachShadow({ mode: 'open' });
  const sheet = new CSSStyleSheet(); sheet.replaceSync(CSS_TEXT); shadow.adoptedStyleSheets = [sheet];
  const root = el('div', { class: 'r' }), edge = el('div', { class: 'edge' }); root.append(edge); shadow.append(root);
  document.documentElement.append(host);

  let S = null, books = [], active = null, clips = [], bar = null, menu = null, toastEl = null, card = null, gone = null, toastTimer, lastAuto = '';
  const alive = () => !!chrome.runtime?.id;
  const send = async (type, data = {}) => {
    if (!alive()) { die(); throw new Error('Margin was updated. Reload this page.'); }
    const r = await chrome.runtime.sendMessage({ type, ...data });
    if (!r?.ok) throw new Error(r?.error || 'Something went wrong.');
    return r.data;
  };
  const die = () => { host.remove(); try { CSS.highlights.delete('margin-clip'); CSS.highlights.delete('margin-now'); } catch {} };
  const fail = (e) => toast(e.message || 'That did not work. Please try again.', [], 4000);
  const on = () => S && !S.blocked.includes(location.hostname);

  (async () => { // fonts are loaded as data so a site's own rules cannot block them
    for (const [name, file, weight] of [['Margin Outfit', 'outfit-400', '400'], ['Margin Outfit', 'outfit-500', '500'], ['Margin Outfit', 'outfit-600', '600'], ['Margin Hand', 'gochi-hand', '400']])
      try { document.fonts.add(await new FontFace(name, await (await fetch(chrome.runtime.getURL(`fonts/${file}.woff2`))).arrayBuffer(), { weight }).load()); } catch {}
  })();
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let T = THEMES.light;
  function paint() {
    T = THEMES[S.theme === 'auto' ? (dark.matches ? 'dark' : 'light') : S.theme] || THEMES.light;
    for (const [k, v] of Object.entries(T)) if (typeof v === 'string') root.style.setProperty('--' + k, v);
    root.classList.toggle('plain', !S.handwriting);
  }
  dark.addEventListener('change', () => S && paint());

  // ---------- Finding text on the page. Spaces are ignored so small layout changes do not matter.
  function flatten() {
    const parts = []; let str = '';
    const w = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|TEMPLATE)$/.test(n.parentNode?.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
    for (let n; (n = w.nextNode());) { const t = n.data.replace(/\s+/g, ''); if (t) { parts.push({ n, s: str.length, e: str.length + t.length }); str += t; } }
    return { str, parts };
  }
  const bare = (s) => s.replace(/\s+/g, '').length;
  function describe(range) {
    const { str, parts } = flatten(); let s = -1, e = -1;
    for (const p of parts) {
      if (!range.intersectsNode(p.n)) { if (s >= 0) break; continue; }
      const a = p.n === range.startContainer ? bare(p.n.data.slice(0, range.startOffset)) : 0;
      const b = p.n === range.endContainer ? bare(p.n.data.slice(0, range.endOffset)) : p.e - p.s;
      if (b > a) { if (s < 0) s = p.s + a; e = p.s + b; }
    }
    return s < 0 ? null : { exact: str.slice(s, e).slice(0, 50000), prefix: str.slice(Math.max(0, s - 40), s), suffix: str.slice(e, e + 40) };
  }
  function locate(anchor, flat) {
    if (!anchor?.exact) return null;
    const { str, parts } = flat; let best = -1, score = -1;
    for (let i = str.indexOf(anchor.exact), k = 0; i >= 0 && k < 300; i = str.indexOf(anchor.exact, i + 1), k++) {
      let q = 0; const end = i + anchor.exact.length;
      while (q < anchor.prefix.length && str[i - 1 - q] === anchor.prefix[anchor.prefix.length - 1 - q]) q++;
      let r = 0; while (r < anchor.suffix.length && str[end + r] === anchor.suffix[r]) r++;
      if (q + r > score) { score = q + r; best = i; }
    }
    if (best < 0) return null;
    const at = (pos, isEnd) => {
      const p = parts.find((x) => (isEnd ? pos > x.s && pos <= x.e : pos >= x.s && pos < x.e)); let left = pos - p.s;
      for (let i = 0; i < p.n.data.length; i++) { if (/\s/.test(p.n.data[i])) continue; if (isEnd) { if (--left === 0) return [p.n, i + 1]; } else { if (left === 0) return [p.n, i]; left--; } }
      return [p.n, p.n.data.length];
    };
    const range = document.createRange(); range.setStart(...at(best)); range.setEnd(...at(best + anchor.exact.length, true)); return range;
  }

  // ---------- Highlights and page flags
  let ranges = new Map(), flagEls = new Map(), sig = '';
  function mark() {
    ranges = new Map();
    if (on() && S.flagsOnPage && clips.length) { const flat = flatten(); for (const c of clips) { const r = locate(c.anchor, flat); if (r) ranges.set(c.id, r); } }
    if (globalThis.CSS?.highlights && globalThis.Highlight) CSS.highlights.set('margin-clip', new Highlight(...ranges.values()));
    sig = ''; place();
  }
  let queued = false;
  const place = () => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; drawEdge(); }); };
  function drawEdge() {
    if (!alive()) return die();
    const spots = [];
    for (const c of clips) { const r = ranges.get(c.id); if (!r) continue; const b = r.getBoundingClientRect(); if (!b.height && !b.width) continue; if (b.bottom > 0 && b.top < innerHeight) spots.push({ c, y: Math.max(8, Math.min(innerHeight - 46, b.top - 6)) }); }
    spots.sort((a, b) => a.y - b.y);
    const groups = []; for (const s of spots) { const g = groups.at(-1); if (g && s.y - g.y < 42) g.list.push(s.c); else groups.push({ y: s.y, list: [s.c] }); }
    const now = groups.map((g) => g.list.map((c) => c.id + c.flag).join()).join('|') + S?.theme;
    if (now !== sig) {
      sig = now; edge.replaceChildren(); flagEls.clear();
      for (const g of groups) {
        const c = g.list[0], many = g.list.length > 1, f = c.flag, [bg, fg] = f ? T[f] : [T.bar, T.on];
        const name = many ? g.list.length + ' clips' : f ? S.flagNames[f] : 'Saved';
        const b = el('button', { class: 'flag' + (fresh === c.id ? ' new' : ''), 'aria-label': many ? name + ' here' : name + ': ' + c.text.slice(0, 60), style: { background: bg, color: fg }, onclick: (ev) => { ev.stopPropagation(); many ? stack(g.list, b) : openCard(c); } }, svg(f || 'mark', 16), name);
        b.style.setProperty('--w', Math.min(230, 52 + name.length * 9) + 'px'); edge.append(b); flagEls.set(g, b); g.el = b;
      }
      edge.groups = groups;
    }
    (edge.groups || []).forEach((g, i) => { if (groups[i]) g.el.style.top = groups[i].y + 'px'; });
    if (bar?.at) putBar();
    if (card?.clip) putCard();
  }
  let fresh = null;
  function stack(list, near) {
    closeMenu(); const y = near.getBoundingClientRect().bottom + 6;
    menu = el('div', { class: 'menu', style: { right: '12px', top: Math.min(y, innerHeight - 60 - Math.min(list.length, 5) * 48) + 'px' } }, ...list.map((c) => el('button', { onclick: () => { closeMenu(); openCard(c); } }, svg(c.flag || 'mark', 16), el('span', {}, c.text))));
    root.append(menu);
  }
  addEventListener('scroll', place, { passive: true, capture: true }); addEventListener('resize', place, { passive: true });

  // ---------- The save bar
  const selected = () => { const s = getSelection(); return s && !s.isCollapsed && s.rangeCount && s.toString().trim().length > 1 ? s : null; };
  const editable = (n) => { const e = n?.nodeType === 1 ? n : n?.parentElement; return !!e?.closest?.('input,textarea,select,[contenteditable=""],[contenteditable=true],[role=textbox]'); };
  const closeMenu = () => { menu?.remove(); menu = null; };
  const closeBar = () => { bar?.remove(); bar = null; closeMenu(); };
  const flagIcon = (f) => el('b', { style: { background: T[f][0], color: T[f][1] } }, svg(f, 15));
  function logo() {
    const s = document.createElementNS(NS, 'svg'); for (const [k, v] of Object.entries({ width: 18, height: 18, viewBox: '0 0 64 64', fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v);
    const add = (n, a) => { const x = document.createElementNS(NS, n); for (const k in a) x.setAttribute(k, a[k]); s.append(x); };
    add('rect', { width: 64, height: 64, rx: 15, fill: T.on }); add('path', { d: 'M15 36V15M15 23.5a8.5 8.5 0 0 1 17 0V36M32 23.5a8.5 8.5 0 0 1 17 0V36', stroke: T.bar, 'stroke-width': 8 }); add('path', { d: 'M13 51c6-6 13-6 19 0s13 6 19 0', stroke: T.acc, 'stroke-width': 7 });
    return s;
  }
  function showBar() {
    closeBar(); const s = selected(); if (!s) return;
    const range = s.getRangeAt(0).cloneRange(); if (editable(range.commonAncestorContainer)) return;
    bar = el('div', { class: 'bar', role: 'toolbar', 'aria-label': 'Margin', onmousedown: (e) => e.preventDefault() },
      el('button', { class: 'save', title: 'Save to ' + (active?.name || 'a new book'), onclick: () => save(null) }, logo(), el('span', {}, 'Save to ' + (active?.name || 'a new book'))), el('i'),
      ...['star', 'ask', 'quote'].map((f) => el('button', { class: 'fl', title: S.flagNames[f], 'aria-label': 'Save and flag: ' + S.flagNames[f], onclick: () => save(f) }, flagIcon(f))), el('i'),
      el('button', { class: 'fl', title: 'Choose another book', 'aria-label': 'Choose another book', onclick: pickBook }, svg('down', 15)));
    bar.at = range; root.append(bar); putBar();
  }
  function putBar() {
    const rs = bar.at.getClientRects(), b = rs[rs.length - 1] || bar.at.getBoundingClientRect(), left = Math.min(...[...rs].filter((x) => x.width > 1 && Math.abs(x.bottom - b.bottom) < 8).map((x) => x.left), b.left), all = bar.at.getBoundingClientRect(), w = bar.offsetWidth;
    if (all.bottom < 0 || all.top > innerHeight) { bar.style.visibility = 'hidden'; return; }
    bar.style.visibility = ''; let y = b.bottom + 8; if (y + 48 > innerHeight) y = Math.max(8, all.top - 48);
    bar.style.left = Math.max(8, Math.min(innerWidth - w - 16, left)) + 'px'; bar.style.top = y + 'px';
  }
  function pickBook() {
    if (menu) return closeMenu();
    const b = bar.getBoundingClientRect();
    menu = el('div', { class: 'menu', onmousedown: (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault(); } },
      ...books.slice(0, 30).map((k) => el('button', { class: k.id === active?.id ? 'on' : '', onclick: () => { active = k; send('setActive', { id: k.id }).catch(() => {}); save(null); } }, el('i', { class: 'spine' }), el('span', {}, k.name), el('small', {}, String(k.count)))),
      el('button', { onclick: newBook }, svg('plus', 18), el('span', {}, 'New book')));
    root.append(menu); const h = menu.offsetHeight, up = b.bottom + 8 + h > innerHeight;
    menu.style.top = (up ? Math.max(8, b.top - h - 8) : b.bottom + 8) + 'px'; menu.style.left = Math.max(8, b.right - 290) + 'px';
  }
  function newBook() {
    const input = el('input', { 'aria-label': 'Book name', placeholder: 'Book name', maxlength: 120 });
    input.addEventListener('keydown', (e) => e.stopPropagation());
    menu.replaceChildren(el('form', { onsubmit: async (e) => { e.preventDefault(); if (!input.value.trim()) return input.focus(); try { const b = await send('createBook', { name: input.value }); active = { id: b.id, name: b.name, count: 0 }; books.unshift(active); await save(null); } catch (x) { fail(x); } } }, input, el('button', { class: 'btn main' }, 'Save')));
    input.focus({ preventScroll: true });
  }
  async function save(flag, quiet) {
    const s = getSelection(), range = bar?.at || (selected() && s.getRangeAt(0).cloneRange()); if (!range) return false;
    const anchor = describe(range);
    let text = (selected() ? s.toString() : range.toString()).replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    if (!text) return false;
    if (!active && !quiet && bar && !menu) { pickBook(); newBook(); return false; }
    closeBar();
    try {
      const { clip, book } = await send('save', { clip: { text, anchor, flag, url: location.href, title: document.title, bookId: active?.id, scrollY } });
      active = { id: book.id, name: book.name, count: (active?.count || 0) + 1 }; const b = books.find((x) => x.id === book.id); if (b) b.count++; else books.unshift(active);
      if (!quiet) s?.removeAllRanges();
      clips.push(clip); fresh = clip.id; mark(); setTimeout(() => { fresh = null; }, 900);
      toast('Saved to ' + book.name, [['Add note', () => openCard(clip)], ['Undo', () => undo(clip)], ['View', () => { hideToast(); chrome.runtime.sendMessage({ type: 'openPanel' }); }]]);
      return true;
    } catch (e) { fail(e); return false; }
  }
  async function undo(clip) { try { await send('remove', { id: clip.id }); clips = clips.filter((c) => c.id !== clip.id); if (lastAuto === clip.text) lastAuto = ''; mark(); toast('Not saved', []); } catch (e) { fail(e); } }

  // ---------- Messages
  const hideToast = () => { clearTimeout(toastTimer); toastEl?.remove(); toastEl = null; };
  function toast(msg, acts, ms = acts.length ? 6000 : 2000) {
    hideToast(); toastEl = el('div', { class: 'toast', role: 'status' }, svg('check', 18, T.acc), el('span', {}, msg), ...acts.map(([l, f]) => el('button', { onclick: f }, l)));
    root.append(toastEl); const go = () => { toastTimer = setTimeout(hideToast, ms); }; toastEl.addEventListener('mouseenter', () => clearTimeout(toastTimer)); toastEl.addEventListener('mouseleave', go); go();
  }

  // ---------- The clip card with its note
  const closeCard = () => { card?.remove(); card = null; };
  function openCard(clip) {
    closeCard(); hideToast(); let flag = clip.flag;
    const ta = el('textarea', { rows: 1, 'aria-label': 'Your note', placeholder: 'Write your note here' }); ta.value = clip.note || '';
    ta.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') closeCard(); if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) done(); });
    for (const k of ['keyup', 'keypress']) ta.addEventListener(k, (e) => e.stopPropagation());
    const picks = ['star', 'ask', 'quote'].map((f) => el('button', { class: 'pick', title: S.flagNames[f], 'aria-label': S.flagNames[f], 'aria-pressed': String(flag === f), onclick: () => { flag = flag === f ? null : f; picks.forEach((p, i) => p.setAttribute('aria-pressed', String(['star', 'ask', 'quote'][i] === flag))); } }, flagIcon(f)));
    const done = async () => { const me = card; try { await send('patch', { id: clip.id, note: ta.value.trim(), flag }); clip.note = ta.value.trim(); clip.flag = flag; if (card === me) closeCard(); sig = ''; mark(); toast('Note saved', []); } catch (e) { fail(e); } };
    card = el('div', { class: 'note', role: 'dialog', 'aria-label': 'Clip' }, el('div', { class: 'page', onclick: () => ta.focus() }, el('p', { class: 'txt' }, clip.text.length > 600 ? clip.text.slice(0, 600) + '...' : clip.text), ta),
      el('div', { class: 'row' }, ...picks, el('button', { class: 'text', style: { marginLeft: 'auto' }, onclick: () => send('openApp', { hash: `#/book/${clip.bookId}/${clip.id}` }).catch(fail) }, 'Open book')),
      el('div', { class: 'row' }, el('button', { class: 'btn main', onclick: done }, 'Save note'), el('button', { class: 'btn alt', onclick: closeCard }, 'Cancel')));
    card.clip = clip; card.leave = () => (ta.value.trim() !== (clip.note || '') || flag !== clip.flag ? done() : closeCard()); root.append(card); putCard(); ta.focus({ preventScroll: true });
  }
  function putCard() { const r = ranges.get(card.clip.id)?.getBoundingClientRect(), h = card.offsetHeight, y = r ? r.top + 40 : innerHeight - h - 24; card.style.top = Math.max(12, Math.min(innerHeight - h - 12, y)) + 'px'; }

  // ---------- Coming back from a book
  function reveal(clip, tries = 0) {
    const date = new Date(clip.created).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    const back = ['Back to my book', () => send('openApp', { hash: `#/book/${clip.bookId}/${clip.id}` }).catch(fail)];
    if (clip.type !== 'text') { scrollTo({ top: clip.scrollY }); return toast('You captured this on ' + date, [back], 9000); }
    const r = locate(clip.anchor, flatten());
    if (!r) {
      if (tries < 5) return setTimeout(() => reveal(clip, tries + 1), 900);
      gone?.remove(); gone = el('section', { class: 'gone', role: 'dialog', 'aria-label': 'This text is no longer here' }, el('h2', {}, svg('alert', 20), 'This text is no longer here'), el('p', {}, 'The page may have changed after you saved it. Your copy is safe:'), el('div', { class: 'page txt' }, clip.text),
        el('div', { class: 'row', style: { padding: 0 } }, el('button', { class: 'btn main', onclick: back[1] }, back[0]), el('button', { class: 'btn alt', onclick: () => gone.remove() }, 'Close')));
      return root.append(gone);
    }
    const b = r.getBoundingClientRect(); scrollTo({ top: scrollY + b.top - innerHeight / 3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (globalThis.Highlight) { const h = new Highlight(r); h.priority = 2; CSS.highlights.set('margin-now', h); setTimeout(() => CSS.highlights.delete('margin-now'), 3500); }
    toast('You saved this on ' + date, [back], 9000);
  }

  // ---------- Choosing the part of the page to capture
  let picker = null; // ends the current choice
  function pick(reply) {
    picker?.(null); closeBar(); closeCard(); hideToast();
    const box = el('div', { class: 'box' }), layer = el('div', { class: 'picker' }, box, el('div', { class: 'tip' }, 'Click a section, or drag a box. Esc cancels.'));
    let start = null, rect = null;
    const within = (l, t, r, b) => { const x = Math.max(0, l), y = Math.max(0, t); return { x, y, w: Math.min(innerWidth, r) - x, h: Math.min(innerHeight, b) - y }; };
    const show = (r) => { rect = r; Object.assign(box.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); };
    const hover = (e) => {
      layer.style.pointerEvents = 'none'; const under = document.elementFromPoint(e.clientX, e.clientY); layer.style.pointerEvents = '';
      if (under) { const b = under.getBoundingClientRect(); show(within(b.left, b.top, b.right, b.bottom)); }
    };
    layer.addEventListener('pointerdown', (e) => { if (e.button !== 0) return; e.preventDefault(); layer.setPointerCapture(e.pointerId); hover(e); start = { x: e.clientX, y: e.clientY, dragged: false }; });
    layer.addEventListener('pointermove', (e) => {
      if (!start) return hover(e);
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 6) start.dragged = true;
      if (start.dragged) show(within(Math.min(start.x, e.clientX), Math.min(start.y, e.clientY), Math.max(start.x, e.clientX), Math.max(start.y, e.clientY)));
    });
    layer.addEventListener('pointerup', () => { if (!start) return; start = null; if (rect && rect.w >= 8 && rect.h >= 8) picker(rect); });
    layer.addEventListener('contextmenu', (e) => { e.preventDefault(); picker(null); });
    for (const k of ['mousedown', 'mouseup', 'click', 'pointerdown', 'pointerup']) layer.addEventListener(k, (e) => e.stopPropagation());
    picker = (r) => {
      picker = null; layer.remove();
      if (!r) return reply({});
      host.style.display = 'none'; try { CSS.highlights.delete('margin-clip'); } catch {} // keep Margin out of the picture
      requestAnimationFrame(() => requestAnimationFrame(() => reply({ rect: r, viewWidth: innerWidth, scrollY })));
    };
    root.append(layer);
  }

  // ---------- Listening
  let timer;
  const inside = (e) => e.composedPath().includes(host);
  // A click can leave the old text selected, so only a changed selection brings the Save bar back
  const selKey = () => { const s = getSelection(); return s && !s.isCollapsed ? [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset] : []; };
  let before = [];
  addEventListener('mousedown', (e) => { if (inside(e)) return; before = selKey(); closeBar(); hideToast(); card?.leave(); }, true);
  addEventListener('mouseup', (e) => { if (inside(e)) return; clearTimeout(timer); timer = setTimeout(() => { const now = selKey(); if (!now.length || now.some((x, i) => x !== before[i])) picked(); }, 10); }, true);
  addEventListener('keyup', (e) => { if (!inside(e) && (e.shiftKey || e.key === 'Shift' || (e.key === 'a' && (e.ctrlKey || e.metaKey)))) { clearTimeout(timer); timer = setTimeout(picked, 400); } }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && picker) { e.preventDefault(); e.stopPropagation(); return picker(null); } if (e.key === 'Escape') { closeBar(); closeCard(); } else if (bar && !inside(e) && !e.shiftKey && !['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) closeBar(); }, true);
  function picked() {
    if (!alive()) return die(); if (!on()) return;
    const s = selected(); if (!s || editable(s.anchorNode)) return;
    if (S.autoCollect) { clearTimeout(timer); timer = setTimeout(() => { const t = selected()?.toString().trim(); if (t && t.length > 5 && t !== lastAuto) { lastAuto = t; save(null, true); } }, 700); return; }
    if (S.popup) showBar();
  }
  chrome.runtime.onMessage.addListener((m, _s, reply) => {
    if (m.type === 'saveSelection') { (ready || Promise.resolve()).then(() => save(null, true)).then((ok) => reply({ ok })); return true; }
    if (m.type === 'pick') { pick(reply); return true; }
    if (m.type === 'unpick') { picker?.(null); reply({ ok: true }); }
    if (m.type === 'show') { host.style.display = ''; mark(); reply({ ok: true }); }
  });
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && S) refresh(); });
  addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  let ready, last = '';
  async function refresh() {
    if (!alive()) return die();
    try {
      const d = await send('init', { url: location.href }); S = d.settings; books = d.books; active = d.active; clips = d.clips; last = location.href; paint();
      if (!on()) { closeBar(); closeCard(); hideToast(); }
      mark(); if (d.reveal) reveal(d.reveal); return d;
    } catch {}
  }
  const moved = () => { if (location.href !== last && S) { closeBar(); closeCard(); refresh().then(() => setTimeout(mark, 1500)); } };
  addEventListener('popstate', moved); window.navigation?.addEventListener?.('navigatesuccess', () => setTimeout(moved, 50));
  window.__margin = { refresh };
  ready = refresh(); ready.then(() => { for (const ms of [1500, 4000]) setTimeout(() => { if (alive() && clips.some((c) => c.anchor && !ranges.has(c.id))) mark(); }, ms); });
})();
