// 예전에 저장된(캐시된) 옛날 페이지가 이 파일을 불러오면 최신 페이지로 강제 이동합니다.
(function () {
  var NEED = 14;
  if (!(window.APP_VERSION >= NEED)) {
    try {
      var u = new URL(location.href);
      if (u.searchParams.get('v') !== String(NEED)) { u.searchParams.set('v', NEED); location.replace(u.href); }
    } catch (e) {}
  }
})();
/*
 * 설문 설정 파일: 학원 정보와 설문 문항은 여기서만 고치면 됩니다.
 * 원본: 사회서비스 모니터링 조사 - 지역사회서비스투자사업 (종이 설문지 3쪽)
 *
 * apiUrl 을 비워두면 "데모 모드"(응답이 이 기기 브라우저에만 저장)로 동작합니다.
 * 구글 시트 연결 후 Apps Script 웹앱 URL 을 넣으면 실제 운영 모드가 됩니다.
 *
 * 문항 type: text | textarea | radio | checkbox | select | section
 *   options : 보기 목록 (번호는 자동으로 1, 2, 3... 붙음)
 *   scores  : 만족도 점수 (보기 순서대로, 평균 계산용. null 은 평균에서 제외)
 *   other   : 이 보기를 고르면 "적어주세요" 입력칸이 나옴 (예: '기타')
 *   note    : 문항 아래 안내문
 *   short   : 관리자 화면 표에 쓰는 짧은 이름
 *   cols    : 보기를 2열로 보여줄 때 2
 */
const AGREE = ['매우 그렇다', '약간 그렇다', '보통이다', '거의 그렇지 않다', '전혀 그렇지 않다'];
const AGREE_SCORES = [5, 4, 3, 2, 1];

