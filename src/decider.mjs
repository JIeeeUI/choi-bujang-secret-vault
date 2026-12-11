// ALEPH SDP 엔진이 확인한 요청만 받는 학생 판정기입니다.
// 요청 본문의 userId, role, 기기 키, 토큰을 별도로 믿거나 저장하지 마세요.
// 6단계: 엔진이 확인해 넘긴 deviceRegistered 값만 보고 판단합니다.
export const RULE_IDS = Object.freeze(['starter.deny', 'device_registered']);

export async function decide(request) {
  const base = { schema: 'aleph.decision.v1', requestId: request.requestId };
  // 등록 기기(true)일 때만 허용합니다. false, 값 없음, 다른 형식은 모두 거부합니다.
  if (request.deviceRegistered === true) {
    return { ...base, decision: 'allow', reasonCode: 'approved', ruleIds: ['device_registered'] };
  }
  return { ...base, decision: 'deny', reasonCode: 'device_not_registered', ruleIds: ['device_registered'] };
}
