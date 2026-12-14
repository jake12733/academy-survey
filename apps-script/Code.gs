/**
 * 사회서비스 모니터링 조사 - 구글 시트 저장소 (Google Apps Script)
 *
 * - 학부모가 제출한 응답은 "응답" 탭에 한 줄씩 영구 저장됩니다. 원장이 삭제를 누르기 전에는 절대 지워지지 않습니다.
 * - 삭제를 누르면 "삭제됨" 탭으로 옮겨집니다 (실수로 지워도 그 탭에서 되살릴 수 있음).
 * - 같은 응답이 두 번 들어오지 않도록 응답ID 로 중복을 막습니다 (재전송해도 한 번만 저장).
 *
 * 배포: 웹 앱 / 실행 사용자 "나" / 액세스 "모든 사용자" -> URL 을 survey-config.js 의 apiUrl 에 넣습니다.
 *  - POST {answers, order, rid, time} : 응답 저장
 *  - POST {action:'delete', id}       : 응답 1건 삭제 ("삭제됨" 탭으로 이동)
 *  - GET  ?action=list                : 응답 목록
 */
const SHEET_NAME = '응답';
const TRASH_NAME = '삭제됨';
const TIME_COL = '제출시각';
const ID_COL = '응답ID';

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.action === 'delete') return json_(deleteRow_(body.id));

    const answers = body.answers || {};
    const order = Array.isArray(body.order) ? body.order : Object.keys(answers);
    const rid = String(body.rid || Utilities.getUuid().slice(0, 8)).slice(0, 40);
    const sh = getSheet_(SHEET_NAME);

    let headers = sh.getLastColumn() ? sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].filter(String) : [];
    if (!headers.length) headers = [TIME_COL, ID_COL];

    // 이미 저장된 응답이면 다시 저장하지 않음 (재전송 중복 방지)
    const idCol = headers.indexOf(ID_COL);
    if (idCol >= 0 && sh.getLastRow() > 1) {
      const ids = sh.getRange(2, idCol + 1, sh.getLastRow() - 1, 1).getValues();
      for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === rid) return json_({ ok: true, id: rid, duplicate: true });
    }

    order.concat(Object.keys(answers)).forEach(function (k) {
      if (headers.indexOf(k) === -1) headers.push(k);
    });
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);

    let when = body.time ? new Date(body.time) : new Date();
    if (isNaN(when.getTime())) when = new Date();
    const row = headers.map(function (h) {
      if (h === TIME_COL) return when;
      if (h === ID_COL) return "'" + rid;
      const v = answers[h];
      // 앞에 ' 를 붙이면 시트가 날짜/숫자/수식으로 바꾸지 않고 입력 그대로 둡니다 (' 는 화면에 안 보임).
      return v == null || v === '' ? '' : "'" + String(v).slice(0, 2000);
    });
    const r = sh.getLastRow() + 1;
    sh.getRange(r, headers.indexOf(TIME_COL) + 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    sh.getRange(r, 1, 1, headers.length).setValues([row]);
    SpreadsheetApp.flush();
    return json_({ ok: true, id: rid });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action !== 'list') return json_({ ok: true, message: '설문 저장소가 동작 중입니다.' });
  return json_({ ok: true, rows: readRows_(getSheet_(SHEET_NAME)) });
}

function readRows_(sh) {
  const values = sh.getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).filter(function (r) { return r.join('') !== ''; }).map(function (r) {
    const o = {};
    headers.forEach(function (h, i) {
      if (!h) return;
      o[h] = r[i] && typeof r[i].getTime === 'function' ? new Date(r[i].getTime()).toISOString() : String(r[i]);
    });
    return o;
  });
}

/** 삭제: 지우지 않고 "삭제됨" 탭으로 옮김 */
function deleteRow_(id) {
  const sh = getSheet_(SHEET_NAME);
  const values = sh.getDataRange().getValues();
  const headers = values[0];
  const col = headers.indexOf(ID_COL);
  for (let i = values.length - 1; i >= 1; i--) {
    if (col >= 0 && String(values[i][col]) === String(id)) {
      const tr = getSheet_(TRASH_NAME);
      const th = ['삭제시각'].concat(headers);
      if (!tr.getLastRow()) tr.getRange(1, 1, 1, th.length).setValues([th]).setFontWeight('bold');
      const copy = [new Date()].concat(values[i].map(function (v) { return v && typeof v.getTime === 'function' ? v : (v === '' ? '' : "'" + String(v)); }));
      tr.getRange(tr.getLastRow() + 1, 1, 1, copy.length).setValues([copy]);
      sh.deleteRow(i + 1);
      SpreadsheetApp.flush();
      return { ok: true };
    }
  }
  return { ok: false, error: '해당 응답을 찾지 못했습니다.' };
}

function getSheet_(name) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** 처음 한 번 편집기에서 실행해 권한을 승인하는 용도 */
function setup() {
  getSheet_(SHEET_NAME);
}

