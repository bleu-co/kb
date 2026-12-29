/* Kb: a book as a Word file, laid out the way editors expect: A4, Times New Roman 12, wide lines, real chapter headings */
window.kbDocx = (title, chapters, author = '') => {
  const X = s => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const runs = s => kbMarks(s).map(([x, b, i]) => `<w:r>${b || i ? `<w:rPr>${b ? '<w:b/>' : ''}${i ? '<w:i/>' : ''}</w:rPr>` : ''}<w:t xml:space="preserve">${X(x)}</w:t></w:r>`).join('');
  const para = (style, s) => `<w:p><w:pPr><w:pStyle w:val="${style}"/></w:pPr>${runs(s)}</w:p>`;
  let body = para('Title', title) + (author ? para('Author', author) : '');
  for (const c of chapters) {
    const ps = [...c.p]; while (ps.length && !ps.at(-1).trim()) ps.pop();
    if (!c.t.trim() && !ps.length) continue;
    body += para('Heading1', c.t);
    let flush = true;
    let quoted = false;
    for (let p of ps) {
      if (p.startsWith('> ')) { p = p.slice(2); const by = /^\s*[—–]/.test(p); body += `<w:p><w:pPr><w:pStyle w:val="Quote"/>${by ? (p.length < 60 ? '<w:jc w:val="right"/>' : '<w:ind w:left="2220" w:right="480" w:hanging="300"/>') : quoted ? '<w:ind w:left="480" w:right="480" w:firstLine="480"/>' : ''}</w:pPr>${runs(p)}</w:p>`; quoted = flush = true; continue; }
      quoted = false;
      if (p.trim() === '***') { body += `<w:p><w:pPr><w:pStyle w:val="SceneBreak"/></w:pPr><w:r><w:t>* * *</w:t></w:r></w:p>`; flush = true; }
      else if (!p.trim()) { body += para('First', ''); flush = true; }
      else { body += para(flush ? 'First' : 'Normal', p); flush = false; }
    }
  }
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"', H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const style = (id, name, ppr, rpr = '', next = '', def = '') => `<w:style w:type="paragraph" ${def}w:styleId="${id}"><w:name w:val="${name}"/>${id === 'Normal' ? '' : '<w:basedOn w:val="Normal"/>'}${next && `<w:next w:val="${next}"/>`}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const files = {
    '[Content_Types].xml': H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>',
    '_rels/.rels': H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>',
    'docProps/core.xml': H + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${X(title)}</dc:title><dc:creator>${X(author)}</dc:creator></cp:coreProperties>`,
    'word/_rels/document.xml.rels': H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>',
    'word/footer1.xml': H + `<w:ftr ${NS}><w:p><w:pPr><w:pStyle w:val="First"/><w:jc w:val="center"/></w:pPr><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>2</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`,
    'word/styles.xml': H + `<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault></w:docDefaults>`
      + style('Normal', 'Normal', '<w:widowControl/><w:spacing w:before="0" w:after="0" w:line="420" w:lineRule="auto"/><w:ind w:firstLine="480"/>', '', '', 'w:default="1" ')
      + style('First', 'First Paragraph', '<w:ind w:firstLine="0"/>', '', 'Normal')
      + style('Title', 'Title', '<w:spacing w:before="4800"/><w:ind w:firstLine="0"/><w:jc w:val="center"/>', '<w:b/><w:sz w:val="32"/>')
      + style('Author', 'Author', '<w:spacing w:before="240"/><w:ind w:firstLine="0"/><w:jc w:val="center"/>')
      + style('Heading1', 'heading 1', '<w:keepNext/><w:pageBreakBefore/><w:spacing w:before="1200" w:after="360"/><w:ind w:firstLine="0"/><w:outlineLvl w:val="0"/>', '<w:b/>', 'First')
      + style('Quote', 'Quote', '<w:spacing w:before="200" w:after="200" w:line="340" w:lineRule="auto"/><w:ind w:left="480" w:right="480" w:firstLine="0"/><w:contextualSpacing/>', '<w:sz w:val="21"/>')
      + style('SceneBreak', 'Scene Break', '<w:spacing w:before="120" w:after="120"/><w:ind w:firstLine="0"/><w:jc w:val="center"/>', '', 'First') + '</w:styles>',
    'word/document.xml': H + `<w:document ${NS}><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rId2"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/><w:titlePg/></w:sectPr></w:body></w:document>`
  };
  /* a zip with nothing compressed */
  const T = Array.from({length: 256}, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc = b => { let c = ~0; for (const x of b) c = T[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
  const te = new TextEncoder(), le = (...a) => { const o = []; for (const [v, n] of a) for (let i = 0; i < n; i++) o.push(v >>> 8 * i & 255); return new Uint8Array(o); };
  const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, date = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
  const out = [], dir = []; let at = 0, dl = 0;
  for (const [n, s] of Object.entries(files)) {
    const nb = te.encode(n), b = te.encode(s), c = crc(b), mid = [[20, 2], [0, 2], [0, 2], [time, 2], [date, 2], [c, 4], [b.length, 4], [b.length, 4], [nb.length, 2], [0, 2]];
    const head = le([0x04034b50, 4], ...mid); out.push(head, nb, b);
    const e = le([0x02014b50, 4], [20, 2], ...mid, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]); dir.push(e, nb);
    at += head.length + nb.length + b.length; dl += e.length + nb.length;
  }
  const N = Object.keys(files).length;
  return new Blob([...out, ...dir, le([0x06054b50, 4], [0, 2], [0, 2], [N, 2], [N, 2], [dl, 4], [at, 4], [0, 2])], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
};
