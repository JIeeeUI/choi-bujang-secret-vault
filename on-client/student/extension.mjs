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

export function createStudentView() {
  return {
    renderIdentity(input) { return identityView(input); },
    renderDecision() { return '학생 구현 대기: 서버의 판정과 이유를 연결하세요.'; },
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
