// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.

// ---- 13단계: 로그인 사용자·기기·세션 표시 ----
const MODE_TEXT = Object.freeze({
  connected: '연결됨',
  demo: '예제 자료',
  disconnected: '연결 없음',
  unknown: '확인 불가',
});
const DEVICE_TEXT = Object.freeze({
  compliant: '보안 기준 충족',
  noncompliant: '보안 기준 미충족',
  unknown: '확인 불가',
});
const SESSION_TEXT = Object.freeze({
  active: '활성',
  expired: '만료',
  revoked: '철회됨',
  unknown: '확인 불가',
});

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined && text !== null) element.textContent = String(text);
  if (className) element.className = className;
  return element;
}

function modeText(mode) {
  return Object.prototype.hasOwnProperty.call(MODE_TEXT, mode) ? MODE_TEXT[mode] : MODE_TEXT.unknown;
}

function deviceText(status) {
  return Object.prototype.hasOwnProperty.call(DEVICE_TEXT, status) ? DEVICE_TEXT[status] : DEVICE_TEXT.unknown;
}

function sessionText(status) {
  return Object.prototype.hasOwnProperty.call(SESSION_TEXT, status) ? SESSION_TEXT[status] : SESSION_TEXT.unknown;
}

function errorMessage(resource) {
  const message = resource && resource.error && typeof resource.error.message === 'string' ? resource.error.message : '';
  return message || '원인을 확인할 수 없습니다';
}

// 색에만 기대지 않도록 상태를 글자로 쓰고, 주의가 필요한 값에는 "주의" 표시를 붙입니다.
function stateLine(label, value, warn) {
  const line = node('p', '', warn ? 'identity-line identity-warn' : 'identity-line');
  line.appendChild(node('span', label + ': ', 'identity-label'));
  line.appendChild(node('strong', (warn ? '주의 · ' : '') + value, 'identity-value'));
  if (warn) line.dataset.attention = 'true';
  return line;
}

function resourceSection(title, resource, renderOk) {
  const section = node('section', '', 'identity-section');
  section.appendChild(node('h4', title));
  const status = resource && typeof resource === 'object' ? resource.status : undefined;
  const mode = resource && typeof resource === 'object' ? resource.mode : undefined;
  // 상태가 무엇이든 전달받은 모드 안내를 함께 표시합니다.
  section.appendChild(node('p', '연결 상태: ' + modeText(mode), 'identity-mode'));
  section.dataset.status = String(status);
  if (status === 'loading') {
    section.appendChild(node('p', '불러오는 중', 'identity-loading'));
  } else if (status === 'error') {
    // 오류일 때는 이전 값을 그리지 않고 실패 사유만 보여 줍니다.
    section.appendChild(node('p', '연결 실패: ' + errorMessage(resource), 'identity-error'));
    section.appendChild(node('p', '현재 값을 확인할 수 없습니다', 'identity-unverified'));
  } else if (status === 'ok' && resource.data !== undefined && resource.data !== null) {
    renderOk(section, resource.data);
  } else {
    section.appendChild(node('p', '확인 불가: 불러온 값이 없습니다', 'identity-unverified'));
  }
  return section;
}

function renderMe(section, data) {
  const user = data && data.user ? data.user : {};
  const device = data && data.device ? data.device : {};
  const session = data && data.session ? data.session : {};
  section.appendChild(stateLine('사용자', (user.label || '확인 불가') + (user.id ? ' (' + user.id + ')' : '')));
  section.appendChild(stateLine('현재 기기', (device.label || '확인 불가') + (device.id ? ' (' + device.id + ')' : '')));
  section.appendChild(stateLine('기기 상태', deviceText(device.status), device.status !== 'compliant'));
  section.appendChild(stateLine('로그인 세션', (session.id ? session.id + ' · ' : '') + sessionText(session.status), session.status !== 'active'));
}

function renderDeviceList(section, data) {
  if (!Array.isArray(data) || data.length === 0) {
    section.appendChild(node('p', '표시할 기기가 없습니다', 'identity-empty'));
    return;
  }
  const list = node('ul', '', 'identity-list');
  for (const item of data) {
    const li = node('li', '', 'identity-item');
    li.appendChild(node('span', (item.label || item.id || '이름 없는 기기') + ' · ', 'identity-name'));
    li.appendChild(node('strong', deviceText(item.status), item.status === 'compliant' ? 'identity-ok' : 'identity-warn'));
    if (item.status !== 'compliant') li.dataset.attention = 'true';
    list.appendChild(li);
  }
  section.appendChild(list);
}

function renderSessionList(section, data) {
  if (!Array.isArray(data) || data.length === 0) {
    section.appendChild(node('p', '표시할 세션이 없습니다', 'identity-empty'));
    return;
  }
  const list = node('ul', '', 'identity-list');
  for (const item of data) {
    const li = node('li', '', 'identity-item');
    li.appendChild(node('span', (item.id || '이름 없는 세션') + ' · ', 'identity-name'));
    li.appendChild(node('strong', sessionText(item.status), item.status === 'active' ? 'identity-ok' : 'identity-warn'));
    if (item.status !== 'active') li.dataset.attention = 'true';
    list.appendChild(li);
  }
  section.appendChild(list);
}

function identityView({ me, devices, sessions } = {}) {
  // 호출할 때마다 새 DOM을 만들어 이전 사용자·기기·세션이 남지 않게 합니다.
  const root = node('div', '', 'student-identity-view');
  root.appendChild(node('h3', '로그인 사용자·기기·세션'));
  root.appendChild(resourceSection('로그인 사용자', me, renderMe));
  root.appendChild(resourceSection('내 기기 목록', devices, renderDeviceList));
  root.appendChild(resourceSection('내 세션 목록', sessions, renderSessionList));
  return root;
}

// ---- 14단계: 업무 앱 접속 판정 표시 ----
const DECISION_TEXT = Object.freeze({
  allow: '허용',
  deny: '거부',
  challenge: '추가 확인 필요',
  unknown: '확인 불가',
});

