/*
 * 한글(HWPX) 파일 만들기
 * - 설문 응답을 종이 설문지 모양(제목 표, 상단 칸 표, 문항, 체크 표시)으로 .hwpx 파일로 만듭니다.
 * - 보기는 한 줄 폭을 계산해 통째로 줄을 나누고, 영역 제목/문항/보기는 쪽 끝에서 갈라지지 않게 묶습니다.
 * - 한글 2014 이상(한글 2018/2020/2022, 한컴오피스 뷰어)에서 열립니다.
 * - 템플릿: assets/hwpx-template.js (python-hwpx Skeleton.hwpx 기반)
 */
(function () {
  const T = window.HWPX_TEMPLATE;
  const W = 59528 - 5669 * 2; // 본문 폭 (A4, 좌우 여백 20mm)
  const BF_LINE = 3, BF_GRAY = 4; // header.xml borderFill
  const C_BODY = 7, C_BOLD = 8, C_TITLE = 9, C_NOTE = 10, C_SEC = 11; // charPr
  const P_LEFT = 20, P_CENTER = 21, P_KEEP = 22; // paraPr (22 = 다음 문단과 함께, 파일 만들 때 추가)

  const x = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  let pid = 1000000000, tid = 2000000000;

  const run = (text, c = C_BODY) => `<hp:run charPrIDRef="${c}">${text === '' || text == null ? '<hp:t/>' : `<hp:t>${x(text)}</hp:t>`}</hp:run>`;
  const para = (runs, { pp = P_LEFT, pageBreak = false } = {}) =>
    `<hp:p id="${++pid}" paraPrIDRef="${pp}" styleIDRef="0" pageBreak="${pageBreak ? 1 : 0}" columnBreak="0" merged="0">${runs || run('')}</hp:p>`;

  /** rows: [[{text, w, bf, c, pp, colSpan, height}]] , 칸 주소는 자동 계산 */
  function table(rows, { pageBreak = false, pp = P_LEFT } = {}) {
    const colCnt = Math.max(...rows.map((r) => r.reduce((a, c) => a + (c.colSpan || 1), 0)));
    let totalH = 0;
    const trs = rows.map((cells, ri) => {
      let col = 0;
      const h = Math.max(...cells.map((c) => c.height || 1300));
      totalH += h;
      const tcs = cells.map((c) => {
        const span = c.colSpan || 1;
        const lines = String(c.text ?? '').split('\n');
        const ps = lines.map((t) => para(run(t, c.c || C_BODY), { pp: c.pp || P_LEFT })).join('');
        const tc = `<hp:tc name="" header="0" hasMargin="0" protect="0" editable="0" dirty="0" borderFillIDRef="${c.bf || BF_LINE}">` +
          `<hp:subList id="" textDirection="HORIZONTAL" lineWrap="BREAK" vertAlign="${c.valign || 'CENTER'}" linkListIDRef="0" linkListNextIDRef="0" textWidth="0" textHeight="0" hasTextRef="0" hasNumRef="0">${ps}</hp:subList>` +
          `<hp:cellAddr colAddr="${col}" rowAddr="${ri}"/><hp:cellSpan colSpan="${span}" rowSpan="1"/>` +
          `<hp:cellSz width="${c.w}" height="${h}"/><hp:cellMargin left="510" right="510" top="141" bottom="141"/></hp:tc>`;
        col += span;
        return tc;
      }).join('');
      return `<hp:tr>${tcs}</hp:tr>`;
    }).join('');
    const tbl = `<hp:tbl id="${++tid}" zOrder="0" numberingType="TABLE" textWrap="TOP_AND_BOTTOM" textFlow="BOTH_SIDES" lock="0" dropcapstyle="None" pageBreak="NONE" repeatHeader="0" rowCnt="${rows.length}" colCnt="${colCnt}" cellSpacing="0" borderFillIDRef="${BF_LINE}" noAdjust="0">` +
      `<hp:sz width="${W}" widthRelTo="ABSOLUTE" height="${totalH}" heightRelTo="ABSOLUTE" protect="0"/>` +
      `<hp:pos treatAsChar="1" affectLSpacing="0" flowWithText="1" allowOverlap="0" holdAnchorAndSO="0" vertRelTo="PARA" horzRelTo="COLUMN" vertAlign="TOP" horzAlign="LEFT" vertOffset="0" horzOffset="0"/>` +
      `<hp:outMargin left="0" right="0" top="0" bottom="0"/><hp:inMargin left="510" right="510" top="141" bottom="141"/>${trs}</hp:tbl>`;
    return `<hp:p id="${++pid}" paraPrIDRef="${pp}" styleIDRef="0" pageBreak="${pageBreak ? 1 : 0}" columnBreak="0" merged="0"><hp:run charPrIDRef="${C_BODY}">${tbl}<hp:t/></hp:run></hp:p>`;
  }


  // ---------- 보기 줄 나누기 ----------
  // 한 줄 폭(본문 170mm, 10pt 기준 약 48글자)을 넘지 않게 보기를 통째로 다음 줄로 넘깁니다.
  // (예: "□ 5. 전혀 그렇지 않다" 가 "□ 5." / "전혀 그렇지 않다" 로 잘리지 않음)
  const LINE_EM = 46.5; // 여유를 둔 한 줄 폭 (한글 글자 수 단위, 실제 약 48.2)
  const INDENT = '  ';
  const GAP = '     ';
  const emOf = (s, bold) => {
    let w = 0;
    for (const ch of String(s)) w += /[\u1100-\u11FF\u3000-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF\uFF00-\uFFEF\u25A0-\u25FF]/.test(ch) ? 1 : 0.5;
    return bold ? w * 1.06 : w;
  };
  function optionLines(items) {
    const lines = [];
    let cur = [], used = emOf(INDENT);
    items.forEach((it) => {
      const w = emOf(it.text, it.on);
      const need = (cur.length ? emOf(GAP) : 0) + w;
      if (cur.length && used + need > LINE_EM) { lines.push(cur); cur = []; used = emOf(INDENT); }
      used += (cur.length ? emOf(GAP) : 0) + w;
      cur.push(it);
    });
    if (cur.length) lines.push(cur);
    return lines;
  }

  /** 응답 1건 -> 문단들 */
  function responseXml(item, opt, first) {
    const { r, n } = item;
    const { cfg, META, paperDate, splitOther } = opt;
    const out = [];
    const plain = [];
    // 제목 표: C | 제목 | ID
    out.push(table([[
      { text: 'C', w: 3400, c: C_TITLE, pp: P_CENTER, height: 1700 },
      { text: `${cfg.title}${cfg.subtitle ? ' - ' + cfg.subtitle : ''}`, w: W - 3400 - 7600, c: C_SEC, pp: P_CENTER, height: 1700 },
      { text: `ID  ${n}`, w: 7600, c: C_BODY, pp: P_CENTER, height: 1700 },
    ]], { pageBreak: !first }));
    plain.push(`${cfg.title} - ${cfg.subtitle || ''} (ID ${n})`);
    out.push(para(run('', C_NOTE)));
    // 상단 칸 표
    const cw = [6900, 10600, 6300, 8700, 6300];
    cw.push(W - cw.reduce((a, b) => a + b, 0));
    const th = (t, w, extra = {}) => ({ text: t, w, bf: BF_GRAY, c: C_BOLD, pp: P_CENTER, height: 2800, ...extra });
    const td = (t, w, extra = {}) => ({ text: t, w, c: C_BODY, pp: P_CENTER, height: 2800, ...extra });
    out.push(table([
      [th('설문일자', cw[0]), td(paperDate(r), cw[1]), th('조사방법', cw[2]), td(r[META.method] || '', cw[3]), th('조사자명', cw[4]), td(r[META.surveyor] || '', cw[5])],
      [th('세부 서비스 유형 및 서비스명', cw[0] + cw[1], { colSpan: 2 }), td(r[META.service] || '', W - cw[0] - cw[1], { colSpan: 4 })],
    ]));
    // 문항 (영역 제목 + 문항 + 보기는 "다음 문단과 함께" 로 묶여 쪽 끝에서 갈라지지 않음)
    cfg.questions.forEach((q) => {
      if (q.person) return;
      if (q.type === 'section') {
        out.push(para(run('', C_NOTE)));
        out.push(table([[{ text: q.title, w: W, bf: BF_GRAY, c: C_SEC, pp: P_CENTER, height: 1600 }]], { pp: P_KEEP }));
        plain.push(`[${q.title}]`);
        return;
      }
      const v = r[q.label] || '';
      out.push(para(run(q.label, C_BOLD), { pp: P_KEEP }));
      if (q.note) out.push(para(run(q.note, C_NOTE), { pp: P_KEEP }));
      if (q.options) {
        const [base, extra] = splitOther(q, v);
        const items = q.options.map((o, i) => {
          const on = base === o;
          const label = q.other === o ? `${i + 1}. ${o}(적어주세요: ${extra || '        '})` : `${i + 1}. ${o}`;
          return { on, text: `${on ? '■' : '□'} ${label}` };
        });
        const lines = optionLines(items);
        lines.forEach((line, li) => {
          const runs = run(INDENT, C_BODY) + line.map((it, k) =>
            (k ? run(GAP, C_BODY) : '') + run(it.text, it.on ? C_BOLD : C_BODY)).join('');
          out.push(para(runs, { pp: li < lines.length - 1 ? P_KEEP : P_LEFT }));
        });
        plain.push(`${q.label}: ${v}`);
      } else {
        out.push(table([[{ text: v, w: W, c: C_BODY, pp: P_LEFT, height: 7400, valign: 'TOP' }]]));
        plain.push(`${q.label}: ${v}`);
      }
      out.push(para(run('', C_NOTE)));
    });
    if (cfg.thanks) out.push(para(run(`▣ ${cfg.thanks} ▣`, C_BOLD), { pp: P_CENTER }));
    return { xml: out.join(''), text: plain.join('\r\n') };
  }

  /** header.xml 에 "다음 문단과 함께" 문단 모양(22번)을 추가 */
  function patchHeader(xml) {
    const p20 = xml.match(/<hh:paraPr id="20"[\s\S]*?<\/hh:paraPr>/)[0];
    const keep = p20.replace('id="20"', `id="${P_KEEP}"`).replace('keepWithNext="0"', 'keepWithNext="1"').replace('keepLines="0"', 'keepLines="1"');
    return xml.replace(/<hh:paraProperties itemCnt="(\d+)">([\s\S]*?)<\/hh:paraProperties>/, (m0, cnt, b) =>
      `<hh:paraProperties itemCnt="${+cnt + 1}">${b}${keep}</hh:paraProperties>`);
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