window.SURVEY_CONFIG = {
  academyName: '', // 학원 이름 (비워두면 표시 안 함)
  title: '사회서비스 모니터링 조사',
  subtitle: '지역사회서비스투자사업',

  // 종이 설문지 상단 칸 (학부모에게는 보이지 않고 자동으로 기록됨)
  serviceNames: ['아동정서발달지원서비스', '우리아이심리지원서비스'], // 세부 서비스 유형 및 서비스명. 2개 이상이면 학부모가 고르게 됨
  surveyMethod: '비대면', // 조사방법
  surveyorName: '이하이', // 조사자명

  apiUrl: 'https://script.google.com/macros/s/AKfycbzP-nTpqNsfCDmdX6gy5SgciDjKlWlm9oLGiGv84_fN7y3LMxTzz2D1PYZfn569Xa46BQ/exec', // 구글 시트 저장소
  surveyUrl: 'https://jake12733.github.io/academy-survey/', // 학부모에게 보낼 설문 링크

  questions: [
    // ---- 응답자 인적사항 (person: true -> 원장 화면에만 표시, 종이 설문지 양식 인쇄에는 안 나옴) ----
    { type: 'section', title: '응답자 정보', person: true },
    { id: 'pName', label: '응답자(보호자) 성명', short: '응답자', type: 'text', required: true, person: true },
    { id: 'pPhone', label: '연락처', short: '연락처', type: 'tel', required: true, person: true },
    { id: 'pChild', label: '이용자(아동) 성명', short: '이용자(아동)', type: 'text', required: true, person: true },
    {
      id: 'pAgree', label: '개인정보 수집·이용 동의', short: '개인정보 동의', type: 'consent', required: true, person: true,
      note: '수집 항목: 성명, 연락처, 이용자(아동) 성명\n수집 목적: 설문 제출 확인 및 서비스 모니터링 관련 연락\n보유 기간: 모니터링 조사 종료 후 파기\n동의를 거부할 수 있으나, 거부 시 설문 제출이 어렵습니다.',
      text: '위 내용을 확인했으며 동의합니다.',
    },

    { type: 'section', title: '일반사항' },
    { id: 's1', label: '선문1) 이용자 성별', short: '이용자 성별', type: 'radio', required: true, options: ['남자', '여자'], cols: 2 },
    {
      id: 's2', label: '선문2) 이용자 연령대', short: '이용자 연령대', type: 'radio', required: true, cols: 2,
      options: ['미취학 10대 미만', '취학 10대 미만', '10대', '20대', '30대', '40대', '50대', '60대', '70대 이상'],
    },
    { id: 's3', label: '선문3) (응답자와) 이용자와의 관계', short: '관계', type: 'radio', required: true, options: ['본인', '보호자'], cols: 2 },
    { id: 's4', label: '선문4) 보호자 성별', short: '보호자 성별', type: 'radio', required: true, options: ['남자', '여자'], cols: 2 },
    {
      id: 's5', label: '선문5) 보호자 연령대', short: '보호자 연령대', type: 'radio', required: true, cols: 2,
      options: ['20대 미만', '20대', '30대', '40대', '50대', '60대', '70대 이상'],
    },
    {
      id: 's6', label: '선문6) (이용자)께서 우리 기관의 서비스를 이용하신 기간은 얼마나 되십니까?', short: '이용 기간', type: 'radio', required: true,
      options: ['6개월 미만', '1년 미만', '1년 이상 2년 미만', '2년 이상 3년 미만', '3년 이상 4년 미만', '4년 이상'],
    },

    { type: 'section', title: '서비스 선택' },
    {
      id: 'q1', label: '문1) 우리 기관을 어떻게 알게 되셨습니까?', short: '문1 알게 된 경로', type: 'radio', required: true, other: '기타',
      options: ['인터넷, SNS 홍보', '제공기관의 홍보물', '주변 이웃, 지인, 타기관의 소개', '서비스 이용경험자의 추천', '지자체(시군구) 안내', '기타'],
    },
    {
      id: 'q2', label: '문2) 우리 기관을 선택한 가장 중요한 기준은 무엇입니까?', short: '문2 선택 기준', type: 'radio', required: true, other: '기타',
      options: ['기관 규모 및 인지도', '이용 경험자의 평가, 후기', '이용 상담 등 기관의 친절성', '제공기관과의 거리', '서비스 비용', '기타'],
    },

    { type: 'section', title: '서비스 안내' },
    {
      id: 'q3', label: '문3) 서비스 이용과 관련하여 우리 기관으로부터 충분한 설명을 들었다고 느끼셨습니까?', short: '문3 충분한 설명',
      note: '※ 안내사항: 표준서비스 내용 및 부가서비스 안내, 계약체결과 본인 부담금',
      type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES,
    },
    { id: 'q4', label: '문4) 우리 기관에서 서비스 시작 전에 상담과 사전검사를 받으셨습니까?', short: '문4 사전상담·검사', type: 'radio', required: true, options: ['그렇다', '그렇지 않다'], cols: 2 },

    { type: 'section', title: '서비스 제공' },
    { id: 'q5', label: '문5) 제공인력은 표준서비스 내에서 (이용자)께서 필요로 하는 서비스를 적절히 제공하였습니까?', short: '문5 적절한 제공', type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES },
    { id: 'q6', label: '문6) 제공인력은 서비스 제공에 필요한 지식 등 전문성을 갖추고 있었습니까?', short: '문6 전문성', type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES },
    { id: 'q7', label: '문7) 제공인력은 친절하였습니까?', short: '문7 친절', type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES },
    { id: 'q8', label: '문8) 제공인력은 약속한 날짜와 시간을 잘 지켰습니까?', short: '문8 약속 준수', type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES },
    { id: 'q9', label: '문9) 서비스가 사전 계약내용과 동일하게 제공되었습니까?', short: '문9 계약 동일', type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES },

    { type: 'section', title: '기관 방문형 서비스' },
    { id: 'q10', label: '문10) 서비스가 제공되는 시설 환경에 만족하십니까?', short: '문10 시설 환경', type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES },
    { id: 'q11', label: '문11) 서비스에 활용되는 교재, 교구에 대해서 만족하십니까?', short: '문11 교재·교구', type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES },
    {
      id: 'q12', label: '문12) 우리 기관은 서비스 이용과 관련해 (이용자)의 불편사항을 해결하기 위해 노력하였다고 생각하십니까?', short: '문12 불편 해결',
      type: 'radio', required: true, options: [...AGREE, '불편한 점 없었다'], scores: [...AGREE_SCORES, null],
    },

    { type: 'section', title: '서비스 성과' },
    { id: 'q13', label: '문13) 서비스는 (이용자)께 도움이 되었습니까?', short: '문13 도움', type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES },
    { id: 'q14', label: '문14) 서비스를 제공한 제공인력을 다른 이용(예정)자께 추천하실 의향이 있으십니까?', short: '문14 추천 의향', type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES },
    {
      id: 'q15', label: '문15) 앞서 답변하신 여러 가지 사항을 생각할 때, 이용하고 계신 우리 기관 및 제공인력에 대해 전반적으로 만족하십니까?', short: '문15 전반 만족',
      type: 'radio', required: true, options: AGREE, scores: AGREE_SCORES, overall: true,
    },

    { type: 'section', title: '이용자 의견' },
    { id: 'q16', label: '문16) (이용자)께서 받으신 서비스 중에 가장 만족했던 서비스와 불만족했던 서비스가 있으시다면 말씀해 주시기 바랍니다.', short: '문16 만족/불만족 서비스', type: 'textarea' },
    { id: 'q17', label: '문17) 우리 기관이 더 좋은 서비스를 제공하기 위해 필요한 사항이 있다면 말씀해 주시기 바랍니다.', short: '문17 건의사항', type: 'textarea' },
  ],

  thanks: '끝까지 설문에 참여해 주셔서 대단히 감사합니다.',
};