function decisionView(input) {
  const view = input && typeof input === 'object' ? input : {};
  const root = node('div', '', 'student-decision-view');
  root.appendChild(node('h3', '업무 앱 접속 판정'));
  root.appendChild(node('p', '연결 상태: ' + modeText(view.mode), 'decision-mode'));
  root.dataset.status = String(view.status);
  const appId = (view.data && view.data.appId) || view.appId;
  if (appId) root.appendChild(node('p', '대상 앱: ' + appId, 'decision-app'));

  if (view.status === 'idle') {
    root.appendChild(node('p', '앱을 골라 접속을 요청하세요', 'decision-idle'));
    return root;
  }
  if (view.status === 'loading') {
    root.appendChild(node('p', '판정 확인 중', 'decision-loading'));
    return root;
  }
  if (view.status === 'error') {
    // 요청 실패는 거부 판정이 아닙니다. 이전 판정 값은 그리지 않습니다.
    const message = view.error && typeof view.error.message === 'string' && view.error.message ? view.error.message : '원인을 확인할 수 없습니다';
    root.appendChild(node('p', '요청 실패: ' + message, 'decision-error'));
    root.appendChild(node('p', '이것은 거부 판정이 아닙니다. 접속 여부를 확인하지 못했으므로 허용되지 않은 것으로 다루고 다시 요청하세요.', 'decision-error-note'));
    return root;
  }
  if (view.status === 'ok' && view.data && typeof view.data === 'object') {
    const raw = view.data.decision;
    const known = typeof raw === 'string' && Object.prototype.hasOwnProperty.call(DECISION_TEXT, raw) && raw !== 'unknown';
    const result = node('p', '', 'decision-result');
    result.dataset.decision = known ? raw : 'unknown';
    if (known) {
      result.appendChild(node('strong', '판정: ' + DECISION_TEXT[raw] + '(' + raw + ')'));
    } else {
      // unknown 이거나 목록에 없는 값은 허용으로 읽히지 않게 확인 불가로만 표시합니다.
      result.appendChild(node('strong', '판정: 확인 불가(unknown)'));
      if (raw !== 'unknown') result.appendChild(node('span', ' · 받은 값: ' + String(raw)));
      root.appendChild(result);
      root.appendChild(node('p', '판정을 확인할 수 없어 허용되지 않은 것으로 다룹니다.', 'decision-unverified'));
    }
    if (known) {
      root.appendChild(result);
      if (raw === 'challenge') root.appendChild(node('p', '추가 확인이 필요합니다. 이 앱은 확인 절차를 대신 수행하지 않습니다.', 'decision-challenge'));
    }
    root.appendChild(node('p', '이유: ' + (typeof view.data.reason === 'string' && view.data.reason ? view.data.reason : '이유가 전달되지 않았습니다'), 'decision-reason'));
    root.appendChild(node('p', '확인 시각: ' + (view.data.checkedAt ? view.data.checkedAt : '확인 불가'), 'decision-checked-at'));
    return root;
  }
  root.appendChild(node('p', '판정: 확인 불가(unknown)', 'decision-result'));
  root.appendChild(node('p', '판정 결과를 받지 못했습니다. 허용되지 않은 것으로 다룹니다.', 'decision-unverified'));
  return root;
}

// ---- 15단계: 내 접속 기록과 XDR 경보 ----
const KIND_TEXT = Object.freeze({ access: '접속', xdr: 'XDR 경보' });
const ACCESS_TEXT = Object.freeze({ allowed: '허용됨', denied: '거부됨', unknown: '확인 불가' });

function kindText(kind) {
  return Object.prototype.hasOwnProperty.call(KIND_TEXT, kind) ? KIND_TEXT[kind] : '확인 불가';
}

function accessText(value) {
  return Object.prototype.hasOwnProperty.call(ACCESS_TEXT, value) ? ACCESS_TEXT[value] : '확인 불가';
}

function withRaw(text, raw) {
  return text + '(' + (raw === undefined || raw === null || raw === '' ? 'unknown' : String(raw)) + ')';
}

function timeValue(event) {
  const t = Date.parse(event && event.at);
  return Number.isNaN(t) ? 0 : t;
}

function koreanTime(at) {
  const t = Date.parse(at);
  if (Number.isNaN(t)) return String(at === undefined || at === null || at === '' ? '시각 확인 불가' : at);
  return String(at) + ' (한국 시각 ' + new Date(t).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' }) + ')';
}

function labelledSelect(labelText, options) {
  const wrap = node('label', '', 'events-filter');
  wrap.appendChild(node('span', labelText + ' '));
  const select = document.createElement('select');
  select.setAttribute('aria-label', labelText);
  for (const [value, text] of options) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = text;
    select.appendChild(option);
  }
  wrap.appendChild(select);
  return { wrap, select };
}

function eventDetail(event) {
  const detail = node('section', '', 'events-detail');
  detail.setAttribute('data-student-event-detail', String(event.id));
  detail.appendChild(node('h4', '기록 상세'));
  detail.appendChild(node('p', '사건 ID: ' + event.id));
  detail.appendChild(node('p', '앱: ' + (event.appId ? event.appId : '앱을 확인할 수 없음 (appId 없음)')));
  detail.appendChild(node('h5', '근거'));
  const evidence = Array.isArray(event.evidence) ? event.evidence : [];
  if (evidence.length === 0) detail.appendChild(node('p', '전달된 근거가 없습니다'));
  else {
    const ul = node('ul');
    for (const item of evidence) ul.appendChild(node('li', (item && item.id) + ': ' + (item && item.text)));
    detail.appendChild(ul);
  }
  detail.appendChild(node('h5', '적용된 규칙'));
  const rules = Array.isArray(event.rules) ? event.rules : [];
  if (rules.length === 0) detail.appendChild(node('p', '전달된 규칙이 없습니다'));
  else {
    const ul = node('ul');
    for (const item of rules) ul.appendChild(node('li', (item && item.id) + ': ' + (item && item.text)));
    detail.appendChild(ul);
  }
  detail.appendChild(node('h5', '상태'));
  const state = event.state && typeof event.state === 'object' ? event.state : {};
  detail.appendChild(node('p', '접속 상태: ' + withRaw(accessText(state.access), state.access)));
  detail.appendChild(node('p', '세션 상태: ' + withRaw(sessionText(state.session), state.session)));
  detail.appendChild(node('p', '기기 상태: ' + withRaw(deviceText(state.device), state.device)));
  // 16단계: 연결되지 않은 조치는 요청을 보내지 않는 비활성 안내 버튼으로만 보여 줍니다.
  const actions = Array.isArray(event.supportedActions) ? event.supportedActions : [];
  if (actions.length > 0) {
    detail.appendChild(node('h5', '조치'));
    for (const item of actions) {
      const name = typeof item === 'string' ? item : (item && (item.id || item.action || item.name)) || '조치';
      const button = node('button', String(name) + ' 미지원');
      button.type = 'button';
      button.disabled = true;
      button.setAttribute('aria-label', String(name) + ' 미지원');
      detail.appendChild(button);
      detail.appendChild(node('p', '아직 지원하지 않는 조치입니다. 조치 실행 연결은 준비 중이며 이 화면은 어떤 요청도 보내지 않습니다.', 'events-action-unsupported'));
    }
  }
  return detail;
}

