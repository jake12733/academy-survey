/**
 * 학부모 설문 백엔드 (Google Apps Script + Google Sheets)
 *
 * 설치 방법
 * 1. 구글 시트를 새로 만든다 (예: "학부모 설문 응답").
 * 2. 메뉴 [확장 프로그램] > [Apps Script] 를 열고, 이 파일 내용을 통째로 붙여넣는다.
 * 3. 왼쪽 [프로젝트 설정(톱니)] > [스크립트 속성] 에 ADMIN_KEY = 원장 비밀번호 를 추가한다.
 * 4. [배포] > [새 배포] > 유형: 웹 앱
 *      - 실행 사용자: 나
 *      - 액세스 권한: 모든 사용자
 *    배포 후 나오는 웹 앱 URL(…/exec)을 assets/survey-config.js 의 apiUrl 에 넣는다.
 *
 * 응답은 "응답" 시트에 한 줄씩 쌓인다. 1행은 문항 이름(헤더)이다.
 */
const SHEET_NAME = '응답';
const TIME_COL = '제출시각';
const ID_COL = '응답ID';

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse(e.postData.contents || '{}');

    // 원장 페이지의 삭제 요청
    if (body.action === 'delete') {
      const adminKey = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
      if (!adminKey || body.key !== adminKey) return json_({ ok: false, error: 'unauthorized' });
      const sh0 = getSheet_();
      const values = sh0.getDataRange().getValues();
      const col = values[0].indexOf(ID_COL);
      for (let i = values.length - 1; i >= 1; i--) {
        if (col >= 0 && String(values[i][col]) === String(body.id)) { sh0.deleteRow(i + 1); return json_({ ok: true }); }
      }
      return json_({ ok: false, error: '해당 응답을 찾지 못했습니다.' });
    }
    const answers = body.answers || {};
    const order = Array.isArray(body.order) ? body.order : Object.keys(answers);
    const sh = getSheet_();

    // 헤더 관리: 새 문항이 생기면 오른쪽에 열을 추가한다.
    let headers = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].filter(String) : [];
    if (!headers.length) headers = [TIME_COL, ID_COL];
    order.concat(Object.keys(answers)).forEach(function (k) {
      if (headers.indexOf(k) === -1) headers.push(k);
    });
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);

    const row = headers.map(function (h) {
      if (h === TIME_COL) return new Date();
      if (h === ID_COL) return Utilities.getUuid().slice(0, 8);
      const v = answers[h];
      return v == null ? '' : String(v).slice(0, 2000);
    });
    sh.appendRow(row);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'list') {
    const adminKey = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
    if (!adminKey || p.key !== adminKey) return json_({ ok: false, error: 'unauthorized' });
    const sh = getSheet_();
    const values = sh.getDataRange().getValues();
    if (values.length < 2) return json_({ ok: true, rows: [] });
    const headers = values[0];
    const rows = values.slice(1).map(function (r) {
      const o = {};
      headers.forEach(function (h, i) {
        o[h] = r[i] instanceof Date ? r[i].toISOString() : r[i];
      });
      return o;
    });
    return json_({ ok: true, rows: rows });
  }
  return json_({ ok: true, message: 'survey api alive' });
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

