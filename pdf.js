/* Kb: a book as a typeset A5 PDF. Same rules as the page: Inter, one size, indented paragraphs. */
window.kbPdf = (title, chapters, author = '') => {
  const W = 420, H = 595, X = 58, TOP = 64, SIZE = 10, LEAD = 16.5, IND = 16, LAST = H - 76;
  const doc = new jspdf.jsPDF({unit: 'pt', format: [W, H], compress: true, putOnlyUsedFonts: true});
  for (const [k, style] of [['r', 'normal'], ['m', 'medium'], ['i', 'italic'], ['b', 'bold'], ['z', 'bolditalic']]) {
    doc.addFileToVFS(k + '.ttf', KB_FONTS[k]); doc.addFont(k + '.ttf', 'Inter', style);
  }
  doc.setProperties({title, author, creator: 'Kb'});
  let size = SIZE;
  const face = (s, z = size) => { doc.setFont('Inter', s); doc.setFontSize(z); };
  const width = s => doc.getTextWidth(s);
  doc.setTextColor(20);
  /* words that keep their own style, broken into lines */
  const lines = (text, max, indent, base) => {
    const bits = [];
    kbMarks(text).forEach(([part, b, i]) => {
      const st = b && i ? 'bolditalic' : b ? 'bold' : i ? 'italic' : base;
      part.split(/(\s+)/).forEach(w => { if (w) bits.push([w, st]); });
    });
    /* join pieces with no space between them, so a comma stays with its italic word */
    const words = []; let glue = false, gap = false;
    for (const b of bits) {
      if (/^\s+$/.test(b[0])) { gap = true; glue = false; continue; }
      if (glue) words.at(-1).p.push(b); else words.push({p: [b], gap});
      glue = true; gap = false;
    }
    const wide = w => w.p.reduce((a, [s, st]) => (face(st), a + width(s)), 0);
    face(base); const sp = width('n n') - width('nn');
    const out = []; let row = [], x = indent;
    const push = () => { out.push(row); row = []; x = 0; };
    for (const w of words) {
      let ww = wide(w);
      if (row.length && x + sp + ww > max) push();
      if (ww > max) { /* one word longer than the line */
        for (const [s, st] of w.p) { face(st); for (const c of s) { const cw = width(c); if (x + cw > max) push(); row.push([x, c, st]); x += cw; } }
        continue;
      }
      if (row.length) x += sp;
      for (const [s, st] of w.p) { face(st); row.push([x, s, st]); x += width(s); }
    }
    if (row.length) out.push(row);
    return out;
  };
  const draw = (row, y, x0 = X) => row.forEach(([x, s, st]) => { face(st); doc.text(s, x0 + x, y); });
  let y = 220;
  const centred = (text, st0) => { for (const row of lines(text, W - 2 * X, 0, st0)) { const [x, s, st] = row.at(-1); face(st); draw(row, y, (W - x - width(s)) / 2); y += LEAD; } };
  centred(title, 'medium');
  if (author) { y += 6; centred(author, 'normal'); }
  let page = 1;
  const next = () => { doc.addPage([W, H]); page++; face('normal', 7.5); doc.setTextColor(110); doc.text(String(page), W / 2, H - 38, {align: 'center'}); doc.setTextColor(20); y = TOP + SIZE; };
  chapters.forEach((c, n) => {
    const ps = [...c.p]; while (ps.length && !ps.at(-1).trim()) ps.pop();
    if (!c.t.trim() && !ps.length) return;
    next(); doc.outline.add(null, c.t || 'Chapter ' + (n + 1), {pageNumber: page});
    y += 60;
    size = SIZE; if (c.t.trim()) { for (const row of lines(c.t, W - 2 * X, 0, 'medium')) { draw(row, y); y += LEAD; } y += LEAD; }
    let flush = true, quoted = false;
    for (let p of ps) {
      /* a quote: in from both sides, a little smaller, air above and below; a line that starts with a dash is its source */
      const q = p.startsWith('> '); if (q) p = p.slice(2);
      if (q !== quoted) { if (y > TOP + SIZE + 1) y += 8; flush = true; quoted = q; }
      const by = q && /^\s*[—–]/.test(p), in_ = q ? IND : 0, lead = q ? 14.5 : LEAD; size = q ? 8.8 : SIZE;
      if (!q && p.trim() === '***') { if (y + 2 * LEAD > LAST) { next(); } face('normal'); doc.setTextColor(110); doc.text('*   *   *', W / 2, y + 5, {align: 'center'}); doc.setTextColor(20); y += LEAD * 1.6; flush = true; continue; }
      if (!p.trim()) { y += LEAD; flush = true; continue; }
      /* the source sits to the right; a long one wraps as a block, clear of its dash */
      face('normal'); const hang = by ? width('— ') : 0, room_ = W - 2 * X - 2 * in_;
      const L = by ? lines(p, room_ - 3 * IND - hang, -hang, 'normal') : lines(p, room_, flush ? 0 : IND, 'normal'); flush = false;
      const wide = by ? Math.max(...L.map(row => { const [x, s, st] = row.at(-1); face(st); return x + width(s); })) : 0; if (by) y += 3;
      L.forEach((row, i) => {
        const left = L.length - i, room = Math.floor((LAST - y) / lead) + 1;
        /* no single line stranded at the foot or the head of a page */
        if (room < 1 || (i === 0 && left > 1 && room < 2) || (left === 2 && room === 1 && L.length > 2)) next();
        const x0 = by ? W - X - in_ - wide : X + in_;
        draw(row, y, x0); y += lead;
      });
    }
  });
  return doc.output('blob');
};