function eventsView(input) {
  const view = input && typeof input === 'object' ? input : {};
  const root = node('div', '', 'student-events-view');
  root.appendChild(node('h3', '내 접속 기록과 XDR 경보'));
  root.appendChild(node('p', '연결 상태: ' + modeText(view.mode), 'events-mode'));
  root.appendChild(node('p', '이 목록은 앱 서버가 내 SDP 감사 기록과 현재 등록 정보를 맞춰 본 내 기록입니다. 전체 로그나 다른 학생의 기록이 아니며 최근 40건까지만 옵니다. XDR 경보는 서버가 이미 저장한 것만 표시하고 새로 탐지하지 않습니다.', 'events-scope'));
  root.dataset.status = String(view.status);

  if (view.status === 'loading') {
    root.appendChild(node('p', '기록을 불러오는 중', 'events-loading'));
    return root;
  }
  if (view.status === 'error') {
    const message = view.error && typeof view.error.message === 'string' && view.error.message ? view.error.message : '원인을 확인할 수 없습니다';
    if (view.error && view.error.code === 'CONTRACT_MISMATCH') {
      root.appendChild(node('p', '확인 불가: 서버 응답이 약속한 형식과 달라 기록을 표시하지 않습니다. ' + message, 'events-unverified'));
    } else {
      root.appendChild(node('p', '기록을 불러오지 못했습니다: ' + message, 'events-error'));
    }
    root.appendChild(node('p', '이 화면은 기록이 없다는 뜻이 아닙니다.', 'events-error-note'));
    return root;
  }
  if (view.status !== 'ok' || !Array.isArray(view.data)) {
    root.appendChild(node('p', '확인 불가: 기록 목록을 받지 못했습니다', 'events-unverified'));
    return root;
  }
  if (view.data.length === 0) {
    root.appendChild(node('p', '표시할 기록이 없습니다', 'events-empty'));
    root.appendChild(node('p', '이것은 실패가 아니라 서버가 전달한 기록이 0건이라는 뜻입니다.', 'events-empty-note'));
    return root;
  }

  const events = view.data.filter((e) => e && typeof e === 'object').slice().sort((a, b) => timeValue(b) - timeValue(a));
  const kinds = [...new Set(events.map((e) => e.kind).filter(Boolean))];
  const apps = [...new Set(events.map((e) => e.appId).filter(Boolean))];
  const accesses = [...new Set(events.map((e) => e.state && e.state.access).filter(Boolean))];
  const kindFilter = labelledSelect('기록 종류', [['all', '전체'], ...kinds.map((k) => [k, withRaw(kindText(k), k)])]);
  const appFilter = labelledSelect('업무 앱', [['all', '전체'], ...apps.map((a) => [a, a])]);
  const accessFilter = labelledSelect('접속 상태', [['all', '전체'], ...accesses.map((s) => [s, withRaw(accessText(s), s)])]);
  const bar = node('div', '', 'events-filters');
  bar.appendChild(kindFilter.wrap);
  bar.appendChild(appFilter.wrap);
  bar.appendChild(accessFilter.wrap);
  root.appendChild(bar);
  const count = node('p', '', 'events-count');
  root.appendChild(count);
  const list = node('ul', '', 'events-list');
  root.appendChild(list);
  const detailBox = node('div', '', 'events-detail-box');
  root.appendChild(detailBox);

  let openId = null;
  function draw() {
    list.textContent = '';
    const shown = events.filter((e) => (kindFilter.select.value === 'all' || e.kind === kindFilter.select.value)
      && (appFilter.select.value === 'all' || e.appId === appFilter.select.value)
      && (accessFilter.select.value === 'all' || (e.state && e.state.access) === accessFilter.select.value));
    count.textContent = '표시 ' + shown.length + '건 / 받은 기록 ' + events.length + '건';
    if (!shown.some((e) => e.id === openId)) { openId = null; detailBox.textContent = ''; }
    if (shown.length === 0) {
      const li = node('li', '선택한 조건에 맞는 기록이 없습니다', 'events-filter-empty');
      list.appendChild(li);
      return;
    }
    for (const event of shown) {
      const li = node('li', '', 'events-row');
      li.setAttribute('data-student-event-id', String(event.id));
      li.appendChild(node('span', '사건 ID ' + event.id + ' · ', 'events-id'));
      li.appendChild(node('span', '시각 ' + koreanTime(event.at) + ' · ', 'events-at'));
      li.appendChild(node('span', '종류 ' + withRaw(kindText(event.kind), event.kind) + ' · ', 'events-kind'));
      li.appendChild(node('span', '앱 ' + (event.appId ? event.appId : '앱을 확인할 수 없음') + ' · ', 'events-app'));
      li.appendChild(node('span', String(event.summary === undefined || event.summary === null ? '' : event.summary), 'events-summary'));
      const button = node('button', '상세 보기');
      button.type = 'button';
      button.setAttribute('aria-label', event.id + ' 상세');
      button.addEventListener('click', () => {
        openId = event.id;
        detailBox.textContent = '';
        detailBox.appendChild(eventDetail(event));
      });
      li.appendChild(button);
      list.appendChild(li);
    }
  }
  for (const f of [kindFilter, appFilter, accessFilter]) f.select.addEventListener('change', draw);
  draw();
  return root;
}

// ---- 16단계: 알림·기기·세션·진단·도움정보 ----
const RETRY_NOTE = '다시 시도는 위쪽 다시 불러오기 버튼을 직접 누르세요. 이 화면은 자동으로 다시 요청하지 않습니다.';

function isTimeout(resource) {
  const e = resource && resource.error ? resource.error : {};
  return /timeout|timed.?out|ETIMEDOUT/i.test(String(e.code || '')) || /시간\s*초과|timeout|timed out/i.test(String(e.message || ''));
}

function statusSection(title, resource, emptyText, renderItems) {
  const section = node('section', '', 'status-section');
  section.appendChild(node('h4', title));
  const status = resource && typeof resource === 'object' ? resource.status : undefined;
  section.appendChild(node('p', '연결 상태: ' + modeText(resource && resource.mode), 'status-mode'));
  section.dataset.status = String(status);
  if (status === 'loading') {
    section.appendChild(node('p', title + ' 불러오는 중', 'status-loading'));
  } else if (status === 'error') {
    const message = resource.error && typeof resource.error.message === 'string' && resource.error.message ? resource.error.message : '원인을 확인할 수 없습니다';
    section.appendChild(node('p', (isTimeout(resource) ? '시간 초과: ' : '') + title + '을(를) 불러오지 못했습니다: ' + message, 'status-error'));
    section.appendChild(node('p', RETRY_NOTE, 'status-retry'));
  } else if (status === 'ok' && Array.isArray(resource.data)) {
    if (resource.data.length === 0) section.appendChild(node('p', emptyText, 'status-empty'));
    else renderItems(section, resource.data);
  } else {
    section.appendChild(node('p', '확인 불가: ' + title + ' 자료를 받지 못했습니다', 'status-unverified'));
  }
  return section;
}

