/*
 * 엑셀(.xlsx) 다운로드 — 한글(HWPX) 다운로드와 같은 모양, 파일 형식만 엑셀
 * - 시트 하나("설문지")에 응답을 차례로, 응답마다 새 쪽에서 시작
 * - 제목 표(C | 제목 | ID) → 상단 칸 표 → 영역 제목(회색) → 문항(굵게) → 보기 줄(■ 고른 보기 굵게 / □) → 의견 칸 → 감사 문구
 * - A4 세로, 좌우 여백 20mm, 본문 폭 170mm (한글 파일과 같은 폭). 문항이 쪽 끝에서 갈라지지 않게 쪽 나눔을 직접 넣음
 * - 프로그램 설치 없이 브라우저에서 바로 만듭니다.
 */
(function () {
  // ---------- 한글 파일과 같은 칸 나눔 (HWPUNIT, 본문 폭 48190) ----------
  // 제목 표: 3400 | 나머지 | 7600,  상단 칸 표: 6900 10600 6300 8700 6300 나머지
  const HW = [3400, 3500, 10600, 6300, 8700, 6300, 1790, 7600]; // 두 표의 경계를 합친 8칸
  const WIDTH_UNITS = 86; // 170mm ≈ 642px → 엑셀 칸 너비 단위 합
  const COLS = HW.map((w) => +(w / 48190 * WIDTH_UNITS).toFixed(2));
  const LAST = HW.length - 1;
  const PAGE_PT = 735; // 한 쪽에 넣을 높이 (A4 297mm - 위아래 여백, 조금 여유)

  // 한글 파일과 같은 보기 줄 나누기 (한 줄 약 46.5 한글 글자 폭)
  const LINE_EM = 46.5, INDENT = '  ', GAP = '     ';
  const emOf = (s, bold) => { let w = 0; for (const ch of String(s)) w += /[\u1100-\u11FF\u3000-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF\u25A0-\u25FF]/.test(ch) ? 1 : 0.5; return bold ? w * 1.06 : w; };
  function optionLines(items) {
    const lines = []; let cur = [], used = emOf(INDENT);
    items.forEach((it) => {
      const w = emOf(it.text, it.on); const need = (cur.length ? emOf(GAP) : 0) + w;
      if (cur.length && used + need > LINE_EM) { lines.push(cur); cur = []; used = emOf(INDENT); }
      used += (cur.length ? emOf(GAP) : 0) + w; cur.push(it);
    });
    if (cur.length) lines.push(cur);
    return lines;
  }
  const lineCount = (text, bold, perLine = 47) => String(text || '').split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(emOf(l, bold) / perLine)), 0);

  const xe = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const un = (s) => String(s ?? '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const col = (c) => String.fromCharCode(65 + c);
  const ref = (r, c) => col(c) + (r + 1);

  // ---------- 서식 (한글 파일 글자 모양: 본문 10pt, 굵게 10pt, C 15pt, 영역·제목 11pt 굵게, 안내 9pt 회색) ----------
  const S = { def: 0, c: 1, title: 2, id: 3, th: 4, td: 5, sec: 6, q: 7, note: 8, opt: 9, box: 10, end: 11 };
  const FONT = (sz, b, color = 'FF000000') => `<font>${b ? '<b/>' : ''}<sz val="${sz}"/><color rgb="${color}"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>`;
  const XF = (font, fill, border, align, text) => `<xf numFmtId="${text ? 49 : 0}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment ${align}/></xf>`;
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="5">${FONT(10)}${FONT(10, 1)}${FONT(15, 1)}${FONT(9, 0, 'FF444444')}${FONT(11, 1)}</fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF000000"/></left><right style="thin"><color rgb="FF000000"/></right><top style="thin"><color rgb="FF000000"/></top><bottom style="thin"><color rgb="FF000000"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="12">
${XF(0, 0, 0, 'vertical="center"')}
${XF(2, 0, 1, 'horizontal="center" vertical="center"')}
${XF(4, 0, 1, 'horizontal="center" vertical="center" wrapText="1"')}
${XF(0, 0, 1, 'horizontal="center" vertical="center"', 1)}
${XF(1, 2, 1, 'horizontal="center" vertical="center" wrapText="1"')}
${XF(0, 0, 1, 'horizontal="center" vertical="center" wrapText="1"', 1)}
${XF(4, 2, 1, 'horizontal="center" vertical="center"')}
${XF(1, 0, 0, 'vertical="center" wrapText="1"')}
${XF(3, 0, 0, 'vertical="center" wrapText="1"')}
${XF(0, 0, 0, 'vertical="center"', 1)}
${XF(0, 0, 1, 'horizontal="left" vertical="top" wrapText="1"', 1)}
${XF(1, 0, 0, 'horizontal="center" vertical="center"')}
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

  // 글자 조각(굵게/보통 섞기) → 엑셀 서식 있는 글자
  const RUN = (t, b) => `<r><rPr>${b ? '<b/>' : ''}<sz val="10"/><color rgb="FF000000"/><rFont val="맑은 고딕"/><family val="3"/><charset val="129"/></rPr><t xml:space="preserve">${xe(t)}</t></r>`;

  // ---------- 시트 ----------
  function buildSheet(items, opt) {
    const { cfg, META, paperDate, splitOther } = opt;
    const cells = new Map(); const merges = []; const heights = []; const breaks = [];
    let y = 0, pageUsed = 0;
    const put = (r, c, v, s) => cells.set(`${r},${c}`, { r, c, v, s });
    const merge = (r, c1, c2, v, s) => { for (let c = c1; c <= c2; c++) put(r, c, c === c1 ? v : null, s); if (c2 > c1) merges.push(`${ref(r, c1)}:${ref(r, c2)}`); };
    // 블록(같이 있어야 하는 줄 묶음)을 받아 쪽 끝에서 갈라지지 않게 배치
    const place = (rows, { newPage = false } = {}) => {
      const h = rows.reduce((a, b) => a + b.h, 0);
      if (newPage && y > 0) { breaks.push(y); pageUsed = 0; }
      else if (pageUsed > 0 && pageUsed + h > PAGE_PT) { breaks.push(y); pageUsed = 0; }
      for (const row of rows) { row.draw(y); heights[y] = row.h; y++; pageUsed += row.h; }
    };
    const blank = (h) => ({ h, draw: () => {} });

    items.forEach(({ r, n }, idx) => {
      const head = [];
      // 제목 표: C | 제목 | ID
      head.push({ h: 26, draw: (yy) => { put(yy, 0, 'C', S.c); merge(yy, 1, LAST - 1, `${cfg.title}${cfg.subtitle ? ' - ' + cfg.subtitle : ''}`, S.title); put(yy, LAST, `ID  ${n}`, S.id); } });
      head.push(blank(12));
      // 상단 칸 표
      head.push({ h: 28, draw: (yy) => { merge(yy, 0, 1, '설문일자', S.th); put(yy, 2, un(paperDate(r)), S.td); put(yy, 3, '조사방법', S.th); put(yy, 4, r[META.method] || '', S.td); put(yy, 5, '조사자명', S.th); merge(yy, 6, 7, r[META.surveyor] || '', S.td); } });
      head.push({ h: 28, draw: (yy) => { merge(yy, 0, 2, '세부 서비스 유형 및 서비스명', S.th); merge(yy, 3, LAST, r[META.service] || '', S.td); } });
      place(head, { newPage: idx > 0 });

      let pendingSec = null; // 영역 제목은 다음 문항과 같은 쪽에
      cfg.questions.forEach((q) => {
        if (q.person) return;
        if (q.type === 'section') { pendingSec = [blank(12), { h: 20, draw: (yy) => merge(yy, 0, LAST, q.title, S.sec) }]; return; }
        const v = r[q.label] || '';
        const block = pendingSec ? [...pendingSec] : []; pendingSec = null;
        block.push({ h: 16.5 * lineCount(q.label, true) + 2, draw: (yy) => merge(yy, 0, LAST, q.label, S.q) });
        if (q.note) block.push({ h: 15 * lineCount(q.note, false, 52) + 1, draw: (yy) => merge(yy, 0, LAST, q.note, S.note) });
        if (q.options) {
          const [base, extra] = splitOther(q, v);
          const its = q.options.map((o, i) => {
            const on = base === o;
            const label = q.other === o ? `${i + 1}. ${o}(적어주세요: ${extra || '        '})` : `${i + 1}. ${o}`;
            return { on, text: `${on ? '■' : '□'} ${label}` };
          });
          for (const line of optionLines(its)) {
            const runs = [[INDENT, false], ...line.flatMap((it, k) => [...(k ? [[GAP, false]] : []), [it.text, it.on]])];
            block.push({ h: 16.5, draw: (yy) => merge(yy, 0, LAST, { runs }, S.opt) });
          }
        } else {
          const h = Math.max(74, 15 * lineCount(v, false, 46) + 10);
          block.push({ h, draw: (yy) => merge(yy, 0, LAST, v, S.box) });
        }
        block.push(blank(12));
        place(block);
      });
      if (cfg.thanks) place([{ h: 20, draw: (yy) => merge(yy, 0, LAST, `▣ ${cfg.thanks} ▣`, S.end) }]);
    });

    const rows = {};
    for (const x of cells.values()) (rows[x.r] ||= []).push(x);
    const cellXml = (x) => {
      const a = `r="${ref(x.r, x.c)}" s="${x.s || 0}"`;
      if (x.v == null || x.v === '') return `<c ${a}/>`;
      if (x.v.runs) return `<c ${a} t="inlineStr"><is>${x.v.runs.map(([t, b]) => RUN(t, b)).join('')}</is></c>`;
      return `<c ${a} t="inlineStr"><is><t xml:space="preserve">${xe(x.v)}</t></is></c>`;
    };
    let data = '';
    for (let r = 0; r < y; r++) {
      const cs = (rows[r] || []).sort((a, b) => a.c - b.c).map(cellXml).join('');
      data += `<row r="${r + 1}" ht="${(heights[r] || 15).toFixed(1)}" customHeight="1">${cs}</row>`;
    }
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<dimension ref="A1:${ref(Math.max(0, y - 1), LAST)}"/>
<sheetViews><sheetView workbookViewId="0" tabSelected="1" showGridLines="0" view="pageLayout"/></sheetViews>
<sheetFormatPr defaultRowHeight="16.5"/>
<cols>${COLS.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>${data}</sheetData>
${merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}
<printOptions horizontalCentered="1"/>
<pageMargins left="0.787" right="0.787" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
<pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/>
${breaks.length ? `<rowBreaks count="${breaks.length}" manualBreakCount="${breaks.length}">${breaks.map((b) => `<brk id="${b}" max="16383" man="1"/>`).join('')}</rowBreaks>` : ''}
</worksheet>`;
  }

  function files(items, opt) {
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    return {
      '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`,
      '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`,
      'docProps/core.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(opt.cfg.title)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`,
      'docProps/app.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Excel</Application></Properties>`,
      'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="설문지" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
      'xl/styles.xml': STYLES,
      'xl/worksheets/sheet1.xml': buildSheet(items, opt),
    };
  }

  // ---------- ZIP (압축 없이 저장) ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function zip(fileMap) {
    const enc = new TextEncoder(); const chunks = []; const central = []; let off = 0;
    const d = new Date(); const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1); const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const [name, text] of Object.entries(fileMap)) {
      const nm = enc.encode(name), data = enc.encode(text), crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nm.length, true); lh.setUint16(28, 0, true);
      chunks.push(new Uint8Array(lh.buffer), nm, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true);
      ch.setUint16(28, nm.length, true); ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), nm);
      off += 30 + nm.length + data.length;
    }
    const cs = central.reduce((s, x) => s + x.length, 0); const cnt = Object.keys(fileMap).length;
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, cnt, true); end.setUint16(10, cnt, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
    return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function build(items, opt) { return zip(files(items, opt)); }
  function download(items, opt, filename) {
    const blob = build(items, opt);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename.endsWith('.xlsx') ? filename : filename + '.xlsx';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  window.XlsxExport = { build, download, files };
})();
