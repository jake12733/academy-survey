/**
 * 사회서비스 모니터링 조사 - 구글 시트 저장소 (Google Apps Script)
 *
 * 학부모가 제출한 응답은 이 스크립트가 붙어 있는 구글 시트의 "응답" 탭에 한 줄씩 영구 저장됩니다.
 * 응답 목록 페이지(admin.html)는 로그인/비밀번호 없이 어느 컴퓨터에서 열어도 같은 목록을 보여 줍니다.
 *
 * 배포: 웹 앱 / 실행 사용자 "나" / 액세스 "모든 사용자" -> 나온 URL 을 survey-config.js 의 apiUrl 에 넣습니다.
 *  - POST {answers, order}        : 응답 저장
 *  - POST {action:'delete', id}   : 응답 1건 삭제
 *  - GET  ?action=list            : 응답 목록
 */
const SHEET_NAME = '응답';
const TIME_COL = '제출시각';
const ID_COL = '응답ID';

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (body.action === 'delete') return json_(deleteRow_(body.id));

    const answers = body.answers || {};
    const order = Array.isArray(body.order) ? body.order : Object.keys(answers);
    const sh = getSheet_();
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
      // 앞에 ' 를 붙이면 시트가 날짜/숫자/수식으로 바꾸지 않고 입력 그대로 둡니다 (' 는 화면에 안 보임).
      return v == null || v === '' ? '' : "'" + String(v).slice(0, 2000);
    });
    // 입력한 그대로 저장 (날짜/전화번호 자동 변환 방지). 제출시각만 날짜로 둡니다.
    const range = sh.getRange(sh.getLastRow() + 1, 1, 1, headers.length);
    sh.getRange(range.getRow(), headers.indexOf(TIME_COL) + 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    range.setValues([row]);
    clearListCache_();
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  const action = e && e.parameter && e.parameter.action;
  if (action !== 'list') return json_({ ok: true, message: '설문 저장소가 동작 중입니다.' });
  const cached = readListCache_();
  if (cached) return ContentService.createTextOutput(cached).setMimeType(ContentService.MimeType.JSON);
  const text = JSON.stringify({ ok: true, rows: readRows_() });
  writeListCache_(text);
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}

function readRows_() {
  const values = getSheet_().getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  const rows = values.slice(1).filter(function (r) { return r.join('') !== ''; }).map(function (r) {
    const o = {};
    headers.forEach(function (h, i) {
      if (!h) return;
      o[h] = r[i] && typeof r[i].getTime === 'function' ? new Date(r[i].getTime()).toISOString() : String(r[i]);
    });
    return o;
  });
  return rows;
}

/* 목록 캐시: 시트를 매번 열지 않아 빠름. 제출/삭제 시 즉시 비움, 시트를 직접 고친 경우도 2분 안에 반영. */
const CACHE_SEC = 120;
const CHUNK = 30000; // 캐시 1칸 한도(100KB) 안에 들어가도록 나눠 저장
function readListCache_() {
  try {
    const c = CacheService.getScriptCache();
    const n = Number(c.get('list_n') || 0);
    if (!n) return null;
    const keys = [];
    for (let i = 0; i < n; i++) keys.push('list_' + i);
    const got = c.getAll(keys);
    let s = '';
    for (let i = 0; i < n; i++) { if (got['list_' + i] == null) return null; s += got['list_' + i]; }
    return s;
  } catch (err) { return null; }
}
function writeListCache_(text) {
  try {
    const parts = {};
    let n = 0;
    for (let i = 0; i < text.length; i += CHUNK) parts['list_' + n++] = text.slice(i, i + CHUNK);
    if (n > 30) return;
    const c = CacheService.getScriptCache();
    c.putAll(parts, CACHE_SEC);
    c.put('list_n', String(n), CACHE_SEC);
  } catch (err) {}
}
function clearListCache_() {
  try { CacheService.getScriptCache().remove('list_n'); } catch (err) {}
}

function deleteRow_(id) {
  const sh = getSheet_();
  const values = sh.getDataRange().getValues();
  const col = values[0].indexOf(ID_COL);
  for (let i = values.length - 1; i >= 1; i--) {
    if (col >= 0 && String(values[i][col]) === String(id)) { sh.deleteRow(i + 1); clearListCache_(); return { ok: true }; }
  }
  return { ok: false, error: '해당 응답을 찾지 못했습니다.' };
}

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** 처음 한 번 편집기에서 실행해 권한을 승인하는 용도 */
function setup() {
  getSheet_();
}