function diagnosticsSection(resource) {
  const section = node('section', '', 'status-section');
  section.appendChild(node('h4', '연결 점검'));
  section.appendChild(node('p', '연결 상태: ' + modeText(resource && resource.mode), 'status-mode'));
  const status = resource && typeof resource === 'object' ? resource.status : undefined;
  let safe = null;
  if (status === 'loading') {
    section.appendChild(node('p', '연결 점검 불러오는 중', 'status-loading'));
  } else if (status === 'error') {
    const message = resource.error && typeof resource.error.message === 'string' && resource.error.message ? resource.error.message : '원인을 확인할 수 없습니다';
    section.appendChild(node('p', (isTimeout(resource) ? '시간 초과: ' : '') + '연결 점검을 불러오지 못했습니다: ' + message, 'status-error'));
    section.appendChild(node('p', RETRY_NOTE, 'status-retry'));
  } else if (status === 'ok' && resource.data && typeof resource.data === 'object') {
    const d = resource.data;
    const engine = d.engine && typeof d.engine === 'object' ? d.engine : {};
    // 화면과 복사에는 이 여섯 이상의 값만 씁니다. API 키·토큰 같은 다른 필드는 읽지 않습니다.
    safe = [
      ['requestId', d.requestId],
      ['component', d.component],
      ['version', d.version],
      ['checkedAt', d.checkedAt],
      ['engine.mode', engine.mode],
      ['engine.code', engine.code],
    ].map(([k, v]) => [k, v === undefined || v === null || v === '' ? '확인 불가' : String(v)]);
    for (const [k, v] of safe) section.appendChild(node('p', k + ': ' + v, 'status-diagnostic'));
  } else {
    section.appendChild(node('p', '확인 불가: 연결 점검 자료를 받지 못했습니다', 'status-unverified'));
  }
  const copy = node('button', '도움정보 복사');
  copy.type = 'button';
  copy.setAttribute('aria-label', '도움정보 복사');
  const note = node('p', '도움 요청에 쓸 수 있도록 위의 안전한 점검 값만 복사합니다. 버튼을 눌러야만 복사하며 API 키·토큰·비밀번호는 포함하지 않습니다.', 'status-copy-note');
  const result = node('p', '', 'status-copy-result');
  copy.addEventListener('click', () => {
    const text = safe ? safe.map(([k, v]) => k + ': ' + v).join('\n') : '점검 값을 확인할 수 없어 복사할 값이 없습니다';
    try {
      Promise.resolve(navigator.clipboard.writeText(text))
        .then(() => { result.textContent = '도움정보를 복사했습니다'; })
        .catch(() => { result.textContent = '복사하지 못했습니다. 화면의 점검 값을 직접 선택해 복사하세요'; });
    } catch {
      result.textContent = '복사하지 못했습니다. 화면의 점검 값을 직접 선택해 복사하세요';
    }
  });
  section.appendChild(copy);
  section.appendChild(note);
  section.appendChild(result);
  return section;
}

function statusView(input) {
  const v = input && typeof input === 'object' ? input : {};
  const root = node('div', '', 'student-status-view');
  root.appendChild(node('h3', '알림·기기·세션·연결 점검'));
  root.appendChild(node('p', '연결 상태: ' + modeText(v.mode), 'status-mode'));

  const notices = node('section', '', 'status-section');
  notices.appendChild(node('h4', '알림'));
  const list = Array.isArray(v.notifications) ? v.notifications : [];
  if (list.length === 0) notices.appendChild(node('p', '주의할 알림이 없습니다', 'status-no-notices'));
  else {
    const ul = node('ul', '', 'status-notices');
    for (const n of list) {
      const li = node('li', '', 'status-notice');
      li.appendChild(node('span', '자료 ' + (n && n.resource ? n.resource : '확인 불가') + ' · 코드 ' + (n && n.code ? n.code : '확인 불가') + ' · '));
      li.appendChild(node('span', String(n && n.message !== undefined ? n.message : '메시지 없음')));
      ul.appendChild(li);
    }
    notices.appendChild(ul);
  }
  root.appendChild(notices);

  root.appendChild(statusSection('등록 기기', v.devices, '등록된 기기가 없습니다', (section, data) => {
    section.appendChild(node('p', '내 이름으로 등록되고 회수되지 않은 기기 100개까지이며, 지금 쓰는 기기가 맨 앞에 옵니다.', 'status-scope'));
    const ul = node('ul', '', 'status-list');
    for (const d of data) ul.appendChild(node('li', (d && (d.label || d.id) ? (d.label || d.id) : '이름 없는 기기') + ' · ' + withRaw(deviceText(d && d.status), d && d.status), 'status-item'));
    section.appendChild(ul);
  }));
  root.appendChild(statusSection('현재 세션', v.sessions, '현재 연결 없음', (section, data) => {
    section.appendChild(node('p', '지금 검증된 연결 하나만 옵니다. 지난 세션 목록이 아닙니다.', 'status-scope'));
    const ul = node('ul', '', 'status-list');
    for (const s of data) ul.appendChild(node('li', '세션 ' + (s && s.id ? s.id : '확인 불가') + ' · ' + withRaw(sessionText(s && s.status), s && s.status), 'status-item'));
    section.appendChild(ul);
  }));
  root.appendChild(diagnosticsSection(v.diagnostics));
  return root;
}

// ---- 17단계: 수업용 AI 연결 안내 ----
// 열쇠·토큰처럼 보이는 값은 화면에 쓰지 않습니다.
function safeText(value) {
  const text = value === undefined || value === null ? '' : String(value);
  return text
    .replace(/Bearer\s+\S+/gi, '[가림]')
    .replace(/\b(?:sk|pk|key|tok|ghp|gho|xox[a-z])[-_][A-Za-z0-9_-]{8,}/gi, '[가림]')
    .replace(/[A-Za-z0-9_-]{32,}/g, '[가림]');
}

