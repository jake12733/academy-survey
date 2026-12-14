/*
 * 저장/조회 계층
 * - 데모 모드(apiUrl 비어있음): localStorage 에 저장
 * - 운영 모드: Google Apps Script 웹앱(구글 시트)으로 전송
 * 응답 1건 형태: { '제출시각': ISO문자열, '응답ID': '...', '<문항 라벨>': '값', ... }
 */
(function () {
  const CFG = window.SURVEY_CONFIG;
  const DEMO_KEY = 'academy_survey_demo_responses';
  const TIME = '제출시각';
  const RID = '응답ID';

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function readDemo() {
    try { return JSON.parse(localStorage.getItem(DEMO_KEY) || '[]'); } catch { return []; }
  }
  function writeDemo(list) { localStorage.setItem(DEMO_KEY, JSON.stringify(list)); }

  window.SurveyAPI = {
    TIME, RID,
    isDemo() { return !CFG.apiUrl; },

    /** answers: { 라벨: 값(문자열 또는 배열) } */
    async submit(answers) {
      const flat = {};
      for (const [k, v] of Object.entries(answers)) flat[k] = Array.isArray(v) ? v.join(', ') : v;

      if (this.isDemo()) {
        const list = readDemo();
        list.push({ [TIME]: new Date().toISOString(), [RID]: uid(), ...flat });
        writeDemo(list);
        await new Promise((r) => setTimeout(r, 400));
        return { ok: true };
      }
      // text/plain 으로 보내면 CORS preflight 없이 Apps Script 로 전송됩니다.
      const res = await fetch(CFG.apiUrl, {
        method: 'POST',
        body: JSON.stringify({ answers: flat, order: CFG.questions.filter((q) => q.label).map((q) => q.label) }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || '제출 실패');
      return data;
    },

    async list(key) {
      if (this.isDemo()) {
        if (key !== CFG.demoAdminPassword) throw new Error('비밀번호가 올바르지 않습니다.');
        return readDemo();
      }
      const url = CFG.apiUrl + '?action=list&key=' + encodeURIComponent(key);
      const res = await fetch(url);
      const data = await res.json();
      if (!data.ok) throw new Error(data.error === 'unauthorized' ? '비밀번호가 올바르지 않습니다.' : data.error || '불러오기 실패');
      return data.rows;
    },

    /* ---- 데모 전용 도구 ---- */
    seedDemo(n = 12) {
      const names = ['김민준', '이서연', '박지호', '최하은', '정도윤', '강서윤', '조예준', '윤지우', '장시우', '임수아', '한주원', '오하린', '서지안', '신유준'];
      const pick = (a) => a[Math.floor(Math.random() * a.length)];
      const list = readDemo();
      for (let i = 0; i < n; i++) {
        const row = { [TIME]: new Date(Date.now() - Math.random() * 6 * 864e5).toISOString(), [RID]: uid() };
        let consult = '';
        for (const q of CFG.questions) {
          if (!q.label) continue;
          if (q.showIf && consult !== q.showIf.equals) continue;
          let v = '';
          if (q.id === 'student') v = pick(names);
          else if (q.id === 'className') v = pick(['A반', 'B반', 'C반']);
          else if (q.id === 'phone') v = '010-' + (1000 + Math.floor(Math.random() * 9000)) + '-' + (1000 + Math.floor(Math.random() * 9000));
          else if (q.type === 'scale') v = q.options[Math.min(4, Math.floor(Math.random() * 3) + 2)];
          else if (q.type === 'checkbox') v = q.options.filter(() => Math.random() < 0.4).join(', ') || q.options[0];
          else if (q.options) v = pick(q.options);
          else if (q.type === 'textarea') v = pick(['', '', '항상 감사합니다.', '숙제 피드백을 조금 더 자세히 받고 싶어요.', '셔틀 시간이 조금 앞당겨지면 좋겠습니다.']);
          if (q.id === 'consult') consult = v;
          row[q.label] = v;
        }
        list.push(row);
      }
      writeDemo(list);
    },
    clearDemo() { localStorage.removeItem(DEMO_KEY); },
  };
})();
