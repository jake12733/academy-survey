/*
 * 설문 설정 파일
 * - 학원 이름, 설문 문항은 전부 여기서만 고치면 됩니다.
 * - apiUrl 을 비워두면 "데모 모드"(응답이 이 기기 브라우저에만 저장)로 동작합니다.
 *   구글 시트 연결 후 Apps Script 웹앱 URL 을 넣으면 실제 운영 모드가 됩니다.
 *
 * 문항 type: text | textarea | select | radio | checkbox | scale | section
 * showIf: { id: '다른문항id', equals: '값' }  -> 조건부로 보이는 문항
 * short: 관리자 화면 표/요약에 쓸 짧은 이름 (선택)
 */
window.SURVEY_CONFIG = {
  academyName: 'OO학원',
  title: '학부모 만족도 설문',
  description:
    '안녕하세요, 학부모님. 더 나은 수업을 위해 짧은 설문을 부탁드립니다.\n작성은 2~3분이면 충분하며, 응답 내용은 원장만 확인합니다.',
  apiUrl: '', // 예: 'https://script.google.com/macros/s/XXXX/exec'
  demoAdminPassword: '1234', // 데모 모드 전용. 운영 모드에서는 Apps Script 의 ADMIN_KEY 로 확인합니다.

  questions: [
    { type: 'section', title: '기본 정보' },
    { id: 'student', label: '학생 이름', type: 'text', required: true, placeholder: '예: 홍길동' },
    {
      id: 'grade', label: '학년', type: 'select', required: true,
      options: ['초1', '초2', '초3', '초4', '초5', '초6', '중1', '중2', '중3', '고1', '고2', '고3'],
    },
    { id: 'className', label: '반', type: 'text', placeholder: '예: A반 (모르시면 비워두셔도 됩니다)' },
    { id: 'respondent', label: '작성자', type: 'radio', required: true, options: ['어머니', '아버지', '기타 보호자'] },

    { type: 'section', title: '수업 만족도' },
    {
      id: 'overall', label: '학원 수업에 전반적으로 만족하시나요?', short: '전반 만족도', type: 'scale', required: true,
      options: ['매우 불만족', '불만족', '보통', '만족', '매우 만족'],
    },
    {
      id: 'teacher', label: '담당 선생님의 지도에 만족하시나요?', short: '선생님 만족도', type: 'scale', required: true,
      options: ['매우 불만족', '불만족', '보통', '만족', '매우 만족'],
    },
    { id: 'homework', label: '과제량은 어떤가요?', short: '과제량', type: 'radio', required: true, options: ['많다', '적당하다', '적다'] },
    {
      id: 'likes', label: '자녀가 학원에서 좋아하는 점 (복수 선택)', short: '좋아하는 점', type: 'checkbox',
      options: ['수업 내용', '선생님', '친구들', '시설·환경', '학습 관리·피드백', '기타'],
    },

    { type: 'section', title: '상담' },
    { id: 'consult', label: '원장 상담을 희망하시나요?', short: '상담 희망', type: 'radio', required: true, options: ['희망', '희망하지 않음'] },
    {
      id: 'consultTime', label: '상담 희망 시간대 (복수 선택)', short: '상담 시간대', type: 'checkbox', required: true,
      options: ['평일 오전', '평일 오후', '평일 저녁', '주말'],
      showIf: { id: 'consult', equals: '희망' },
    },
    { id: 'phone', label: '연락받으실 번호', short: '연락처', type: 'text', placeholder: '010-0000-0000', showIf: { id: 'consult', equals: '희망' } },

    { type: 'section', title: '의견' },
    { id: 'comment', label: '학원에 바라는 점이나 건의사항을 자유롭게 적어주세요.', short: '건의사항', type: 'textarea', placeholder: '선택 사항입니다.' },
  ],
};
