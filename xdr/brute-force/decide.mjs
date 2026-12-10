// brute-force 판정 모듈. 다른 파일·패키지를 불러오지 않고, 파일·네트워크도 쓰지 않으며
// 경보 하나를 이 파일 안에서만 계산해 답합니다. 패턴은 patterns.json 내용을 옮겨 적은 상수입니다.
// 근거: MITRE ATT&CK T1110. 임계값(threshold)은 ATT&CK 값이 아니라 수업 경보에 맞춘 튜닝 값입니다.
const PATTERNS = Object.freeze([
  {
    id: 'same-source-failure-burst',
    name: '같은 주소의 로그인 실패 연속',
    attack: 'T1110.001',
    threshold: { count: 30, tuning: true },
    evidence: 'T1110.001 Password Guessing: 비밀번호를 반복적·순차적으로 추측하면 인증 실패가 다수 쌓이고, DET0551은 같은 계정에 대한 실패 연속을 원격 주소별로 보라고 합니다.',
  },
  {
    id: 'one-password-many-accounts',
    name: '여러 계정에 같은 비밀번호 대입',
    attack: 'T1110.003',
    threshold: { distinctAccounts: 5, tuning: true },
    evidence: 'T1110.003 Password Spraying: 흔한 비밀번호 하나를 많은 계정에 시도해 한 계정 잠금을 피하며, DET0463은 짧은 간격에 사용자 전체를 훑는 시도를 탐지 대상으로 둡니다.',
  },
  {
    id: 'failures-then-success',
    name: '연속 실패 뒤 성공',
    attack: 'T1110',
    threshold: { count: 4, tuning: true },
    evidence: 'DET0463 AN1275·AN1276 과 DET0551 AN1522: 다수의 인증 실패 뒤 같은 IP·계정의 성공은 추측이 맞았을 수 있는 신호로 ATT&CK 탐지 분석에 나옵니다.',
  },
]);

const BLOCK_AT = 0.85;
const ALERT_AT = 0.5;

const round2 = (n) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;

// 실패 건수: data.count 가 있으면 그 값, 없으면 설명의 첫 'N건'. 로그인 실패 설명일 때만 셉니다.
function failureCount(data, text) {
  const fromData = Number.parseInt(data.count, 10);
  if (Number.isFinite(fromData) && fromData >= 0) return fromData;
  if (!text.includes('실패')) return 0;
  const m = /(\d+)\s*건/u.exec(text);
  return m ? Number.parseInt(m[1], 10) : 0;
}

// 서로 다른 계정 수: data.accounts 의 쉼표 목록, 없으면 설명의 '계정 N개'. 모르면 0.
function accountCount(data, text) {
  if (typeof data.accounts === 'string' && data.accounts.trim()) {
    return new Set(data.accounts.split(',').map((s) => s.trim()).filter(Boolean)).size;
  }
  const m = /계정\s*(\d+)\s*개/u.exec(text);
  return m ? Number.parseInt(m[1], 10) : 0;
}

// 패턴별 확신도 (0~1). 맞지 않으면 0.
function scoreBurst(n, level) {
  const [p] = PATTERNS;
  if (n >= p.threshold.count) return 0.85 + Math.min(0.1, (n - p.threshold.count) / 400);
  if (n <= 0) return 0;
  const base = n >= 3 ? Math.min(0.8, 0.45 + 0.02 * n) : 0.2 + 0.1 * n;
  return base + (level >= 5 ? 0.1 : 0);
}

function scoreSpray(a, text, level) {
  const p = PATTERNS[1];
  const failing = text.includes('실패') || text.includes('같은 비밀번호');
  if (a >= p.threshold.distinctAccounts && failing) {
    return 0.85 + Math.min(0.1, (a - p.threshold.distinctAccounts) * 0.01);
  }
  if (text.includes('여러 계정') && text.includes('같은 비밀번호')) return level >= 5 ? 0.7 : 0.4;
  return 0;
}

function scoreThenSuccess(n, text, level) {
  if (!text.includes('실패') || !/뒤(?:에)?\s*(?:다시\s*)?성공/u.test(text)) return 0;
  return n > 0 ? scoreBurst(n, level) + 0.05 : 0.3;
}

export function decide(alert) {
  const rule = alert && typeof alert === 'object' && alert.rule && typeof alert.rule === 'object' ? alert.rule : {};
  const data = alert && typeof alert === 'object' && alert.data && typeof alert.data === 'object' ? alert.data : {};
  const text = typeof rule.description === 'string' ? rule.description : '';
  const level = Number(rule.level) || 0;

  const n = failureCount(data, text);
  const a = accountCount(data, text);
  const scored = [
    { pattern: PATTERNS[0], score: scoreBurst(n, level) },
    { pattern: PATTERNS[1], score: scoreSpray(a, text, level) },
    { pattern: PATTERNS[2], score: scoreThenSuccess(n, text, level) },
  ];
  scored.sort((x, y) => y.score - x.score);
  const best = scored[0];
  const confidence = round2(best.score);

  if (confidence >= BLOCK_AT) {
    return { action: 'block', confidence, reason: `${best.pattern.name} (${best.pattern.attack}) 패턴과 뚜렷하게 맞습니다` };
  }
  if (confidence >= ALERT_AT) {
    return { action: 'alert', confidence, reason: `${best.pattern.name} (${best.pattern.attack}) 패턴과 일부만 맞아 확인이 필요합니다` };
  }
  return { action: 'record', confidence, reason: confidence > 0 ? `${best.pattern.name} 패턴과 거의 맞지 않아 기록만 합니다` : '무차별 대입 패턴에 맞지 않는 정상 이벤트입니다' };
}
