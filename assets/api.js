/*
 * 저장/조회 계층
 * - 구글 시트 연결 전(apiUrl 비어있음): 이 브라우저 localStorage 에 임시 저장
 * - 운영 모드: Google Apps Script 웹앱(구글 시트)으로 전송
 * 응답 1건 형태: { '제출시각': ISO문자열, '응답ID': '...', '<문항 라벨>': '값', ... }
 */
(function () {
  const CFG = window.SURVEY_CONFIG;
  const DEMO_KEY = 'academy_survey_responses_v3';
  const TIME = '제출시각';
  const RID = '응답ID';
  // 종이 설문지 상단 칸
  const META = { date: '설문일자', method: '조사방법', surveyor: '조사자명', service: '세부 서비스 유형 및 서비스명' };

  const uid = () => Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 6);

  function readDemo() {
    try { return JSON.parse(localStorage.getItem(DEMO_KEY) || '[]'); } catch { return []; }
  }
  function writeDemo(list) { localStorage.setItem(DEMO_KEY, JSON.stringify(list)); }

  window.SurveyAPI = {
    TIME, RID, META,
    isDemo() { return !CFG.apiUrl; },

    /** answers: { 라벨: 값(문자열 또는 배열) } */
    async submit(answers, questions) {
      const flat = {};
      for (const [k, v] of Object.entries(answers)) flat[k] = Array.isArray(v) ? v.join(', ') : v;
      const order = [META.date, META.method, META.surveyor, META.service, ...(questions || CFG.questions).filter((q) => q.label).map((q) => q.label)];

      if (this.isDemo()) {
        const list = readDemo();
        list.push({ [TIME]: new Date().toISOString(), [RID]: uid(), ...flat });
        writeDemo(list);
        await new Promise((r) => setTimeout(r, 400));
        return { ok: true };
      }
      // text/plain 으로 보내면 CORS preflight 없이 Apps Script 로 전송됩니다.
      const res = await fetch(CFG.apiUrl, { method: 'POST', body: JSON.stringify({ answers: flat, order }) });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || '제출 실패');
      return data;
    },

    async list(key) {
      if (this.isDemo()) {
        if (key !== CFG.demoAdminPassword) throw new Error('비밀번호가 올바르지 않습니다.');
        return readDemo();
      }
      const res = await fetch(CFG.apiUrl + '?action=list&key=' + encodeURIComponent(key));
      const data = await res.json();
      if (!data.ok) throw new Error(data.error === 'unauthorized' ? '비밀번호가 올바르지 않습니다.' : data.error || '불러오기 실패');
      return data.rows;
    },

    /** 응답 1건 삭제 (rid = 응답ID) */
    async remove(key, rid) {
      if (this.isDemo()) {
        if (key !== CFG.demoAdminPassword) throw new Error('비밀번호가 올바르지 않습니다.');
        writeDemo(readDemo().filter((r) => String(r[RID]) !== String(rid)));
        return { ok: true };
      }
      const res = await fetch(CFG.apiUrl, { method: 'POST', body: JSON.stringify({ action: 'delete', key, id: rid }) });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error === 'unauthorized' ? '비밀번호가 올바르지 않습니다.' : data.error || '삭제 실패');
      return data;
    },

  };
})();



