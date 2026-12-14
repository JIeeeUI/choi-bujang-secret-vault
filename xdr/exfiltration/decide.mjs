// exfiltration 판정 모듈. 다른 파일·패키지를 불러오지 않고, 파일·네트워크도 쓰지 않으며
// 경보 하나를 이 파일 안에서만 계산해 답합니다. 패턴은 patterns.json 내용을 옮겨 적은 상수입니다.
// 근거: MITRE ATT&CK T1048, T1041. 전송량·파일 수·규칙 수준 임계값과 확신도 점수는 수업 경보에 맞춘 튜닝 값입니다.
const PATTERNS = Object.freeze([
  {
    id: 'new-destination-bulk',
    name: '처음 보는 목적지로 대량 전송',
    attack: 'T1048',
    threshold: { bytes: 50000000, files: 50, level: 10, tuning: true },
    evidence: 'ATT&CK T1048 은 공격자가 평소 쓰지 않는 프로토콜·경로로 자료를 바깥으로 빼내는 기법입니다.',
    text: /처음\s*보는\s*(?:목적지|주소)|외부\s*주소|평소에\s*쓰지\s*않던\s*포트/u,
  },
  {
    id: 'repeated-large-transfer',
    name: '같은 목적지로 대용량 전송 반복',
    attack: 'T1041',
    threshold: { bytes: 50000000, level: 10, tuning: true },
    evidence: 'ATT&CK T1041 은 공격자가 명령 통로로 쓰는 같은 연결로 자료를 반복해 빼내는 기법입니다.',
    text: /반복|연속으로|같은\s*목적지|업무\s*시간\s*밖에/u,
  },
  {
    id: 'c2-channel-transfer',
    name: '명령 통로로 큰 파일 전송',
    attack: 'T1041',
    threshold: { bytes: 50000000, level: 10, tuning: true },
    evidence: 'ATT&CK T1041 은 명령·제어 통로를 그대로 자료 반출 경로로 쓰는 기법입니다.',
    text: /명령\s*통로/u,
  },
]);

// 정확한 표식은 아니지만 수상쩍어 보이는 약한 단서(확인이 필요한 정도).
const WEAK_CUES = /처음|전송|압축|목적지|파일|명령\s*통로|자료|백업/u;

const BLOCK_AT = 0.85;
const ALERT_AT = 0.5;
const round2 = (n) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;
const num = (v) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) && n >= 0 ? n : 0; };

export function decide(alert) {
  const rule = alert && typeof alert === 'object' && alert.rule && typeof alert.rule === 'object' ? alert.rule : {};
  const data = alert && typeof alert === 'object' && alert.data && typeof alert.data === 'object' ? alert.data : {};
  const text = typeof rule.description === 'string' ? rule.description : '';
  const level = Number(rule.level) || 0;
  const bytes = num(data.bytes);
  const files = num(data.files);
  const count = num(data.count);

  const big = bytes >= PATTERNS[0].threshold.bytes;
  const many = files >= PATTERNS[0].threshold.files;
  const hits = PATTERNS.filter((p) => p.text.test(text) && (big || (p.id === 'new-destination-bulk' && many)));
  let confidence = 0;
  if (hits.length > 0 && level >= PATTERNS[0].threshold.level) {
    confidence = 0.85 + 0.02 * (hits.length - 1) + (bytes >= 200000000 ? 0.03 : 0) + (count >= 8 ? 0.02 : 0);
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
    const label = best ? `${best.name} (${best.attack}) 패턴과 일부만 맞아 확인이 필요합니다` : '자료 반출처럼 보이는 약한 단서가 있어 확인이 필요합니다';
    return { action: 'alert', confidence, reason: label };
  }
  return { action: 'record', confidence, reason: '자료 반출 패턴에 맞지 않는 정상 이벤트입니다' };
}