// error.code 로 원인을 나눕니다. 모르는 코드는 확인 불가로 두고 담당자 확인을 안내합니다.
const AI_ERROR_KINDS = [
  { test: /CANCEL/i, title: '취소됨', guide: 'AI 요청을 취소했습니다. 이전 결과는 현재 결과가 아닙니다. 필요하면 직접 다시 점검하세요.' },
  { test: /PROVISIONING|PENDING|UNVERIFIED|NOT_CONFIGURED|NOT_MOUNTED|CONTEXT/i, title: '권한 준비 중·확인 불가', guide: '학생 계정 연결과 앱 권한이 아직 준비되지 않았거나 확인할 수 없습니다. 내 잘못이 아닙니다. 담당자에게 계정 연결과 앱 권한 확인을 요청하세요.' },
  { test: /AUTH|LOGIN|TOKEN|REJECTED|EXPIRED/i, title: '인증 실패', guide: '계정 연결을 다시 확인하세요. 계속되면 담당자에게 확인을 요청하세요.' },
  { test: /ACCESS_BLOCKED|FORBIDDEN|BLOCKED/i, title: '접근 제한', guide: 'AI 이용이 제한됐습니다. 계정 연결을 다시 확인하고 담당자에게 이용 권한을 확인하세요.' },
  { test: /BUDGET|LIMIT_REACHED|QUOTA|USAGE/i, title: '사용량·이용 한도', guide: '반 사용량 또는 이용 한도에 도달했습니다. 담당자에게 확인하세요.' },
  { test: /SESSION_CLOSED|HOURS|SCHEDULE/i, title: '이용 시간 아님', guide: '지금은 AI 이용 시간이 아닙니다. 이용 시간을 확인하세요.' },
  { test: /RATE_LIMIT|TIMEOUT|TIMED|NETWORK|UNAVAILABLE|BUSY|DEADLINE/i, title: '요청 제한·시간 초과·네트워크', guide: '잠시 뒤 직접 다시 점검하세요. 이 화면은 자동으로 다시 점검하지 않습니다.' },
  { test: /MODEL/i, title: '쓸 수 있는 모델 없음', guide: '담당자에게 모델 허용 설정 확인을 요청하세요.' },
];

function aiErrorKind(code) {
  const c = String(code || '');
  for (const kind of AI_ERROR_KINDS) if (kind.test.test(c)) return kind;
  return { title: '확인 불가', guide: '원인을 확인할 수 없습니다. 담당자에게 확인을 요청하세요.' };
}

function aiConnectionView(input) {
  const v = input && typeof input === 'object' ? input : {};
  // 호출할 때마다 새로 만들어, 이전 점검 결과나 오류 안내가 남지 않게 합니다.
  const root = node('div', '', 'student-ai-connection-view');
  root.appendChild(node('h3', 'AI 연결 점검'));
  root.appendChild(node('p', '연결 상태: ' + modeText(v.mode), 'ai-mode'));
  root.dataset.status = String(v.status);
  if (v.status === 'loading') {
    root.appendChild(node('p', 'AI 연결 점검 중', 'ai-loading'));
    root.appendChild(node('p', '점검 중에 취소하면 늦게 도착한 응답은 현재 결과가 아닙니다.', 'ai-note'));
  } else if (v.status === 'ok' && v.data && typeof v.data === 'object') {
    const d = v.data;
    const verified = d.audienceAuthorization === 'verified';
    const test = d.audienceAuthorization === 'test';
    root.appendChild(node('p', verified ? '앱 권한 확인 후 점검(verified)' : (test ? '시험 연결 점검(test)' : '확인 불가: 점검 종류를 알 수 없습니다(' + safeText(d.audienceAuthorization) + ')'), 'ai-result'));
    root.appendChild(node('p', '사용 가능한 모델 수: ' + (d.modelCount === undefined || d.modelCount === null ? '확인 불가' : String(d.modelCount)), 'ai-model-count'));
    root.appendChild(node('p', '점검 시각: ' + (v.checkedAt ? safeText(v.checkedAt) : '확인 불가'), 'ai-checked-at'));
    root.appendChild(node('p', '연결만 점검했습니다. 사건 설명은 아직 실행하지 않았습니다. 모델 목록 응답은 사건 설명이 된 것이 아닙니다.', 'ai-explanation-not-run'));
    if (test) root.appendChild(node('p', '시험 연결이며 앱 권한 확인을 뜻하지 않습니다.', 'ai-test-note'));
    root.appendChild(node('p', '다시 점검은 직접 「현재 API 연결 점검」 버튼을 눌러 실행하세요. 자동으로 다시 점검하지 않습니다.', 'ai-note'));
  } else if (v.status === 'error') {
    const code = v.error && v.error.code ? String(v.error.code) : '';
    const kind = aiErrorKind(code);
    root.appendChild(node('p', 'AI 연결 점검 실패: ' + kind.title, 'ai-error-title'));
    root.appendChild(node('p', '오류 코드: ' + (code ? safeText(code) : '확인 불가'), 'ai-error-code'));
    root.appendChild(node('p', '오류 메시지: ' + (v.error && v.error.message ? safeText(v.error.message) : '메시지 없음'), 'ai-error-message'));
    root.appendChild(node('p', kind.guide, 'ai-error-guide'));
    root.appendChild(node('p', '이 결과는 연결 점검 실패이며 사건 설명이 실행된 것이 아닙니다. 다시 점검은 직접 버튼을 눌러 실행하세요.', 'ai-note'));
  } else {
    // idle 이거나 알 수 없는 상태: 이전 점검 결과를 지우고 점검 전으로 되돌립니다.
    root.appendChild(node('p', 'AI 연결 점검 전', 'ai-idle'));
    root.appendChild(node('p', '점검은 직접 「AI 연결 시작」과 「현재 API 연결 점검」 버튼을 눌러 실행합니다.', 'ai-note'));
  }
  return root;
}

// ---- 18단계: 근거가 있는 AI 사건 설명 ----
function explanationFailure(root, title, lines) {
  // 실패·근거 불일치·자료 없음 화면에는 성공 표식(data-student-explanation-event)을 붙이지 않습니다.
  root.appendChild(node('p', title, 'explanation-error'));
  for (const line of lines) root.appendChild(node('p', line, 'explanation-note'));
  return root;
}

function referenceList(items) {
  const ul = node('ul', '', 'explanation-list');
  for (const item of items) ul.appendChild(node('li', safeText(item.id) + ' — ' + safeText(item.text), 'explanation-item'));
  return ul;
}

