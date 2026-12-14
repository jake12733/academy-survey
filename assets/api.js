/*
 * 저장/조회 계층
 * - 데모 모드(apiUrl 비어있음): localStorage 에 저장
 * - 운영 모드: Google Apps Script 웹앱(구글 시트)으로 전송
 * 응답 1건 형태: { '제출시각': ISO문자열, '응답ID': '...', '<문항 라벨>': '값', ... }
 */
(function () {
  const CFG = window.SURVEY_CONFIG;
  const DEMO_KEY = 'academy_survey_demo_responses_v2';
  const TIME = '제출시각';
  const RID = '응답ID';
  // 종이 설문지 상단 칸
  const META = { service: '세부 서비스 유형 및 서비스명', method: '조사방법', surveyor: '조사자명' };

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
      const order = [META.service, META.method, META.surveyor, ...(questions || CFG.questions).filter((q) => q.label).map((q) => q.label)];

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

    /* ---- 데모 전용 도구 ---- */
    seedDemo(n = 12) {
      const names = ['김민준', '이서연', '박지호', '최하은', '정도윤', '강서윤', '조예준', '윤지우', '장시우', '임수아', '한주원', '오하린', '서지안', '신유준'];
      const pick = (a) => a[Math.floor(Math.random() * a.length)];
      // 앞쪽 보기(긍정)에 가중치
      const pickPositive = (a) => a[Math.min(a.length - 1, Math.floor(Math.random() * Math.random() * 3.2))];
      const list = readDemo();
      for (let i = 0; i < n; i++) {
        const row = {
          [TIME]: new Date(Date.now() - Math.random() * 6 * 864e5).toISOString(), [RID]: uid(),
          [META.service]: pick(CFG.serviceNames || ['']), [META.method]: CFG.surveyMethod || '온라인', [META.surveyor]: CFG.surveyorName || '',
        };
        for (const q of CFG.questions) {
          if (!q.label) continue;
          let v = '';
          if (q.id === 'childName') v = Math.random() < 0.8 ? pick(names) : '';
          else if (q.scores) v = pickPositive(q.options);
          else if (q.id === 's2') v = pick(q.options.slice(0, 3));
          else if (q.id === 's3') v = Math.random() < 0.9 ? '보호자' : '본인';
          else if (q.id === 's5') v = pick(['30대', '40대', '40대', '50대']);
          else if (q.options) { v = pick(q.options); if (q.other && v === q.other) v += ': 학교 선생님 추천'; }
          else if (q.type === 'textarea') v = pick(['', '', '선생님들의 친절과 자상함', '충분합니다', '상담 시간이 조금 더 길었으면 좋겠습니다.', '교구가 다양해서 아이가 좋아해요.']);
          row[q.label] = v;
        }
        list.push(row);
      }
      writeDemo(list);
    },
    clearDemo() { localStorage.removeItem(DEMO_KEY); },
  };
})();
