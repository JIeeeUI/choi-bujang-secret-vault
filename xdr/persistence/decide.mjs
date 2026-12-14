// persistence 판정 모듈. 다른 파일·패키지를 불러오지 않고, 파일·네트워크도 쓰지 않으며
// 경보 하나를 이 파일 안에서만 계산해 답합니다. 패턴은 patterns.json 내용을 옮겨 적은 상수입니다.
// 근거: MITRE ATT&CK T1543, T1053(시작 폴더는 T1547.001). 규칙 수준 임계값·확신도 점수는 수업 경보에 맞춘 튜닝 값입니다.
const PATTERNS = Object.freeze([
  {
    id: 'unsigned-new-service',
    name: '서명 없는 새 서비스 등록',
    attack: 'T1543',
    threshold: { level: 10, tuning: true },
    evidence: 'ATT&CK T1543 은 공격자가 서비스를 만들거나 바꿔 재부팅 뒤에도 실행되게 하는 기법입니다.',
    text: /서명\s*없는\s*(?:새\s*)?서비스|서비스\s*실행\s*파일이\s*바뀌었고\s*서명이\s*없|평소\s*목록에\s*없는\s*서비스/u,
  },
  {
    id: 'unfamiliar-scheduled-task',
    name: '낯선 예약 작업',
    attack: 'T1053',
    threshold: { level: 10, tuning: true },
    evidence: 'ATT&CK T1053 은 공격자가 예약 작업으로 코드를 실행하고 지속성을 얻는 기법입니다.',
    text: /처음\s*보는\s*예약\s*작업|예약\s*작업\s*이름이\s*임의|예약\s*작업이\s*같은\s*임시|예약\s*작업(?:이)?\s*같은\s*임시/u,
  },
  {
    id: 'startup-folder-change',
    name: '시작 폴더 변경',
    attack: 'T1547.001',
    threshold: { level: 10, tuning: true },
    evidence: 'ATT&CK T1547.001 은 시작 폴더에 프로그램을 두어 로그온 때 실행되게 하는 기법입니다.',
    text: /시작\s*폴더에\s*평소\s*목록에\s*없는|시작\s*프로그램과\s*예약\s*작업이\s*같은\s*임시/u,
  },
]);

// 정확한 표식은 아니지만 수상쩍어 보이는 약한 단서(확인이 필요한 정도).
const WEAK_CUES = /서명은\s*(?:확인되지|아직)|예약\s*작업|시작\s*항목|서비스|시작\s*폴더|임시\s*폴더/u;
const SUSPECT_PATH = /\\Temp\\|\\Startup\\/iu;

const BLOCK_AT = 0.85;
const ALERT_AT = 0.5;
const round2 = (n) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;

export function decide(alert) {
  const rule = alert && typeof alert === 'object' && alert.rule && typeof alert.rule === 'object' ? alert.rule : {};
  const data = alert && typeof alert === 'object' && alert.data && typeof alert.data === 'object' ? alert.data : {};
  const text = typeof rule.description === 'string' ? rule.description : '';
  const level = Number(rule.level) || 0;
  const path = typeof data.path === 'string' ? data.path : '';
  const count = Number.parseInt(data.count, 10);

  const hits = PATTERNS.filter((p) => p.text.test(text));
  let confidence = 0;
  if (hits.length > 0 && level >= PATTERNS[0].threshold.level) {
    confidence = 0.85 + 0.02 * (hits.length - 1) + (SUSPECT_PATH.test(path) ? 0.03 : 0) + (count >= 3 ? 0.03 : 0);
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
    const label = best ? `${best.name} (${best.attack}) 패턴과 일부만 맞아 확인이 필요합니다` : '지속성 심기처럼 보이는 약한 단서가 있어 확인이 필요합니다';
    return { action: 'alert', confidence, reason: label };
  }
  return { action: 'record', confidence, reason: '지속성 패턴에 맞지 않는 정상 이벤트입니다' };
}