function explanationView(input) {
  const v = input && typeof input === 'object' ? input : {};
  const event = v.event && typeof v.event === 'object' ? v.event : null;
  const explanation = v.explanation && typeof v.explanation === 'object' ? v.explanation : {};
  // 호출할 때마다 새로 만들어, 다른 기록을 고르거나 다시 불러오면 이전 설명이 남지 않게 합니다.
  const root = node('div', '', 'student-explanation-view');
  root.appendChild(node('h3', 'AI 사건 설명'));

  if (!event) {
    root.appendChild(node('p', '보안 기록에서 기록을 먼저 고르세요', 'explanation-idle'));
    return root;
  }
  if (explanation.status === 'loading') {
    root.appendChild(node('p', '설명 요청 중', 'explanation-loading'));
    root.appendChild(node('p', '사건 ID: ' + event.id, 'explanation-event'));
    return root;
  }
  if (explanation.status === 'error') {
    const code = explanation.error && explanation.error.code ? safeText(explanation.error.code) : '확인 불가';
    const message = explanation.error && explanation.error.message ? safeText(explanation.error.message) : '메시지 없음';
    const lines = ['오류 코드: ' + code, '기록은 그대로입니다. 접속 기록과 업무 앱 판정은 계속 사용할 수 있으며 이 실패는 기록 문제가 아닙니다.'];
    if (/EXECUT/i.test(String(explanation.error && explanation.error.code))) lines.push('AI가 이미 실행했다고 답한 설명은 쓸 수 없습니다.');
    return explanationFailure(root, 'AI 설명 실패: ' + message, lines);
  }
  if (explanation.status !== 'ok' || !explanation.data || typeof explanation.data !== 'object') {
    root.appendChild(node('p', '이 기록의 AI 설명을 아직 요청하지 않았습니다', 'explanation-idle'));
    root.appendChild(node('p', '사건 ID: ' + event.id, 'explanation-event'));
    return root;
  }

  const data = explanation.data;
  if (data.executed === true) {
    return explanationFailure(root, 'AI가 이미 실행했다고 답한 설명은 쓸 수 없습니다', ['사건 ID: ' + event.id, '이 앱은 어떤 조치도 실행하지 않으며 기록은 그대로입니다.']);
  }
  if (data.eventId !== undefined && data.eventId !== event.id) {
    return explanationFailure(root, '이 설명은 선택한 기록의 것이 아니어서 쓸 수 없습니다', ['선택한 사건 ID: ' + event.id, '근거가 맞지 않습니다. 내용을 표시하지 않습니다.']);
  }
  const evidence = Array.isArray(event.evidence) ? event.evidence : [];
  const citedIds = Array.isArray(data.evidenceIds) ? data.evidenceIds : null;
  const cited = [];
  let mismatch = citedIds === null;
  if (citedIds) {
    for (const id of citedIds) {
      const found = evidence.find((e) => e && e.id === id);
      if (found) cited.push(found); else mismatch = true;
    }
  }
  if (mismatch) {
    return explanationFailure(root, '근거가 맞지 않아 이 설명을 쓸 수 없습니다', ['사건 ID: ' + event.id, 'AI 설명이 인용한 근거 ID가 이 기록의 근거와 맞지 않습니다. 내용을 지어내지 않고 표시하지 않습니다.']);
  }

  // 성공한 설명에만 표식을 붙입니다.
  root.setAttribute('data-student-explanation-event', String(event.id));
  root.appendChild(node('p', '사건 ID: ' + event.id, 'explanation-event'));
  root.appendChild(node('h4', 'AI 설명(참고용)'));
  root.appendChild(node('p', safeText(data.summary), 'explanation-summary'));
  root.appendChild(node('p', 'AI 설명은 해석입니다. 사실 판단은 아래 근거 글과 연동 시스템이 알려 준 상태로 하세요.', 'explanation-note'));

  root.appendChild(node('h4', '인용한 근거'));
  if (cited.length === 0) root.appendChild(node('p', '인용한 근거가 없습니다', 'explanation-none'));
  else root.appendChild(referenceList(cited));

  root.appendChild(node('h4', '적용된 규칙'));
  const rules = Array.isArray(event.rules) ? event.rules.filter((r) => r && typeof r === 'object') : [];
  if (rules.length === 0) root.appendChild(node('p', '전달된 규칙이 없습니다', 'explanation-none'));
  else root.appendChild(referenceList(rules));

  root.appendChild(node('h4', '확인 불가 상태'));
  const state = event.state && typeof event.state === 'object' ? event.state : {};
  const unknowns = [];
  if (state.access === 'unknown') unknowns.push('접속: 확인 불가(unknown)');
  if (state.session === 'unknown') unknowns.push('세션: 확인 불가(unknown)');
  if (state.device === 'unknown') unknowns.push('기기: 확인 불가(unknown)');
  if (unknowns.length === 0) root.appendChild(node('p', '없음', 'explanation-none'));
  else {
    const ul = node('ul', '', 'explanation-list');
    for (const line of unknowns) ul.appendChild(node('li', line, 'explanation-unknown'));
    root.appendChild(ul);
    root.appendChild(node('p', '확인할 수 없는 상태는 정상이나 안전으로 보지 않습니다.', 'explanation-note'));
  }

  root.appendChild(node('h4', 'AI 제안'));
  const proposals = Array.isArray(data.proposals) ? data.proposals : [];
  const supported = Array.isArray(event.supportedActions) ? event.supportedActions : [];
  if (proposals.length === 0) {
    root.appendChild(node('p', supported.length === 0 ? '연동 시스템이 지원하는 조치가 없어 제안이 없습니다(정상)' : 'AI가 제안한 조치가 없습니다', 'explanation-no-proposal'));
  } else {
    const ul = node('ul', '', 'explanation-list');
    for (const p of proposals) {
      const li = node('li', '', 'explanation-proposal');
      li.appendChild(node('span', '조치: ' + safeText(p && p.action) + ' · 이유: ' + safeText(p && p.reason) + ' · '));
      li.appendChild(node('strong', '사람 확인이 필요하며 실행되지 않았습니다'));
      ul.appendChild(li);
    }
    root.appendChild(ul);
  }
  return root;
}

// ---- 19단계: AI 조치 제안과 서버 처리 결과 ----
// 제안·사람 확인·서버 접수(ACK)·연동 시스템 효과 관측을 서로 다른 문장으로 구분합니다.
// 확인 티켓·확인 번호는 입력에 없으므로 만들거나 저장하지 않고, 실행 버튼도 만들지 않습니다.
const ACTION_STATUS = Object.freeze({
  idle: '아직 미실행(idle)',
  loading: '불러오는 중(loading)',
  executing: '서버에 전달 중(executing)',
  prepared: '준비됨·미실행(prepared)',
  pending: '서버 접수·처리 중(pending)',
  succeeded: '효과 확인(succeeded)',
  denied: '거절(denied)',
  failed: '실패(failed)',
  unknown: '결과 불명(unknown)',
  error: '요청 처리 안 됨(error)',
  expired: '확인 기한 지남(expired)',
});

