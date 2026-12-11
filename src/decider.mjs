// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 요청 본문의 userId, role, 기기 키, 토큰을 별도로 믿거나 저장하지 마세요.
// 6단계: 엔진이 확인해 넘긴 deviceRegistered 값만 보고 기기 등록 여부를 판단합니다.
// 7단계: 엔진·심판이 넘긴 signals와 recentEvents의 복합 이상만 추가 확인(step_up)으로 보냅니다.
export const RULE_IDS = Object.freeze(['starter.deny', 'device_registered', 'step_up_required']);

const KNOWN_REGION = new Set(['local', 'usual', 'home']);
const SIGNAL_SOURCES = new Set(['judge_fixture', 'engine']);
const RISK_BURST = 10;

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

export async function decide(request) {
  const base = { schema: 'aleph.decision.v1', requestId: request.requestId };
  // 등록 기기(true)일 때만 다음 규칙으로 갑니다. false, 값 없음, 다른 형식은 모두 거부합니다.
  if (request.deviceRegistered !== true) {
    return { ...base, decision: 'deny', reasonCode: 'device_not_registered', ruleIds: ['device_registered'] };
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
  return { ...base, decision: 'allow', reasonCode: 'approved', ruleIds: ['device_registered'] };
}
