/*
 * 저장/조회 계층: 모든 응답은 구글 시트(Apps Script 웹앱)에 영구 저장됩니다.
 * 기기(브라우저)에만 저장하는 방식은 없습니다. 어느 컴퓨터/휴대폰에서 제출해도 같은 목록에 보입니다.
 * 응답 1건 형태: { '제출시각': ISO문자열, '응답ID': '...', '<문항 라벨>': '값', ... }
 */
(function () {
  const CFG = window.SURVEY_CONFIG;
  const API = CFG.apiUrl || 'https://script.google.com/macros/s/AKfycbzP-nTpqNsfCDmdX6gy5SgciDjKlWlm9oLGiGv84_fN7y3LMxTzz2D1PYZfn569Xa46BQ/exec';
  const TIME = '제출시각';
  const RID = '응답ID';
  // 종이 설문지 상단 칸
  const META = { date: '설문일자', method: '조사방법', surveyor: '조사자명', service: '세부 서비스 유형 및 서비스명' };

  async function call(url, opt) {
    let res;
    try { res = await fetch(url, opt); } catch (e) { throw new Error('인터넷 연결을 확인해 주세요.'); }
    const data = await res.json().catch(() => ({ ok: false, error: '서버 응답을 읽지 못했습니다.' }));
    if (!data.ok) throw new Error(data.error || '요청 실패');
    return data;
  }

  window.SurveyAPI = {
    TIME, RID, META,
    isDemo() { return false; },

    /** answers: { 라벨: 값(문자열 또는 배열) } */
    async submit(answers, questions) {
      const flat = {};
      for (const [k, v] of Object.entries(answers)) flat[k] = Array.isArray(v) ? v.join(', ') : v;
      const order = [META.date, META.method, META.surveyor, META.service, ...(questions || CFG.questions).filter((q) => q.label).map((q) => q.label)];
      // text/plain 으로 보내면 CORS preflight 없이 Apps Script 로 전송됩니다.
      return call(API, { method: 'POST', body: JSON.stringify({ answers: flat, order }) });
    },

    /** 응답 목록: 구글 시트에서 바로 가져옴 */
    async list() {
      return (await call(API + '?action=list&t=' + Date.now())).rows;
    },

    /** 응답 1건 삭제 (rid = 응답ID) */
    async remove(rid) {
      return call(API, { method: 'POST', body: JSON.stringify({ action: 'delete', id: rid }) });
    },
  };
})();