function actionView(input) {
  const v = input && typeof input === 'object' ? input : {};
  const event = v.event && typeof v.event === 'object' ? v.event : null;
  const target = v.target && typeof v.target === 'object' ? v.target : null;
  const receipt = v.receipt && typeof v.receipt === 'object' ? v.receipt : null;
  const observation = v.observation && typeof v.observation === 'object' ? v.observation : null;
  // 호출할 때마다 새로 그려, 다시 불러오거나 다른 기록을 고른 뒤 이전 조치 표시가 남지 않게 합니다.
  const root = node('div', '', 'student-action-view');
  root.appendChild(node('h3', 'AI 조치 제안과 서버 처리 결과'));
  root.dataset.status = String(v.status);

  let status = Object.prototype.hasOwnProperty.call(ACTION_STATUS, v.status) ? v.status : 'unknown';
  // 효과 관측(effectApplied: true)이 없으면 succeeded 를 성공으로 쓰지 않고 결과 불명으로 다룹니다.
  if (status === 'succeeded' && !(observation && observation.effectApplied === true)) status = 'unknown';
  const label = Object.prototype.hasOwnProperty.call(ACTION_STATUS, v.status) || v.status === undefined ? ACTION_STATUS[status] : ACTION_STATUS.unknown + ' · 받은 값: ' + safeText(v.status);
  root.appendChild(node('p', '상태: ' + label, 'action-status'));

  if (status === 'idle') {
    root.appendChild(node('p', '조치를 준비하거나 실행하지 않았습니다.', 'action-note'));
    root.appendChild(node('p', '지금 기록에는 연동 시스템이 지원하는 조치가 없어 「조치 준비」 버튼이 나오지 않는 것이 정상입니다.', 'action-normal'));
  } else if (status === 'loading') {
    root.appendChild(node('p', '조치 상태를 불러오는 중입니다. 결과가 아직 없습니다.', 'action-note'));
  } else if (status === 'prepared') {
    root.appendChild(node('p', '준비만 됐으며 아직 실행하지 않았습니다. 실제 대상과 조치를 사람이 확인해야 합니다.', 'action-note'));
    root.appendChild(node('p', '확인 기한: ' + (v.confirmationExpiresAt ? safeText(v.confirmationExpiresAt) : '확인 불가'), 'action-expires'));
    root.appendChild(node('p', '실행은 제공 화면의 「대상과 조치를 확인했으며 집행합니다」 버튼으로 합니다. 이 칸에는 실행 버튼이 없습니다.', 'action-guide'));
  } else if (status === 'executing') {
    root.appendChild(node('p', '서버에 요청을 전달하는 중입니다. 결과가 아직 확인되지 않았습니다.', 'action-note'));
  } else if (status === 'pending') {
    root.appendChild(node('p', '서버가 요청을 받아 처리 중입니다. 서버가 받았다는 확인(ACK)은 효과가 확인된 것이 아닙니다. 아직 끝나지 않았고 결과가 확인되지 않았습니다.', 'action-note'));
    root.appendChild(node('p', '결과는 제공 화면의 「연동 시스템 결과만 재조회」 버튼으로 직접 다시 확인하세요.', 'action-guide'));
  } else if (status === 'succeeded') {
    root.appendChild(node('p', '연동 시스템이 효과를 확인했습니다.', 'action-note'));
    root.appendChild(node('p', '관측 시각: ' + (observation.observedAt ? safeText(observation.observedAt) : '확인 불가'), 'action-observed-at'));
    root.appendChild(node('p', 'effectApplied: true', 'action-effect'));
  } else if (status === 'denied') {
    root.appendChild(node('p', '연동 시스템이 요청을 거절했습니다. 효과는 적용되지 않았습니다.', 'action-note'));
  } else if (status === 'failed') {
    root.appendChild(node('p', '연동 시스템에서 처리에 실패했습니다. 효과가 적용됐다고 보지 않습니다.', 'action-note'));
  } else if (status === 'unknown') {
    root.appendChild(node('p', '결과를 알 수 없습니다. 효과가 없었다고도, 성공했다고도 판단하지 마세요. 제공 화면의 「연동 시스템 결과만 재조회」로 결과만 다시 확인하세요.', 'action-note'));
  } else if (status === 'expired') {
    root.appendChild(node('p', '확인 기한이 지났습니다. 실행되지 않았으며 조치를 다시 준비해야 합니다.', 'action-note'));
  } else if (status === 'error') {
    const code = v.error && v.error.code ? safeText(v.error.code) : '확인 불가';
    const message = v.error && v.error.message ? safeText(v.error.message) : '메시지 없음';
    root.appendChild(node('p', '요청이 처리되지 않았습니다. 오류 코드: ' + code, 'action-error-code'));
    root.appendChild(node('p', '오류 메시지: ' + message, 'action-error-message'));
    root.appendChild(node('p', '효과가 적용됐다고 보지 않습니다.', 'action-note'));
  }

  if (v.message && status !== 'error') root.appendChild(node('p', '서버 메시지: ' + safeText(v.message), 'action-message'));

  // 입력에 있는 값만 글자로 보여 줍니다. 없는 값은 만들지 않습니다.
  const rows = [];
  if (event && event.id !== undefined) rows.push('사건 ID: ' + event.id);
  if (event && Array.isArray(event.evidence) && event.evidence.length > 0) rows.push('근거 ID: ' + event.evidence.map((e) => e && e.id).filter(Boolean).join(', '));
  if (v.actionId) rows.push('조치: ' + safeText(v.actionId));
  if (target && target.id !== undefined) rows.push('실제 대상: ' + safeText(target.id) + (target.generation !== undefined ? ' (generation ' + safeText(target.generation) + ')' : ''));
  if (receipt && receipt.requestId) rows.push('요청 ID: ' + safeText(receipt.requestId));
  if (receipt && receipt.receiptId) rows.push('접수증 ID: ' + safeText(receipt.receiptId));
  if (receipt && receipt.version !== undefined) rows.push('버전: ' + safeText(receipt.version));
  if (rows.length > 0) {
    const ul = node('ul', '', 'action-details');
    for (const row of rows) ul.appendChild(node('li', row));
    root.appendChild(ul);
  }

  if (status !== 'error' && event && event.id !== undefined && receipt && receipt.requestId) {
    root.setAttribute('data-student-action-event', String(event.id));
    root.setAttribute('data-student-action-request', String(receipt.requestId));
  }
  return root;
}

