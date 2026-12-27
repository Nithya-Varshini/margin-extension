// Turns a book into a PDF. Pages are drawn on a canvas, so every language, the handwriting font
// and screenshots come out as they look on screen, with no outside library.
const W = 1240, H = 1754, M = 110, WIDE = W - M * 2, PT = 595 / W;
const SANS = 'Outfit, system-ui, sans-serif', HAND = '"Gochi Hand", cursive';
const graphemes = (s) => [...new Intl.Segmenter().segment(s)].map((x) => x.segment);
const loadImage = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

function wrap(g, text, width) {
  const out = [];
  for (const para of text.replace(/\t/g, '    ').split(/\r?\n/)) {
    let line = '';
    for (const word of para.split(/(?<= )/)) {
      if (g.measureText((line + word).trimEnd()).width <= width) { line += word; continue; }
      if (line) out.push(line.trimEnd());
      line = '';
      if (g.measureText(word.trimEnd()).width <= width) { line = word; continue; }
      for (const ch of graphemes(word)) { // one word longer than the line, such as an address
        if (line && g.measureText(line + ch).width > width) { out.push(line); line = ''; }
        line += ch;
      }
    }
    out.push(line.trimEnd());
  }
  return out;
}

// sections: [{ title, clips }], where a screenshot clip carries its picture in `image`
export async function makePdf(title, sections, { handwriting = true } = {}) {
  await Promise.all([`400 20px ${SANS}`, `600 20px ${SANS}`, `400 20px ${HAND}`].map((f) => document.fonts.load(f).catch(() => {})));
  const pages = [];
  let canvas, g, y, links;
  const newPage = () => {
    canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    g = canvas.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle'; y = M; links = [];
  };
  const endPage = async () => {
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.92));
    pages.push({ jpeg: new Uint8Array(await blob.arrayBuffer()), links });
  };
  const room = async (h) => { if (y + h > H - M && y > M) { await endPage(); newPage(); } };
  const write = async (text, { size = 25, weight = 400, font = SANS, color = '#27313B', indent = 0, bar, url } = {}) => {
    const lead = Math.round(size * 1.45), style = `${weight} ${size}px ${font}`;
    g.font = style;
    for (const line of wrap(g, text, WIDE - indent)) {
      await room(lead);
      g.font = style; g.fillStyle = color; // a new page starts with a fresh context
      g.fillText(line, M + indent, y + lead / 2);
      if (bar) { g.fillStyle = bar; g.fillRect(M, y, 6, lead); }
      if (url && line) links.push({ url, box: [M + indent, y, M + indent + g.measureText(line).width, y + lead] });
      y += lead;
    }
  };

  newPage();
  await write(title, { size: 52, weight: 600 });
  y += 30;
  for (const s of sections.filter((x) => x.clips.length)) {
    if (s.title) { await room(170); y += 16; await write(s.title, { size: 34, weight: 600 }); y += 18; }
    for (const [i, c] of s.clips.entries()) {
      if (i) { await room(46); g.fillStyle = '#D5DDE4'; g.fillRect(M, y + 22, WIDE, 2); y += 46; }
      if (c.type === 'text') await write(c.text, { indent: 28, bar: '#C2A56D' });
      const image = c.type === 'shot' && c.image && await loadImage(c.image);
      if (image) {
        const k = Math.min(1, WIDE / image.width, (H - M * 2) / image.height), w = image.width * k, h = image.height * k;
        await room(h); g.drawImage(image, M, y, w, h); y += h;
      }
      if (c.note) { y += 12; await write(c.note, handwriting ? { size: 30, font: HAND, color: '#3F637E' } : { color: '#3F637E' }); }
      if (c.url) { y += 10; await write('Source: ' + (c.title || c.url), { size: 19, color: '#4B6478', url: c.url }); }
    }
    y += 34;
  }
  await endPage();
  return assemble(pages);
}

function assemble(pages) {
  const enc = new TextEncoder(), parts = [], offsets = [];
  let length = 0, next = 3; // 1 is the catalog and 2 is the page list
  const push = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); length += b.length; };
  const object = (id, dict, stream) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${dict}\n`);
    if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
    push('endobj\n');
  };
  const n = (v) => (v * PT).toFixed(2), kids = [];
  push('%PDF-1.4\n'); push(new Uint8Array([37, 226, 227, 207, 211, 10])); // marks the file as binary
  for (const p of pages) {
    const page = next++, content = next++, image = next++;
    const annots = p.links.map((l) => {
      const id = next++, uri = encodeURI(decodeURI_(l.url)).replace(/[()\\]/g, '\\$&'), [x1, y1, x2, y2] = l.box;
      object(id, `<< /Type /Annot /Subtype /Link /Rect [${n(x1)} ${n(H - y2)} ${n(x2)} ${n(H - y1)}] /Border [0 0 0] /A << /S /URI /URI (${uri}) >> >>`);
      return `${id} 0 R`;
    });
    const draw = enc.encode('q 595 0 0 842 0 0 cm /Im Do Q');
    object(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im ${image} 0 R >> >> /Contents ${content} 0 R /Annots [${annots.join(' ')}] >>`);
    object(content, `<< /Length ${draw.length} >>`, draw);
    object(image, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>`, p.jpeg);
    kids.push(`${page} 0 R`);
  }
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${kids.length} /Kids [${kids.join(' ')}] >>`);
  const xref = length;
  push(`xref\n0 ${next}\n0000000000 65535 f \n`);
  for (let i = 1; i < next; i++) push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${next} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
// Saved addresses are already encoded; decoding first avoids encoding them twice
function decodeURI_(u) { try { return decodeURI(u); } catch { return u; } }
