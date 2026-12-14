// privilege 판정 모듈. 다른 파일·패키지를 불러오지 않고, 파일·네트워크도 쓰지 않으며
// 경보 하나를 이 파일 안에서만 계산해 답합니다. 패턴은 patterns.json 내용을 옮겨 적은 상수입니다.
// 근거: MITRE ATT&CK T1078, T1068. 규칙 수준 임계값·확신도 점수는 수업 경보에 맞춘 튜닝 값입니다.
const PATTERNS = Object.freeze([
  {
    id: 'admin-group-add',
    name: '관리자 그룹에 계정 추가',
    attack: 'T1078',
    threshold: { level: 10, tuning: true },
    evidence: 'ATT&CK T1078 은 공격자가 정상 계정을 얻어 쓰거나 계정 권한을 높여 접근을 유지하는 기법입니다.',
    text: /관리자\s*그룹에\s*(?:추가|들어)|관리자\s*그룹에서\s*빠진.*다시\s*관리자|계정\s*\d+개가\s*관리자\s*그룹|관리자\s*그룹\s*추가와\s*명령\s*실행/u,
  },
  {
    id: 'unusual-admin-command',
    name: '평소와 다른 관리자 명령·권한 상승',
    attack: 'T1068',
    threshold: { level: 10, tuning: true },
    evidence: 'ATT&CK T1068 은 공격자가 취약점이나 권한 오남용으로 더 높은 권한을 얻는 기법입니다.',
    text: /관리자\s*명령을\s*실행|권한\s*명령을\s*실행|관리자\s*권한으로\s*바뀌었|다른\s*계정의\s*권한으로/u,
  },
]);

// 정확한 표식은 아니지만 수상쩍어 보이는 약한 단서(확인이 필요한 정도).
const WEAK_CUES = /계정\s*종류|관리자|권한\s*상승|그룹|로컬\s*그룹/u;
const ODD_CONTEXT = /처음\s*(?:보는|봅니다)|수업\s*시간\s*밖|업무처럼\s*보이지\s*않는|곧바로/u;

const BLOCK_AT = 0.85;
const ALERT_AT = 0.5;
const round2 = (n) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;

export function decide(alert) {
  const rule = alert && typeof alert === 'object' && alert.rule && typeof alert.rule === 'object' ? alert.rule : {};
  const data = alert && typeof alert === 'object' && alert.data && typeof alert.data === 'object' ? alert.data : {};
  const text = typeof rule.description === 'string' ? rule.description : '';
  const level = Number(rule.level) || 0;
  const count = Number.parseInt(data.count, 10);

  const hits = PATTERNS.filter((p) => p.text.test(text));
  let confidence = 0;
  if (hits.length > 0 && level >= PATTERNS[0].threshold.level) {
    confidence = 0.85 + 0.02 * (hits.length - 1) + (ODD_CONTEXT.test(text) ? 0.02 : 0) + (count >= 3 ? 0.03 : 0);
  } else if (hits.length > 0) {
    confidence = 0.6;
  } else if (level >= 5 && WEAK_CUES.test(text)) {
    confidence = Math.min(0.8, 0.45 + 0.02 * level);
  }
  confidence = round2(Math.min(confidence, 0.99));
  const best = hits[0];

  if (confidence >= BLOCK_AT) {
    return { action: 'block', confidence, reason: `${best.name} (${best.attack}) 패턴이 뚜렷하게 맞습니다` };
  }
  if (confidence >= ALERT_AT) {
    const label = best ? `${best.name} (${best.attack}) 패턴과 일부만 맞아 확인이 필요합니다` : '권한 상승처럼 보이는 약한 단서가 있어 확인이 필요합니다';
    return { action: 'alert', confidence, reason: label };
  }
  return { action: 'record', confidence, reason: '권한 상승 패턴에 맞지 않는 정상 이벤트입니다' };
}