// ---- 20단계: 사용 라이브러리와 취약점 정보 대조 ----
const VULN_OVERALL = Object.freeze({
  complete: '모두 조회(complete)',
  partial: '일부 조회 실패(partial)',
  not_checked: '아직 조회 안 함(not_checked)',
  not_configured: '조회 준비 미완료(not_configured)',
  unverifiable: 'lock 파일 확인 불가(unverifiable)',
});
const VULN_PACKAGE = Object.freeze({
  known_vulnerabilities: '알려진 항목 있음(known_vulnerabilities)',
  none_found: '알려진 항목 없음(none_found)',
  unverifiable: '조회 확인 불가(unverifiable)',
});

function vulnerabilitiesView(input) {
  const v = input && typeof input === 'object' ? input : {};
  // 호출할 때마다 새로 그려, 오류·조회 중·새 결과에서 이전 표가 현재 결과처럼 남지 않게 합니다.
  const root = node('div', '', 'student-vulnerabilities-view');
  root.appendChild(node('h3', '설치 패키지 취약점 대조(OSV)'));
  root.appendChild(node('p', '연결 상태: ' + modeText(v.mode), 'vuln-mode'));
  root.dataset.status = String(v.status);
  if (v.status === 'loading') {
    root.appendChild(node('p', '조회 중', 'vuln-loading'));
    root.appendChild(node('p', '이전 결과는 현재 결과가 아니므로 표시하지 않습니다.', 'vuln-note'));
    return root;
  }
  if (v.status === 'error') {
    const message = v.error && v.error.message ? safeText(v.error.message) : '원인을 확인할 수 없습니다';
    root.appendChild(node('p', '조회 실패: ' + message, 'vuln-error'));
    root.appendChild(node('p', '조회 실패는 취약점이 없다는 뜻이 아닙니다. 다시 조회는 직접 버튼을 눌러 실행하세요. 이전 표는 현재 결과가 아니므로 표시하지 않습니다.', 'vuln-note'));
    return root;
  }
  if (v.status !== 'ok' || !v.data || typeof v.data !== 'object') {
    root.appendChild(node('p', '조회 전', 'vuln-idle'));
    root.appendChild(node('p', '아직 조회하지 않았습니다. 조회하지 않은 것은 취약점이 없다는 뜻이 아닙니다.', 'vuln-note'));
    return root;
  }

  const d = v.data;
  const overall = Object.prototype.hasOwnProperty.call(VULN_OVERALL, d.status) ? VULN_OVERALL[d.status] : '확인 불가(' + safeText(d.status) + ')';
  root.appendChild(node('p', '전체 조회 상태: ' + overall, 'vuln-overall'));
  const pick = (x) => (x === undefined || x === null || x === '' ? '확인 불가' : safeText(x));
  root.appendChild(node('p', 'lockfileVersion: ' + pick(d.lockfileVersion), 'vuln-lock-version'));
  root.appendChild(node('p', 'lockfileHash: ' + pick(d.lockfileHash), 'vuln-lock-hash'));
  root.appendChild(node('p', '확인 시각: ' + pick(d.checkedAt), 'vuln-checked-at'));
  if (d.status === 'partial') root.appendChild(node('p', '일부 패키지만 조회했습니다. 조회하지 못한 패키지는 취약점이 없다는 뜻이 아닙니다. 이미 받은 취약점 ID는 지우지 않고 보여 줍니다.', 'vuln-note'));
  if (d.status === 'not_checked' || d.status === 'not_configured' || d.status === 'unverifiable') {
    root.appendChild(node('p', '이 상태는 "취약점 없음"이 아닙니다. 조회하지 않았거나 확인할 수 없습니다.', 'vuln-note'));
  }
  const packages = Array.isArray(d.packages) ? d.packages : [];
  if (packages.length === 0) {
    root.appendChild(node('p', '표시할 패키지 결과가 없습니다. 이것은 취약점이 없다는 뜻이 아닙니다.', 'vuln-empty'));
    return root;
  }
  const list = node('ul', '', 'vuln-packages');
  for (const p of packages) {
    if (!p || typeof p !== 'object') continue;
    const row = node('li', '', 'vuln-row');
    row.setAttribute('data-student-package-name', String(p.name));
    row.setAttribute('data-student-package-version', String(p.version));
    const label = Object.prototype.hasOwnProperty.call(VULN_PACKAGE, p.status) ? VULN_PACKAGE[p.status] : '조회 확인 불가(' + safeText(p.status) + ')';
    row.appendChild(node('strong', safeText(p.name) + ' ' + safeText(p.version), 'vuln-name'));
    row.appendChild(node('p', '설치된 정확한 버전: ' + safeText(p.version), 'vuln-version'));
    row.appendChild(node('p', '상태: ' + label, 'vuln-status'));
    row.appendChild(node('p', '출처: ' + pick(p.source) + ' · 확인 시각: ' + pick(p.checkedAt), 'vuln-source'));
    const vulns = Array.isArray(p.vulnerabilities) ? p.vulnerabilities : [];
    if (p.status === 'unverifiable') {
      row.appendChild(node('p', vulns.length > 0 ? '일부 확인·전체 조회 확인 불가' : '조회를 확인할 수 없습니다. 취약점이 없다는 뜻이 아닙니다.', 'vuln-unverifiable'));
    }
    if (vulns.length > 0) {
      const ul = node('ul', '', 'vuln-ids');
      for (const item of vulns) {
        const id = item && typeof item === 'object' ? item.id : item;
        const modified = item && typeof item === 'object' ? item.modified : undefined;
        ul.appendChild(node('li', '취약점 ID: ' + pick(id) + ' · 수정 시각: ' + pick(modified), 'vuln-id'));
      }
      row.appendChild(ul);
    } else if (p.status === 'none_found') {
      row.appendChild(node('p', '이 조회 시각 기준으로 알려진 항목이 없습니다.', 'vuln-none'));
    }
    list.appendChild(row);
  }
  root.appendChild(list);
  return root;
}

export function createStudentView() {
  return {
    renderIdentity(input) { return identityView(input); },
    renderDecision(input) { return decisionView(input); },
    renderEvents(input) { return eventsView(input); },
    renderStatus(input) { return statusView(input); },
    renderVulnerabilities(input) { return vulnerabilitiesView(input); },
    renderAiConnection(input) { return aiConnectionView(input); },
    renderExplanation(input) { return explanationView(input); },
    renderAction(input) { return actionView(input); },
  };
}
