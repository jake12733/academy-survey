/*
 * 저장/조회 계층: 모든 응답은 구글 시트(Apps Script 웹앱)에 영구 저장됩니다.
 * - 제출 시 응답마다 고유 ID 를 붙여 보내고, 실패하면 자동으로 다시 보냅니다 (서버가 같은 ID 는 한 번만 저장).
 * - 전송이 끝까지 안 되면 이 기기에 보관해 두었다가, 다음에 설문/응답 목록 페이지가 열릴 때 자동으로 다시 보냅니다.
 * - 예전 버전 페이지에서 기기에만 저장된 응답이 있으면 찾아서 구글 시트로 옮깁니다.
 * 응답 1건 형태: { '제출시각': ISO문자열, '응답ID': '...', '<문항 라벨>': '값', ... }
 */
(function () {
  const CFG = window.SURVEY_CONFIG;
  const API = CFG.apiUrl || 'https://script.google.com/macros/s/AKfycbzP-nTpqNsfCDmdX6gy5SgciDjKlWlm9oLGiGv84_fN7y3LMxTzz2D1PYZfn569Xa46BQ/exec';
  const TIME = '제출시각';
  const RID = '응답ID';
  const OUTBOX = 'academy_survey_outbox_v1';
  // 종이 설문지 상단 칸
  const META = { date: '설문일자', method: '조사방법', surveyor: '조사자명', service: '세부 서비스 유형 및 서비스명' };

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function call(url, opt) {
    let res;
    try { res = await fetch(url, opt); } catch (e) { const err = new Error('인터넷 연결을 확인해 주세요.'); err.network = true; throw err; }
    const data = await res.json().catch(() => ({ ok: false, error: '서버 응답을 읽지 못했습니다.' }));
    if (!data.ok) throw new Error(data.error || '요청 실패');
    return data;
  }
  const send = (payload) => call(API, { method: 'POST', body: JSON.stringify(payload) });

  // 같은 응답을 최대 4번까지 다시 보냄 (같은 ID 라 중복 저장 안 됨)
  async function sendWithRetry(payload) {
    let last;
    for (let i = 0; i < 4; i++) {
      try { return await send(payload); } catch (e) { last = e; await sleep(800 * (i + 1)); }
    }
    throw last;
  }

  function readJSON(k) { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch { return []; } }
  function writeJSON(k, v) { try { if (v.length) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch {} }

  // 보관함 + 예전 버전이 기기에만 저장한 응답을 구글 시트로 보냄
  let flushing = null;
  let retryRid = null;
  function flushPending() {
    if (flushing) return flushing;
    flushing = (async () => {
      let sent = 0;
      const keys = Object.keys(localStorage).filter((k) => k === OUTBOX || /^academy_survey_responses/.test(k));
      for (const k of keys) {
        const list = readJSON(k);
        const keep = [];
        for (const item of list) {
          let payload = item;
          if (!item || !item.answers) {
            // 예전 형식: { 제출시각, 응답ID, 라벨: 값 }
            const answers = {};
            for (const [kk, vv] of Object.entries(item || {})) if (kk !== TIME && kk !== RID) answers[kk] = Array.isArray(vv) ? vv.join(', ') : vv;
            payload = { answers, order: Object.keys(answers), rid: 'old-' + (item && item[RID] ? item[RID] : uid()), time: item && item[TIME] };
          }
          try { await send(payload); sent++; } catch (e) { keep.push(item); }
        }
        writeJSON(k, keep);
      }
      return sent;
    })().finally(() => { flushing = null; });
    return flushing;
  }

  window.SurveyAPI = {
    TIME, RID, META,
    isDemo() { return false; },
    flushPending,

    /** answers: { 라벨: 값(문자열 또는 배열) } */
    async submit(answers, questions) {
      const flat = {};
      for (const [k, v] of Object.entries(answers)) flat[k] = Array.isArray(v) ? v.join(', ') : v;
      const order = [META.date, META.method, META.surveyor, META.service, ...(questions || CFG.questions).filter((q) => q.label).map((q) => q.label)];
      // 전송 실패 후 다시 누르면 같은 ID 로 보내서 두 번 저장되지 않게 함
      const payload = { answers: flat, order, rid: retryRid || uid(), time: new Date().toISOString() };
      try {
        const res = await sendWithRetry(payload);
        if (retryRid) writeJSON(OUTBOX, readJSON(OUTBOX).filter((x) => x.rid !== retryRid));
        retryRid = null;
        return res;
      } catch (e) {
        if (!e.network) throw e;
        // 인터넷이 끊긴 경우: 이 기기에 보관해 두고, 연결되면 자동 전송
        retryRid = payload.rid;
        const box = readJSON(OUTBOX).filter((x) => x.rid !== payload.rid); box.push(payload); writeJSON(OUTBOX, box);
        throw new Error('인터넷 연결이 불안정해 아직 전송되지 않았습니다.\n응답은 이 기기에 보관해 두었고, 인터넷이 연결되면 다시 [제출하기]를 눌러 주세요.');
      }
    },

    /** 응답 목록: 구글 시트에서 바로 가져옴 */
    async list() {
      return (await call(API + '?action=list&t=' + Date.now())).rows;
    },

    /** 응답 1건 삭제 (rid = 응답ID). 구글 시트의 "삭제됨" 탭으로 옮겨져 되살릴 수 있습니다. */
    async remove(rid) {
      return sendWithRetry({ action: 'delete', id: rid });
    },
  };

  // 페이지가 열리면 보내지 못한 응답이 있는지 확인해서 자동 전송
  setTimeout(() => { flushPending().catch(() => {}); }, 300);
  window.addEventListener('online', () => { flushPending().catch(() => {}); });
  setInterval(() => { if (localStorage.getItem(OUTBOX)) flushPending().catch(() => {}); }, 20000);
})();

