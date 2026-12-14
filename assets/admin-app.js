/*
 * 응답 목록 페이지 (로그인/비밀번호 없음)
 * - 구글 시트에 저장된 응답을 바로 불러와 보여 줍니다. 어느 컴퓨터에서 열어도 같은 목록입니다.
 */
(function () {
  const CFG = window.SURVEY_CONFIG;
  const { TIME, RID, META } = SurveyAPI;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const QS = CFG.questions.filter((q) => q.label);
  const Q = (id) => QS.find((q) => q.id === id);
  const surveyUrl = CFG.surveyUrl || new URL('./', location.href).href;

  // ---------- 화면 ----------
  document.head.insertAdjacentHTML('beforeend', `<style>
    .simple-top { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 8px 0 16px; }
    .simple-top h1 { margin: 0; font-size: 22px; }
    .simple-top .count { color: var(--muted); font-size: 15px; margin-top: 4px; }
    .simple-top .count b { color: var(--brand); font-size: 18px; }
    .who { color: var(--muted); font-size: 13px; margin-bottom: 6px; }
    td.num { color: var(--muted); width: 60px; }
    td.memo { max-width: 340px; overflow: hidden; text-overflow: ellipsis; color: var(--muted); }
    .viewer-bg { position: fixed; inset: 0; background: rgba(20,25,40,.45); z-index: 20; display: flex; align-items: center; justify-content: center; padding: 16px; }
    .viewer { background: #fff; border-radius: 14px; width: min(860px, 100%); height: min(94vh, 1200px); display: flex; flex-direction: column; overflow: hidden; }
    .viewer-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 12px 16px; border-bottom: 1px solid var(--line); }
    .viewer-bar b { font-size: 16px; }
    .person-box { display: flex; flex-wrap: wrap; gap: 8px 22px; padding: 12px 16px; background: #f8f9fc; border-bottom: 1px solid var(--line); font-size: 14px; }
    .person-box span { color: var(--muted); margin-right: 6px; }
    .btn.del { padding: 5px 10px; font-size: 13px; }
    .viewer iframe { flex: 1; border: 0; width: 100%; background: #fff; }
    .gate { max-width: 440px; margin: 14vh auto 0; text-align: center; }
    .gate h1 { font-size: 22px; margin: 0 0 8px; }
    .gate p { color: var(--muted); margin: 0 0 18px; line-height: 1.6; }
  </style>`);

  document.body.insertAdjacentHTML('beforeend', `
    <div id="gateView" class="wrap"><div class="card gate"><h1>설문 응답 목록</h1><p id="gateMsg">불러오는 중...</p><div id="gateAction"></div></div></div>
    <div id="appView" class="wrap wide hidden">
      <div class="simple-top">
        <div>
          <h1 id="title"></h1>
          <div class="count">제출된 설문 <b id="count">0</b>건 <span id="syncState" style="font-size:12px;margin-left:6px"></span></div>
        </div>
        <div class="actions">
          <button class="btn small" id="copyLinkBtn">설문 링크 복사</button>
          <button class="btn small" id="refreshBtn">새로고침</button>
          <button class="btn small" id="printAllBtn">전체 인쇄</button>
          <button class="btn small" id="hwpAllBtn">전체 한글 다운로드</button>
          <button class="btn small primary" id="csvBtn">엑셀 다운로드</button>
        </div>
      </div>
      <div class="table-wrap"><table id="table"></table></div>
    </div>
    <div id="viewer" class="viewer-bg hidden">
      <div class="viewer">
        <div class="viewer-bar">
          <b id="viewerTitle"></b>
          <div class="actions">
            <button class="btn small primary" id="viewerPrint">인쇄</button>
            <button class="btn small" id="viewerHwp">한글 다운로드</button>
            <button class="btn small danger" id="viewerDelete">삭제</button>
            <button class="btn small" id="viewerClose">닫기</button>
          </div>
        </div>
        <div class="person-box" id="personBox"></div>
        <iframe id="viewerFrame" title="설문지"></iframe>
      </div>
    </div>`);

  $('#title').textContent = (CFG.academyName ? CFG.academyName + ' ' : '') + CFG.title;
  document.title = '응답 목록 | ' + CFG.title;

  // ---------- 데이터 ----------
  let rows = []; // 오래된 순
  const CACHE_KEY = 'survey_admin_rows_v1';
  const sortRows = (list) => list.slice().sort((a, b) => new Date(a[TIME]) - new Date(b[TIME]));
  let loading = null;
  const pendingDel = new Set(); // 삭제 요청 중인 응답ID
  let lastSig = '';
  // 구글에서 최신 목록을 받아 와 바뀐 경우에만 다시 그림 (동시에 여러 번 부르지 않음)
  function load() {
    if (loading) return loading;
    $('#syncState').textContent = '· 확인 중';
    loading = SurveyAPI.list().then((all) => {
      const list = all.filter((x) => !pendingDel.has(String(x[RID])));
      const sig = JSON.stringify(list);
      if (sig !== lastSig) {
        lastSig = sig;
        rows = sortRows(list);
        renderTable();
        try { localStorage.setItem(CACHE_KEY, sig); } catch (e) {}
      }
      $('#syncState').textContent = '';
    }).catch((e) => { $('#syncState').textContent = '· 연결 확인 중'; throw e; })
      .finally(() => { loading = null; });
    return loading;
  }
  function showApp() {
    $('#gateView').classList.add('hidden');
    $('#appView').classList.remove('hidden');
  }
  function gate(msg, actionHtml = '') {
    $('#gateMsg').innerHTML = msg;
    $('#gateAction').innerHTML = actionHtml;
    $('#gateView').classList.remove('hidden');
    $('#appView').classList.add('hidden');
  }
  async function start() {
    // 1) 마지막으로 본 목록을 바로 보여 줌 (기다림 없음)
    let hadCache = false;
    try {
      const c = localStorage.getItem(CACHE_KEY);
      if (c) { lastSig = c; rows = sortRows(JSON.parse(c)); renderTable(); showApp(); hadCache = true; }
    } catch (e) {}
    // 2) 뒤에서 최신 목록으로 바로 갱신
    try {
      await load();
      showApp();
    } catch (e) {
      if (!hadCache) gate('응답을 불러오지 못했습니다.<br />' + esc(e.message || e), '<button class="btn block" onclick="location.reload()">다시 시도</button>');
    }
    // 3) 화면을 보고 있는 동안 5초마다 새 응답 확인, 다른 창에 갔다 오면 즉시 확인
    setInterval(() => { if (!document.hidden && $('#viewer').classList.contains('hidden')) load().catch(() => {}); }, 5000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) load().catch(() => {}); });
    window.addEventListener('focus', () => load().catch(() => {}));
  }
  // ---------- 날짜/값 ----------
  const fmtTime = (iso) => {
    const d = new Date(iso);
    if (isNaN(d)) return esc(iso);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  const fmtPaperDate = (iso) => {
    const d = new Date(iso);
    return isNaN(d) ? '' : `${String(d.getFullYear()).slice(2)}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  };
  const paperDate = (r) => {
    const v = r[META.date];
    if (v) {
      const m = String(v).match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
      if (m) return `${m[1].slice(2)}년 ${+m[2]}월 ${+m[3]}일`;
      const d = new Date(v);
      if (!isNaN(d)) return fmtPaperDate(d);
      return esc(v);
    }
    return fmtPaperDate(r[TIME]);
  };
  const splitOther = (q, v) => (q.other && v && String(v).startsWith(q.other) ? [q.other, String(v).slice(q.other.length).replace(/^:\s*/, '')] : [v, '']);
  const optIndex = (q, v) => (q.options ? q.options.indexOf(splitOther(q, v)[0]) : -1);

  // ---------- 목록 ----------
  function renderTable() {
    $('#count').textContent = rows.length;
    const overall = QS.find((q) => q.overall);
    const P = QS.filter((q) => q.person && q.type !== 'consent');
    const head = `<thead><tr><th>번호</th>${P.map((q) => `<th>${esc(q.short || q.label)}</th>`).join('')}<th>서비스</th><th>설문일자</th><th>전반적 만족도 (문15)</th><th>의견 (문16·17)</th><th></th></tr></thead>`;
    const cols = P.length + 6;
    if (!rows.length) { $('#table').innerHTML = head + `<tbody><tr><td colspan="${cols}" class="empty">아직 제출된 설문이 없습니다.</td></tr></tbody>`; return; }
    const body = rows.map((r, i) => ({ r, n: i + 1 })).reverse().map(({ r, n }) => {
      const memo = [r[Q('q16')?.label], r[Q('q17')?.label]].filter(Boolean).join(' / ');
      return `<tr data-n="${n}"><td class="num">${n}</td>${P.map((q) => `<td>${esc(r[q.label]) || '-'}</td>`).join('')}<td>${esc(r[META.service]) || '-'}</td><td>${paperDate(r)}</td><td>${esc(overall ? r[overall.label] : '')}</td><td class="memo">${esc(memo) || '-'}</td><td><button class="btn small danger del" data-del="${n}">삭제</button></td></tr>`;
    }).join('');
    $('#table').innerHTML = head + `<tbody>${body}</tbody>`;
  }

  // ---------- 종이 설문지 양식 ----------
  const FORM_CSS = `@page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:'Malgun Gothic','Apple SD Gothic Neo',sans-serif;color:#000;margin:0;padding:14px;font-size:10.5px;line-height:1.45}
    @media print{body{padding:0}}
    .page{page-break-after:always;margin-bottom:24px}.page:last-child{page-break-after:auto;margin-bottom:0}
    .ph{display:flex;border:2px solid #000;align-items:stretch;margin-bottom:6px}.ph .c{font-weight:800;font-size:16px;padding:4px 12px;border-right:2px solid #000}
    .ph .t{flex:1;text-align:center;font-weight:700;font-size:14px;padding:5px}.ph .id{border-left:2px solid #000;padding:6px 10px;white-space:nowrap}
    .pm{width:100%;border-collapse:collapse;margin-bottom:10px}.pm th,.pm td{border:1px solid #000;padding:5px 6px;text-align:center}.pm th{background:#e9e9e9;font-weight:600}
    .cols{column-count:2;column-gap:18px}.sec{break-inside:avoid;background:#d9d9d9;border:1px solid #777;text-align:center;font-weight:700;padding:3px;margin:8px 0 6px}
    .pq{break-inside:avoid;margin-bottom:8px}.pl{font-weight:600}.pn{color:#444;font-size:9.5px;margin:1px 0 2px 10px}
    .po{display:flex;flex-wrap:wrap;gap:1px 12px;margin:3px 0 0 10px}.po span{white-space:nowrap}.ck{font-size:12px}
    .pt{border:1px solid #000;min-height:34px;padding:5px;margin-top:3px;white-space:pre-wrap}.pe{text-align:center;font-weight:700;margin-top:10px}`;

  function formHtml(r, n) {
    const box = (on) => (on ? '<b class="ck">☑</b>' : '☐');
    let html = '';
    CFG.questions.forEach((q) => {
      if (q.person) return;
      if (q.type === 'section') { html += `<div class="sec">${esc(q.title)}</div>`; return; }
      const v = r[q.label] || '';
      html += `<div class="pq"><div class="pl">${esc(q.label)}</div>`;
      if (q.note) html += `<div class="pn">${esc(q.note)}</div>`;
      if (q.options) {
        const [base, extra] = splitOther(q, v);
        html += '<div class="po">' + q.options.map((o, i) => {
          const txt = q.other === o ? `${esc(o)}(적어주세요: ${esc(extra) || '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;'})` : esc(o);
          return `<span>${box(base === o)} ${i + 1}. ${txt}</span>`;
        }).join('') + '</div>';
      } else {
        html += `<div class="pt">${esc(v) || '&nbsp;'}</div>`;
      }
      html += '</div>';
    });
    return `<section class="page">
      <div class="ph"><span class="c">C</span><span class="t">${esc(CFG.title)} - ${esc(CFG.subtitle || '')}</span><span class="id">ID ${n}</span></div>
      <table class="pm">
        <tr><th>설문일자</th><td>${paperDate(r)}</td><th>조사방법</th><td>${esc(r[META.method] || '')}</td><th>조사자명</th><td>${esc(r[META.surveyor] || '')}</td></tr>
        <tr><th colspan="2">세부 서비스 유형 및 서비스명</th><td colspan="4">${esc(r[META.service] || '')}</td></tr>
      </table>
      <div class="cols">${html}</div>
      ${CFG.thanks ? `<div class="pe">▣ ${esc(CFG.thanks)} ▣</div>` : ''}
    </section>`;
  }
  const docHtml = (items) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(CFG.title)}</title><style>${FORM_CSS}</style></head><body>${items.map(({ r, n }) => formHtml(r, n)).join('')}</body></html>`;

  let viewing = 0;
  function openViewer(n) {
    const r = rows[n - 1];
    if (!r) return;
    viewing = n;
    $('#viewerTitle').textContent = `${n}번 설문`;
    const P = QS.filter((q) => q.person);
    $('#personBox').innerHTML = P.map((q) => `<div><span>${esc(q.short || q.label)}</span><b>${esc(r[q.label]) || '-'}</b></div>`).join('') +
      `<div><span>제출일시</span><b>${fmtTime(r[TIME])}</b></div>`;
    $('#viewerFrame').srcdoc = docHtml([{ r, n }]);
    $('#viewer').classList.remove('hidden');
  }

  // ---------- 삭제 ----------
  async function deleteRow(n) {
    const r = rows[n - 1];
    if (!r) return false;
    const who = (Q('pName') && r[Q('pName').label]) || `${n}번`;
    if (!confirm(`${who} 님의 설문을 삭제할까요?\n삭제한 설문은 구글 시트의 [삭제됨] 탭에 보관되어 나중에 되살릴 수 있습니다.`)) return false;
    // 화면에서 먼저 바로 지우고, 구글 시트 삭제는 뒤에서 처리
    const rid = String(r[RID]);
    pendingDel.add(rid);
    rows = rows.filter((x) => String(x[RID]) !== rid);
    lastSig = '';
    renderTable();
    SurveyAPI.remove(rid)
      .catch((e) => alert('삭제하지 못했습니다.\n' + (e.message || e)))
      .finally(() => { pendingDel.delete(rid); load().catch(() => {}); });
    return true;
  }
  $('#table').addEventListener('click', async (e) => {
    const del = e.target.closest('[data-del]');
    if (del) { e.stopPropagation(); await deleteRow(Number(del.dataset.del)); return; }
    const tr = e.target.closest('tr[data-n]');
    if (tr) openViewer(Number(tr.dataset.n));
  });
  $('#viewerDelete').addEventListener('click', async () => { if (await deleteRow(viewing)) $('#viewer').classList.add('hidden'); });
  $('#viewerClose').addEventListener('click', () => $('#viewer').classList.add('hidden'));
  $('#viewer').addEventListener('click', (e) => { if (e.target.id === 'viewer') $('#viewer').classList.add('hidden'); });
  $('#viewerPrint').addEventListener('click', () => { const w = $('#viewerFrame').contentWindow; w.focus(); w.print(); });

  // ---------- 한글(HWPX) ----------
  const hwpOpt = () => ({ cfg: CFG, META, paperDate, splitOther });
  const nameOf = (r) => (Q('pName') && r[Q('pName').label]) || '';
  const safe = (s) => String(s).replace(/[\\/:*?"<>|]/g, '').trim();
  $('#viewerHwp').addEventListener('click', async () => {
    const r = rows[viewing - 1];
    if (!r) return;
    try { await HwpxExport.download([{ r, n: viewing }], hwpOpt(), safe(`모니터링설문_${viewing}번${nameOf(r) ? '_' + nameOf(r) : ''}`)); }
    catch (e) { alert('한글 파일을 만들지 못했습니다.\n' + e.message); }
  });
  $('#hwpAllBtn').addEventListener('click', async () => {
    if (!rows.length) { alert('다운로드할 설문이 없습니다.'); return; }
    try { await HwpxExport.download(rows.map((r, i) => ({ r, n: i + 1 })), hwpOpt(), `모니터링설문_전체_${rows.length}건_${new Date().toISOString().slice(0, 10)}`); }
    catch (e) { alert('한글 파일을 만들지 못했습니다.\n' + e.message); }
  });

  // ---------- 인쇄/엑셀/기타 ----------
  $('#printAllBtn').addEventListener('click', () => {
    if (!rows.length) { alert('인쇄할 설문이 없습니다.'); return; }
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    f.srcdoc = docHtml(rows.map((r, i) => ({ r, n: i + 1 })));
    f.onload = () => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 1000); };
    document.body.appendChild(f);
  });
  $('#refreshBtn').addEventListener('click', async (e) => { e.target.disabled = true; try { await load(); } catch (err) { alert(err.message || err); } finally { e.target.disabled = false; } });
  $('#copyLinkBtn').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(surveyUrl); alert('설문 링크를 복사했습니다.\n' + surveyUrl); }
    catch { prompt('아래 링크를 복사해 주세요.', surveyUrl); }
  });
  $('#csvBtn').addEventListener('click', () => {
    const header = ['번호', '제출일시', '설문일자', META.method, META.surveyor, META.service, ...QS.map((q) => q.label)];
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const val = (q, v) => { const i = optIndex(q, v); return i >= 0 ? `${i + 1}. ${v}` : v; };
    const lines = [header.map(cell).join(',')].concat(rows.map((r, i) =>
      [i + 1, fmtTime(r[TIME]), paperDate(r), r[META.method], r[META.surveyor], r[META.service], ...QS.map((q) => val(q, r[q.label]))].map(cell).join(',')));
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `모니터링설문_응답_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 1000);
  });

  start();
})();



