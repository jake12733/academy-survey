/*
 * 엑셀(.xlsx) 다운로드 — 프로그램 설치 없이 브라우저에서 바로 만듭니다.
 * 시트 1 "응답 목록": 한 줄에 설문 1건 (칸 너비·줄바꿈·첫 줄 고정·필터)
 * 시트 2~ "1번 홍길동"...: 종이 설문지 양식 그대로 (상단 칸, 문항, 보기 ☑/☐, 고른 보기는 노란색, 의견 칸)
 *   A4 세로 한 장 너비에 맞춰 인쇄되도록 설정
 */
(function () {
  const W = 8; // 양식 시트 칸 수 (A~H)
  const COLW = 11.5; // 양식 시트 칸 너비
  const xe = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const un = (s) => String(s ?? '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  const col = (c) => { let s = ''; c++; while (c) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
  const ref = (r, c) => col(c) + (r + 1);
  // 한 줄에 들어가는 글자 수 대략 (한글은 숫자 폭의 약 1.8배)
  const lines = (text, width) => String(text || '').split('\n').reduce((n, l) => { let w = 0; for (const ch of l) w += /[\u1100-\uffdc]/.test(ch) ? 1.85 : 1.05; return n + Math.max(1, Math.ceil(w / Math.max(4, width - 1.5))); }, 0);

  // 스타일 번호
  const S = { def: 0, th: 1, td: 2, title: 3, big: 4, mth: 5, mtd: 6, sec: 7, q: 8, note: 9, opt: 10, sel: 11, box: 12, end: 13, small: 14 };
  const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="6">
<font><sz val="10"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>
<font><b/><sz val="10"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>
<font><b/><sz val="13"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>
<font><b/><sz val="16"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>
<font><sz val="9"/><color rgb="FF555555"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>
<font><b/><sz val="10"/><color rgb="FF000000"/><name val="맑은 고딕"/><family val="3"/><charset val="129"/></font>
</fonts>
<fills count="5">
<fill><patternFill patternType="none"/></fill>
<fill><patternFill patternType="gray125"/></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFD9D9D9"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFEDEDED"/><bgColor indexed="64"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/><bgColor indexed="64"/></patternFill></fill>
</fills>
<borders count="3">
<border><left/><right/><top/><bottom/><diagonal/></border>
<border><left style="thin"><color auto="1"/></left><right style="thin"><color auto="1"/></right><top style="thin"><color auto="1"/></top><bottom style="thin"><color auto="1"/></bottom><diagonal/></border>
<border><left style="medium"><color auto="1"/></left><right style="medium"><color auto="1"/></right><top style="medium"><color auto="1"/></top><bottom style="medium"><color auto="1"/></bottom><diagonal/></border>
</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="15">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="2" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="3" fillId="0" borderId="2" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1" indent="1"/></xf>
<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" wrapText="1" indent="1"/></xf>
<xf numFmtId="49" fontId="5" fillId="4" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1" indent="1"/></xf>
<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;

  // ---------- 시트 하나 ----------
  function Sheet(name) {
    const cells = new Map(); const merges = []; const heights = {}; let maxR = 0, maxC = 0;
    const put = (r, c, v, s) => { cells.set(`${r},${c}`, { r, c, v, s }); maxR = Math.max(maxR, r); maxC = Math.max(maxC, c); };
    return {
      name, merges, heights, cols: [], opts: {},
      set: put,
      merge(r1, c1, r2, c2, v, s) { for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) put(r, c, r === r1 && c === c1 ? v : null, s); if (r1 !== r2 || c1 !== c2) merges.push(`${ref(r1, c1)}:${ref(r2, c2)}`); },
      height(r, h) { heights[r] = Math.max(heights[r] || 0, h); },
      get size() { return { maxR, maxC }; },
      xml() {
        const rows = {};
        for (const x of cells.values()) (rows[x.r] ||= []).push(x);
        const data = Object.keys(rows).map(Number).sort((a, b) => a - b).map((r) => {
          const cs = rows[r].sort((a, b) => a.c - b.c).map((x) => (x.v == null || x.v === ''
            ? `<c r="${ref(x.r, x.c)}" s="${x.s || 0}"/>`
            : typeof x.v === 'number' ? `<c r="${ref(x.r, x.c)}" s="${x.s || 0}"><v>${x.v}</v></c>` : `<c r="${ref(x.r, x.c)}" s="${x.s || 0}" t="inlineStr"><is><t xml:space="preserve">${xe(x.v)}</t></is></c>`)).join('');
          const h = heights[r] ? ` ht="${heights[r].toFixed(1)}" customHeight="1"` : '';
          return `<row r="${r + 1}"${h}>${cs}</row>`;
        }).join('');
        const o = this.opts;
        const pane = o.freezeRow ? `<pane ySplit="${o.freezeRow}" topLeftCell="A${o.freezeRow + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${o.freezeRow + 1}" sqref="A${o.freezeRow + 1}"/>` : '';
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>
<dimension ref="A1:${ref(maxR, maxC)}"/>
<sheetViews><sheetView workbookViewId="0"${o.grid === false ? ' showGridLines="0"' : ''}${o.tab ? ' tabSelected="1"' : ''}>${pane}</sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="16.5"/>
<cols>${this.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>${data}</sheetData>
${o.filter ? `<autoFilter ref="A1:${ref(maxR, maxC)}"/>` : ''}
${merges.length ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}
${o.center ? '<printOptions horizontalCentered="1"/>' : ''}
<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.2" footer="0.2"/>
<pageSetup paperSize="9" orientation="${o.landscape ? 'landscape' : 'portrait'}" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
      },
    };
  }

  // ---------- 응답 목록 시트 ----------
  function listSheet(items, opt) {
    const { cfg, META, paperDate, splitOther, fmtTime } = opt;
    const QS = cfg.questions.filter((q) => q.label);
    const sh = Sheet('응답 목록');
    sh.opts = { freezeRow: 1, filter: true, landscape: true, tab: true };
    const head = ['번호', '제출일시', '설문일자', META.method, META.surveyor, META.service, ...QS.map((q) => q.short || q.label)];
    const width = [6, 16, 14, 9, 9, 22, ...QS.map((q) => (q.type === 'textarea' ? 40 : q.person ? 14 : q.options ? Math.min(24, Math.max(12, ...q.options.map((o) => o.length * 1.6 + 4))) : 16))];
    sh.cols = width;
    head.forEach((h, c) => sh.set(0, c, h, S.th));
    sh.height(0, 33);
    items.forEach(({ r, n }, i) => {
      const val = (q) => {
        const v = r[q.label] ?? '';
        if (!q.options) return v;
        const [base, extra] = splitOther(q, v); const k = q.options.indexOf(base);
        return k >= 0 ? `${k + 1}. ${base}${extra ? ` (${extra})` : ''}` : v;
      };
      const row = [n, un(fmtTime(r[opt.TIME])), un(paperDate(r)), r[META.method] || '', r[META.surveyor] || '', r[META.service] || '', ...QS.map(val)];
      let h = 1; row.forEach((v, c) => { sh.set(i + 1, c, c === 0 ? Number(v) : String(v ?? ''), S.td); h = Math.max(h, lines(v, width[c])); });
      sh.height(i + 1, Math.min(160, 15 * h + 3));
    });
    return sh;
  }

  // ---------- 종이 설문지 양식 시트 ----------
  function formSheet(r, n, opt, name) {
    const { cfg, META, paperDate, splitOther } = opt;
    const sh = Sheet(name);
    sh.opts = { grid: false, center: true };
    sh.cols = Array(W).fill(COLW);
    const full = COLW * W;
    let y = 0;
    // 머리
    sh.set(y, 0, 'C', S.big);
    sh.merge(y, 1, y, W - 2, `${cfg.title}${cfg.subtitle ? ' - ' + cfg.subtitle : ''}`, S.title);
    sh.set(y, W - 1, `ID ${n}`, S.big);
    sh.height(y, 30); y += 2;
    // 상단 칸 (설문일자 / 조사방법 / 조사자명 / 세부 서비스)
    sh.set(y, 0, '설문일자', S.mth); sh.merge(y, 1, y, 2, un(paperDate(r)), S.mtd);
    sh.set(y, 3, '조사방법', S.mth); sh.set(y, 4, r[META.method] || '', S.mtd);
    sh.set(y, 5, '조사자명', S.mth); sh.merge(y, 6, y, 7, r[META.surveyor] || '', S.mtd);
    sh.height(y, 22); y++;
    sh.merge(y, 0, y, 2, '세부 서비스 유형 및 서비스명', S.mth); sh.merge(y, 3, y, 7, r[META.service] || '', S.mtd);
    sh.height(y, 22); y += 2;
    for (const q of cfg.questions) {
      if (q.person) continue;
      if (q.type === 'section') { sh.merge(y, 0, y, W - 1, q.title, S.sec); sh.height(y, 20); y += 1; continue; }
      const v = r[q.label] || '';
      sh.merge(y, 0, y, W - 1, q.label, S.q); sh.height(y, 15 * lines(q.label, full) + 5); y++;
      if (q.note) { sh.merge(y, 0, y, W - 1, q.note, S.note); sh.height(y, 13 * lines(q.note, full - 2) + 3); y++; }
      if (q.options) {
        const [base, extra] = splitOther(q, v);
        const per = q.options.length > 4 || q.options.some((o) => o.length > 9) ? 2 : Math.min(4, q.options.length); // 한 줄에 보기 몇 개
        const span = W / per;
        q.options.forEach((o, i) => {
          const on = base === o;
          const txt = `${on ? '☑' : '☐'} ${i + 1}. ${o}${q.other === o ? ` (적어주세요: ${on && extra ? extra : '            '})` : ''}`;
          const rr = y + Math.floor(i / per), c0 = (i % per) * span;
          sh.merge(rr, c0, rr, c0 + span - 1, txt, on ? S.sel : S.opt);
          sh.height(rr, 15 * lines(txt, COLW * span) + 3);
        });
        y += Math.ceil(q.options.length / per);
      } else {
        const h = Math.max(4, lines(v, full) + 1);
        sh.merge(y, 0, y + 0, W - 1, v, S.box); sh.height(y, Math.min(400, 15 * h)); y++;
      }
      y++; // 문항 사이 한 줄
    }
    if (cfg.thanks) { sh.merge(y, 0, y, W - 1, `▣ ${cfg.thanks} ▣`, S.end); sh.height(y, 22); y++; }
    return sh;
  }

  // ---------- 묶기 ----------
  const safeName = (s, used) => {
    let b = String(s).replace(/[\\/:*?\[\]']/g, '').trim().slice(0, 28) || '시트'; let k = b, i = 2;
    while (used.has(k)) k = `${b.slice(0, 25)}(${i++})`;
    used.add(k); return k;
  };
  function files(items, opt) {
    const used = new Set(['응답 목록']);
    const nameKey = opt.cfg.questions.find((q) => q.id === 'pName')?.label;
    const sheets = [listSheet(items, opt), ...items.map(({ r, n }) => formSheet(r, n, opt, safeName(`${n}번${nameKey && r[nameKey] ? ' ' + r[nameKey] : ''}`, used)))];
    const f = {};
    f['[Content_Types].xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`;
    f['_rels/.rels'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`;
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    f['docProps/core.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xe(opt.cfg.title)}</dc:title><dcterms:created xsi:type="dcterms:W3CDTF">${now}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${now}</dcterms:modified></cp:coreProperties>`;
    f['docProps/app.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Microsoft Excel</Application></Properties>`;
    f['xl/workbook.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s, i) => `<sheet name="${xe(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'응답 목록'!$A$1:$${col(sheets[0].size.maxC)}$${sheets[0].size.maxR + 1}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'응답 목록'!$1:$1</definedName></definedNames></workbook>`;
    f['xl/_rels/workbook.xml.rels'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
    f['xl/styles.xml'] = STYLES;
    sheets.forEach((s, i) => { f[`xl/worksheets/sheet${i + 1}.xml`] = s.xml(); });
    return f;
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
    const cs = central.reduce((s, x) => s + x.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, Object.keys(fileMap).length, true); end.setUint16(10, Object.keys(fileMap).length, true); end.setUint32(12, cs, true); end.setUint32(16, off, true);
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
