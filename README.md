# 학부모 설문 시스템

종이 설문지를 대신하는 웹 설문입니다. 학부모는 링크로 들어와 작성하고, 원장은 관리자 페이지에서 응답을 확인합니다.

| 페이지 | 주소 | 용도 |
|---|---|---|
| 설문 | `/` (index.html) | 학부모용. 링크를 카톡/문자로 보냄 |
| 관리자 | `/admin.html` | 원장용. 비밀번호로 접속, 요약/목록/CSV 다운로드 |

## 구조

```
index.html              학부모 설문 페이지
admin.html              원장 관리자 페이지
assets/survey-config.js 학원 이름, 문항, API 주소 (여기만 고치면 됨)
assets/api.js           저장/조회 (데모: 브라우저 저장, 운영: 구글 시트)
assets/style.css        디자인
apps-script/Code.gs     구글 시트 백엔드 (Apps Script 에 붙여넣기)
```

## 모드

- **데모 모드** (`apiUrl` 비어있음): 응답이 그 기기 브라우저에만 저장됩니다. 화면 확인용. 관리자 비밀번호 `1234`.
- **운영 모드**: `apps-script/Code.gs` 를 구글 시트에 설치하고 웹앱 URL 을 `apiUrl` 에 넣으면, 모든 학부모 응답이 구글 시트에 모이고 관리자 페이지에서 보입니다. 관리자 비밀번호는 Apps Script 스크립트 속성 `ADMIN_KEY` 로 정하며 코드에 남지 않습니다.

## 문항 바꾸기

`assets/survey-config.js` 의 `questions` 배열을 수정합니다.
지원 형식: `text`, `textarea`, `select`, `radio`, `checkbox`, `scale`(1~5점), `section`(구분 제목), `showIf`(조건부 문항).
