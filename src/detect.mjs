// 9단계 탐지 함수입니다. 반 엔진이 검증한 사건만 전달해야 하며, 브라우저가 보낸 사용자 번호는 받지 않습니다.
// 사건마다 at(시각)·method(요청 종류)·identity.sub(가명 사용자) 세 값만 읽습니다.
// 네트워크·기기·지역 값은 지어내거나 조건으로 쓰지 않고, 메모 내용·토큰·실명은 저장하거나 출력하지 않습니다.
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 120;

// 형식이 맞는 GET 사건만 가명 사용자별 시각 목록으로 모읍니다. 나머지는 세지 않습니다.
function readTimesBySubject(events) {
  const bySubject = new Map();
  for (const event of events) {
    if (!event || typeof event !== 'object') continue;
    if (event.method !== 'GET') continue;
    const sub = event.identity && typeof event.identity === 'object' ? event.identity.sub : undefined;
    if (typeof sub !== 'string' || !sub) continue;
    if (typeof event.at !== 'string') continue;
    const time = Date.parse(event.at);
    if (!Number.isFinite(time)) continue;
    if (!bySubject.has(sub)) bySubject.set(sub, []);
    bySubject.get(sub).push(time);
  }
  return bySubject;
}

// burst_read: 같은 sub의 GET이 어느 10분 구간에서든 120건을 넘으면 의심입니다(정확히 120건은 아닙니다).
function hasBurst(times) {
  if (times.length <= LIMIT) return false;
  times.sort((a, b) => a - b);
  let start = 0;
  for (let end = 0; end < times.length; end += 1) {
    while (times[end] - times[start] > WINDOW_MS) start += 1;
    if (end - start + 1 > LIMIT) return true;
  }
  return false;
}

export function detect(events) {
  if (!Array.isArray(events)) throw new TypeError('invalid_detection_events');
  const subjects = [...readTimesBySubject(events)].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (const [sub, times] of subjects) {
    if (hasBurst(times)) return { action: 'propose_revocation', reasonCode: 'burst_read', subject: sub };
  }
  return { action: 'observe' };
}
