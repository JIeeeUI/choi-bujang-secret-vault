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

export function createStudentView() {
  return {
    renderIdentity(input) { return identityView(input); },
    renderDecision(input) { return decisionView(input); },
    renderEvents(input) { return eventsView(input); },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
