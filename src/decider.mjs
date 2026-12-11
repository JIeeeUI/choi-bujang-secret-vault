// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 요청 본문의 userId, role, 기기 키, 토큰을 별도로 믿거나 저장하지 마세요.
// 6단계: 엔진이 확인해 넘긴 deviceRegistered 값만 보고 기기 등록 여부를 판단합니다.
// 7단계: 엔진·심판이 넘긴 signals와 recentEvents의 복합 이상만 추가 확인(step_up)으로 보냅니다.
// 8단계: 서비스와 정확한 경로 모양으로 구역을 나눕니다. 메모 주인 비교는 판정기가 아니라 자료 API가 합니다.
export const RULE_IDS = Object.freeze([
  'starter.deny', 'device_registered', 'step_up_required',
  'zone_notes', 'zone_notices_read_only', 'zone_instructor_deny', 'zone_unknown_deny',
]);

const KNOWN_REGION = new Set(['local', 'usual', 'home']);
const SIGNAL_SOURCES = new Set(['judge_fixture', 'engine']);
const RISK_BURST = 10;
const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
// 자료 ID 하나를 고르는 칸은 /, ?, #, %, 공백, 점만으로 된 이름을 빼고 형식을 좁히지 않습니다.
const SEGMENT = /^[^/?#%\s\\]{1,128}$/u;

// 출처가 확인된 신호만 읽습니다. 없거나 알 수 없으면 정상값으로 채우지 않고 근거에서 뺍니다.
function riskFactors(request) {
  const signals = request.signals;
  const factors = [];
  if (signals && typeof signals === 'object' && SIGNAL_SOURCES.has(signals.source)) {
    if (typeof signals.region === 'string' && signals.region !== 'unknown'
        && !KNOWN_REGION.has(signals.region)) factors.push('region_changed');
    if (typeof signals.network === 'string' && signals.network === 'unusual') factors.push('network_unusual');
    if (Number.isInteger(signals.hour) && signals.hour >= 0 && signals.hour <= 23
        && (signals.hour < 6 || signals.hour >= 23)) factors.push('hour_unusual');
  }
  const events = Array.isArray(request.recentEvents) ? request.recentEvents : [];
  const burst = events.reduce((sum, item) => sum + (item && Number.isInteger(item.count)
    && item.count > 0 && item.count <= 1000 && item.kind === 'risk_signal' ? item.count : 0), 0);
  if (burst >= RISK_BURST) factors.push('burst_activity');
  return factors;
}

// 서비스와 경로 모양으로 구역을 정합니다. null이면 이 구역 규칙을 통과한 것입니다.
function zoneDenial(request) {
  const { service, method, path, route } = request;
  if (typeof service !== 'string' || typeof method !== 'string'
      || typeof path !== 'string' || typeof route !== 'string') {
    return { reasonCode: 'resource_not_allowed', ruleId: 'zone_unknown_deny' };
  }
  const parts = path.split('/');
  if (parts[0] !== '' || parts.length < 2 || parts.length > 3) {
    return { reasonCode: 'resource_not_allowed', ruleId: 'zone_unknown_deny' };
  }
  const area = parts[1];
  const id = parts[2];
  const hasId = parts.length === 3;
  if (hasId && !SEGMENT.test(id)) return { reasonCode: 'resource_not_allowed', ruleId: 'zone_unknown_deny' };
  if (!hasId && area === '') return { reasonCode: 'resource_not_allowed', ruleId: 'zone_unknown_deny' };

  if (service === 'notes' && area === 'notes') {
    // 메모는 자료 ID 하나를 고르는 경로만 허용합니다. ID 없는 전체 목록 경로는 거부합니다.
    if (!hasId || route !== method + ' /notes/:id' || !['GET', 'PUT', 'DELETE'].includes(method)) {
      return { reasonCode: 'resource_not_allowed', ruleId: 'zone_notes' };
    }
    return null;
  }
  if (/^(instructor|teacher|admin|staff)/iu.test(service) || /^(instructor|teacher|admin|staff)/iu.test(area)) {
    return { reasonCode: 'instructor_resource_denied', ruleId: 'zone_instructor_deny' };
  }
  if (/^(notices?|announcements?|class-notices?|class_notices?)$/iu.test(service)
      || /^(notices?|announcements?|class-notices?|class_notices?)$/iu.test(area)) {
    // 반 공지는 읽기(GET)만 허용하고 쓰기는 누구에게나 거부합니다.
    if (WRITE_METHODS.has(method) || method !== 'GET') {
      return { reasonCode: 'notice_read_only', ruleId: 'zone_notices_read_only' };
    }
    return null;
  }
  return { reasonCode: 'resource_not_allowed', ruleId: 'zone_unknown_deny' };
}

export async function decide(request) {
  const base = { schema: 'aleph.decision.v1', requestId: request.requestId };
  // 등록 기기(true)일 때만 다음 규칙으로 갑니다. false, 값 없음, 다른 형식은 모두 거부합니다.
  if (request.deviceRegistered !== true) {
    return { ...base, decision: 'deny', reasonCode: 'device_not_registered', ruleIds: ['device_registered'] };
  }
  const denied = zoneDenial(request);
  if (denied) {
    return { ...base, decision: 'deny', reasonCode: denied.reasonCode, ruleIds: [denied.ruleId] };
  }
  // 이상 신호가 둘 이상 겹칠 때만 추가 확인합니다. 지역 하나만으로는 막지 않습니다.
  if (riskFactors(request).length >= 2) {
    const step = request.stepUp;
    const verified = step && step.verified === true && Number.isInteger(step.authAgeSeconds)
      && step.authAgeSeconds >= 0 && step.authAgeSeconds <= 900;
    if (!verified) {
      return { ...base, decision: 'step_up', reasonCode: 'step_up_required', ruleIds: ['step_up_required'] };
    }
    return { ...base, decision: 'allow', reasonCode: 'approved', ruleIds: ['step_up_required'] };
  }
  return { ...base, decision: 'allow', reasonCode: 'approved', ruleIds: ['zone_notes'] };
}
