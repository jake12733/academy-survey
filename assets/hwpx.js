/*
 * 한글(HWPX) 파일 만들기 - 보기 좋은 설문지 양식
 * - 문항 하나하나를 표(상자)로 만들어 페이지 중간에서 잘리지 않습니다. (문항이 다음 쪽으로 통째로 넘어감)
 * - 영역 제목(서비스 제공 등)은 첫 문항과 한 상자로 묶여 혼자 쪽 끝에 남지 않습니다.
 * - 보기는 칸마다 나눠 크게 보여 주고, 고른 답은 색칠 + ■ 굵게 표시합니다.
 * - 한글 2014 이상(한글 2018/2020/2022, 한컴오피스 뷰어)에서 열립니다.
 * - 템플릿: assets/hwpx-template.js (python-hwpx Skeleton.hwpx 기반)
 */
(function () {
  const T = window.HWPX_TEMPLATE;
  const W = 59528 - 5669 * 2; // 본문 폭 (A4, 좌우 여백 20mm)
  // header.xml borderFill: 3 = 검은 선, 4 = 회색 칸. 아래 5~8 은 파일 만들 때 추가
  const BF_LINE = 3, BF_GRAY = 4, BF_SEC = 5, BF_QHEAD = 6, BF_PICK = 7, BF_TITLE = 8;
  // charPr: 7 본문, 8 굵게, 9 큰 제목, 10 작은 회색, 11 굵게(중간). 아래 12~14 는 파일 만들 때 추가
  const C_BODY = 7, C_BOLD = 8, C_TITLE = 9, C_NOTE = 10, C_SEC = 11, C_SECBIG = 12, C_Q = 13, C_OPT = 14, C_PICK = 15;
  const P_LEFT = 20, P_CENTER = 21; // paraPr

  const x = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  let pid = 1000000000, tid = 2000000000;

  const run = (text, c = C_BODY) => `<hp:run charPrIDRef="${c}">${text === '' || text == null ? '<hp:t/>' : `<hp:t>${x(text)}</hp:t>`}</hp:run>`;
  const para = (runs, { pp = P_LEFT, pageBreak = false } = {}) =>
    `<hp:p id="${++pid}" paraPrIDRef="${pp}" styleIDRef="0" pageBreak="${pageBreak ? 1 : 0}" columnBreak="0" merged="0">${runs || run('')}</hp:p>`;

  /**
   * rows: [[{text|runs, w, bf, c, pp, colSpan, height, valign, margin}]]
   * keep: true 면 표가 쪽 중간에서 나뉘지 않고 통째로 다음 쪽으로 넘어감
   */
  function table(rows, { pageBreak = false, keep = true } = {}) {
    const colCnt = Math.max(...rows.map((r) => r.reduce((a, c) => a + (c.colSpan || 1), 0)));
    let totalH = 0;
    const trs = rows.map((cells, ri) => {
      let col = 0;
      const h = Math.max(...cells.map((c) => c.height || 1400));
      totalH += h;
      const tcs = cells.map((c) => {
        const span = c.colSpan || 1;
        const ps = c.runs
          ? para(c.runs, { pp: c.pp || P_LEFT })
          : String(c.text ?? '').split('\n').map((t) => para(run(t, c.c || C_BODY), { pp: c.pp || P_LEFT })).join('');
        const mg = c.margin || [850, 850, 280, 280];
        const tc = `<hp:tc name="" header="0" hasMargin="1" protect="0" editable="0" dirty="0" borderFillIDRef="${c.bf || BF_LINE}">` +
          `<hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="${c.valign || 'CENTER'}" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${ps}</hp:subList>` +
          `<hp:cellAddr colAddr="${col}" rowAddr="${ri}"/><hp:cellSpan colSpan="${span}" rowSpan="1"/>` +
          `<hp:cellSz width="${c.w}" height="${h}"/><hp:cellMargin left="${mg[0]}" right="${mg[1]}" top="${mg[2]}" bottom="${mg[3]}"/></hp:tc>`;
        col += span;
        return tc;
      }).join('');
      return `<hp:tr>${tcs}</hp:tr>`;
    }).join('');
    const tbl = `<hp:tbl id="${++tid}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="${keep ? 'NONE' : 'CELL'}" repeatHeader="0" rowCnt="${rows.length}" colCnt="${colCnt}" cellSpacing="0" borderFillIDRef="${BF_LINE}" noAdjust="0">` +
      `<hp:sz width="${W}" widthRelTo="ABSOLUTE" height="${totalH}" heightRelTo="ABSOLUTE" protect="0"/>` +
      `<hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>` +
      `<hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:inMargin left="850" right="850" top="280" bottom="280"/>${trs}</hp:tbl>`;
    return `<hp:p id="${++pid}" paraPrIDRef="${P_LEFT}" styleIDRef="0" pageBreak="${pageBreak ? 1 : 0}" columnBreak="0" merged="0"><hp:run charPrIDRef="${C_BODY}">${tbl}<hp:t/></hp:run></hp:p>`;
  }

  // 칸 폭 나누기 (합이 정확히 total 이 되게)
  const split = (total, n) => Array.from({ length: n }, (_, i) => Math.floor(total / n) + (i < total % n ? 1 : 0));
  const gap = (h = 'small') => para(run('', h === 'small' ? C_NOTE : C_BODY));

  /** 한 줄에 놓을 보기 개수: 짧으면 5칸, 길면 3칸 */
  function perRowOf(options) {
    const n = options.length;
    const maxLen = Math.max(...options.map((o) => o.length));
    if (n <= 5 && maxLen <= 10) return n;
    if (maxLen > 9) return Math.min(3, n);
    return n <= 5 ? n : 5;
  }

  /** 응답 1건 -> 문단들 */
  function responseXml(item, opt, first) {
    const { r, n } = item;
    const { cfg, META, paperDate, splitOther } = opt;
    const out = [];
    const plain = [];

    // 1) 제목 표: C | 제목 | ID
    out.push(table([[
      { text: 'C', w: 3800, bf: BF_TITLE, c: C_TITLE, pp: P_CENTER, height: 2600 },
      { text: `${cfg.title}${cfg.subtitle ? ' - ' + cfg.subtitle : ''}`, w: W - 3800 - 8000, c: C_SECBIG, pp: P_CENTER, height: 2600 },
      { text: `ID  ${n}`, w: 8000, c: C_SEC, pp: P_CENTER, height: 2600 },
    ]], { pageBreak: !first }));
    plain.push(`${cfg.title} - ${cfg.subtitle || ''} (ID ${n})`);
    out.push(gap());

    // 2) 상단 칸 표 (설문일자 / 조사방법 / 조사자명 / 서비스명)
    const cw = [7000, 10400, 6400, 8600, 6400];
    cw.push(W - cw.reduce((a, b) => a + b, 0));
    const th = (t, w, extra = {}) => ({ text: t, w, bf: BF_QHEAD, c: C_BOLD, pp: P_CENTER, height: 2000, ...extra });
    const td = (t, w, extra = {}) => ({ text: t, w, c: C_BODY, pp: P_CENTER, height: 2000, ...extra });
    out.push(table([
      [th('설문일자', cw[0]), td(paperDate(r), cw[1]), th('조사방법', cw[2]), td(r[META.method] || '', cw[3]), th('조사자명', cw[4]), td(r[META.surveyor] || '', cw[5])],
      [th('세부 서비스 유형 및 서비스명', cw[0] + cw[1], { colSpan: 2 }), td(r[META.service] || '', W - cw[0] - cw[1], { colSpan: 4, c: C_BOLD })],
    ]));
    out.push(gap('big'));

    // 3) 문항: 문항마다 상자 1개. 영역 제목은 바로 다음 문항 상자의 맨 윗줄로 붙임
    let section = null;
    cfg.questions.forEach((q) => {
      if (q.person) return;
      if (q.type === 'section') { section = q.title; plain.push(`[${q.title}]`); return; }
      const v = r[q.label] || '';
      const rows = [];
      let cols = 1;
      let optRows = [];

      if (q.options) {
        const [base, extra] = splitOther(q, v);
        cols = perRowOf(q.options);
        const ws = split(W, cols);
        for (let i = 0; i < q.options.length; i += cols) {
          const slice = q.options.slice(i, i + cols);
          const row = slice.map((o, k) => {
            const idx = i + k;
            const on = base === o;
            const label = q.other === o ? `${idx + 1}. ${o}${on && extra ? `: ${extra}` : ''}` : `${idx + 1}. ${o}`;
            return {
              runs: run(on ? '■ ' : '□ ', on ? C_PICK : C_OPT) + run(label, on ? C_PICK : C_OPT),
              w: ws[k], bf: on ? BF_PICK : BF_LINE, pp: P_CENTER, height: 2300,
            };
          });
          // 마지막 줄 빈칸 채우기
          for (let k = slice.length; k < cols; k++) row.push({ text: '', w: ws[k], pp: P_CENTER, height: 2300 });
          optRows.push(row);
        }
      } else {
        optRows.push([{ text: v, w: W, c: C_BODY, pp: P_LEFT, height: 5600, valign: 'TOP', margin: [1100, 1100, 560, 560] }]);
      }

      if (section) {
        rows.push([{ text: section, w: W, colSpan: cols, bf: BF_SEC, c: C_SECBIG, pp: P_CENTER, height: 2000 }]);
        section = null;
      }
      rows.push([{ text: q.label, w: W, colSpan: cols, bf: BF_QHEAD, c: C_Q, pp: P_LEFT, height: 2000, margin: [1100, 1100, 280, 280] }]);
      if (q.note) rows.push([{ text: q.note, w: W, colSpan: cols, c: C_NOTE, pp: P_LEFT, height: 1400, margin: [1100, 1100, 200, 200] }]);
      rows.push(...optRows);

      out.push(table(rows));
      out.push(gap());
      plain.push(`${q.label}: ${v}`);
    });

    if (cfg.thanks) out.push(table([[{ text: `▣ ${cfg.thanks} ▣`, w: W, bf: BF_SEC, c: C_SECBIG, pp: P_CENTER, height: 2000 }]]));
    return { xml: out.join(''), text: plain.join('\r\n') };
  }

  /** header.xml 에 색 칸(borderFill)과 글자 모양(charPr)을 추가 */
  function patchHeader(xml) {
    // 색 칸: 기존 4번(회색 칸)을 복사해 색만 바꿈
    const bf4 = xml.match(/<hh:borderFill id="4"[\s\S]*?<\/hh:borderFill>/)[0];
    const fill = (id, color, width) => {
      let s = bf4.replace('id="4"', `id="${id}"`).replace(/faceColor="#[0-9A-Fa-f]{6}"/, `faceColor="${color}"`);
      if (width) s = s.replace(/(left|right|top|bottom)Border type="SOLID" width="[^"]+"/g, `$1Border type="SOLID" width="${width}"`);
      return s;
    };
    const addBf = [fill(BF_SEC, '#D9E2F3', '0.25 mm'), fill(BF_QHEAD, '#F2F5FA'), fill(BF_PICK, '#FFE9A8', '0.4 mm'), fill(BF_TITLE, '#D9E2F3', '0.25 mm')].join('');
    xml = xml.replace(/<hh:borderFills itemCnt="(\d+)">([\s\S]*?)<\/hh:borderFills>/, (m0, cnt, body) =>
      `<hh:borderFills itemCnt="${+cnt + 4}">${body}${addBf}</hh:borderFills>`);

    // 글자 모양: 11번(굵게 중간)을 복사해 크기만 바꿈
    const cp = (id) => xml.match(new RegExp(`<hh:charPr id="${id}"[\\s\\S]*?</hh:charPr>`))[0];
    const bold = cp(11), body = cp(7);
    const size = (s, id, h) => s.replace(/id="\d+"/, `id="${id}"`).replace(/height="\d+"/, `height="${h}"`);
    const addCp = [size(bold, C_SECBIG, 1250), size(bold, C_Q, 1100), size(body, C_OPT, 1050), size(bold, C_PICK, 1050)].join('');
    xml = xml.replace(/<hh:charProperties itemCnt="(\d+)">([\s\S]*?)<\/hh:charProperties>/, (m0, cnt, b) =>
      `<hh:charProperties itemCnt="${+cnt + 4}">${b}${addCp}</hh:charProperties>`);
    return xml;
  }

  // ---------- ZIP ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
  const crc32 = (u8) => { let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  async function deflate(u8) {
    if (typeof CompressionStream === 'undefined') return null;
    const s = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function zip(entries) {
    const enc = new TextEncoder();
    const chunks = [], central = [];
    let offset = 0;
    const d = new Date();
    const dosTime = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const dosDate = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const [name, data, store] of entries) {
      const nameB = enc.encode(name);
      const crc = crc32(data);
      let comp = store ? null : await deflate(data);
      const method = comp ? 8 : 0;
      if (!comp) comp = data;
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, method, true);
      lh.setUint16(10, dosTime, true); lh.setUint16(12, dosDate, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, comp.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, nameB.length, true); lh.setUint16(28, 0, true);
      chunks.push(new Uint8Array(lh.buffer), nameB, comp);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, method, true);
      ch.setUint16(12, dosTime, true); ch.setUint16(14, dosDate, true); ch.setUint32(16, crc, true); ch.setUint32(20, comp.length, true);
      ch.setUint32(24, data.length, true); ch.setUint16(28, nameB.length, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), nameB);
      offset += 30 + nameB.length + comp.length;
    }
    const cdSize = central.reduce((a, b) => a + b.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob([...chunks, ...central, new Uint8Array(end.buffer)], { type: 'application/hwp+zip' });
  }

  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  /** items: [{ r, n }] -> HWPX Blob */
  async function build(items, opt) {
    pid = 1000000000; tid = 2000000000;
    const enc = new TextEncoder();
    const bodies = items.map((it, i) => responseXml(it, opt, i === 0));
    const open = T.sectionOpen.startsWith('<?xml') ? T.sectionOpen : `<?xml version="1.0" encoding="UTF-8" standalone="yes" ?>${T.sectionOpen}`;
    const section = `${open}${T.firstParagraph}${bodies.map((b) => b.xml).join('')}</hs:sec>`;
    const p = T.parts;
    const title = opt.cfg.title || '';
    const hpf = new TextDecoder().decode(b64(p['Contents/content.hpf'])).replace('<opf:title/>', `<opf:title>${x(title)}</opf:title>`);
    const prv = bodies.map((b) => b.text).join('\r\n').slice(0, 1000);
    const entries = [
      ['mimetype', b64(p['mimetype']), true],
      ['version.xml', b64(p['version.xml'])],
      ['Contents/header.xml', enc.encode(patchHeader(new TextDecoder().decode(b64(p['Contents/header.xml']))))],
      ['Contents/section0.xml', enc.encode(section)],
      ['Preview/PrvText.txt', enc.encode(prv)],
      ['settings.xml', b64(p['settings.xml'])],
      ['Preview/PrvImage.png', b64(p['Preview/PrvImage.png']), true],
      ['META-INF/container.rdf', b64(p['META-INF/container.rdf'])],
      ['Contents/content.hpf', enc.encode(hpf)],
      ['META-INF/container.xml', b64(p['META-INF/container.xml'])],
      ['META-INF/manifest.xml', b64(p['META-INF/manifest.xml'])],
    ];
    return { blob: await zip(entries), section };
  }

  async function download(items, opt, filename) {
    const { blob } = await build(items, opt);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename.endsWith('.hwpx') ? filename : filename + '.hwpx';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }

  window.HwpxExport = { build, download };
})();

