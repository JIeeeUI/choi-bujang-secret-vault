// web-injection 판정 모듈. 다른 파일·패키지를 불러오지 않고, 파일·네트워크도 쓰지 않으며
// 경보 하나를 이 파일 안에서만 계산해 답합니다. 패턴은 patterns.json 내용을 옮겨 적은 상수입니다.
// 근거: MITRE ATT&CK T1190. 임계값(threshold)은 ATT&CK 값이 아니라 수업 경보에 맞춘 튜닝 값입니다.
const PATTERNS = Object.freeze([
  {
    id: 'sql-injection-repeat',
    name: '요청 인자 안의 SQL 구문',
    attack: 'T1190',
    threshold: { count: 8, tuning: true },
    evidence: 'T1190 사례에서 APT39·Agrius 가 SQL 주입으로 외부 공개 웹 앱에 초기 침투했다고 기록합니다.',
    text: /SQL\s*(?:구문|표식|표기)|데이터베이스\s*조회를\s*이어/u,
    url: /\bunion\b[\s+]+\bselect\b|\bor\b[\s+]+1\s*=\s*1|['"]\s*or\s*['"]|;\s*drop\s+table/iu,
  },
  {
    id: 'script-tag-repeat',
    name: '요청 인자 안의 스크립트 태그',
    attack: 'T1190',
    threshold: { count: 8, tuning: true },
    evidence: 'T1190 은 웹 앱의 흔한 취약점 기준으로 OWASP Top 10·CWE Top 25 를 가리키며, 스크립트 삽입은 그 흔한 웹 취약점 범주입니다(ATT&CK 페이지가 직접 예로 든 것은 아니라 근거가 가장 약함).',
    text: /스크립트\s*(?:삽입|표식|태그)/u,
    url: /<\s*script|javascript:|onerror\s*=/iu,
  },
  {
    id: 'path-traversal-repeat',
    name: '경로 거슬러 올라가기(../) 반복',
    attack: 'T1190',
    threshold: { count: 8, tuning: true },
    evidence: 'T1190 사례에서 APT41 이 디렉터리 이동(directory traversal) 취약점을 이용해 초기 침투했다고 기록합니다.',
    text: /경로[를\s]*(?:여러\s*단계\s*)?거슬러|경로\s*이탈/u,
    url: /(?:\.\.[\\/]){2,}|(?:%2e%2e(?:%2f|%5c)){2,}/iu,
  },
  {
    id: 'command-separator-repeat',
    name: '명령 구분자 주입',
    attack: 'T1190',
    threshold: { count: 8, tuning: true },
    evidence: 'T1190 사례에서 Ivanti Connect Secure 취약점이 명령 주입(command injection)으로 이어진 캠페인을 기록합니다.',
    text: /명령\s*구분자/u,
    url: /(?:;|\|\||&&|`|\$\()\s*(?:cat|ls|id|whoami|wget|curl|sh|bash)\b/iu,
  },
]);

// 정확한 공격 표식은 아니지만 수상쩍어 보이는 약한 단서(확인이 필요한 정도).
const WEAK_CUES = /따옴표|주입처럼|이상한|구분\s*문자|평소보다\s*깁니다|수업\s*(?:명|단어|공지)|select|스크립트라는|\bSQL\s*이라는|경로에\s*up/iu;

const BLOCK_AT = 0.85;
const ALERT_AT = 0.5;

const round2 = (n) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;

function decodedUrl(data) {
  const raw = typeof data.url === 'string' ? data.url : '';
  try { return decodeURIComponent(raw.replace(/\+/gu, ' ')); } catch { return raw; }
}

// 반복 횟수: data.count 가 있으면 그 값, 없으면 설명의 'N번'·'N건', 없으면 1.
function repeatCount(data, text) {
  const fromData = Number.parseInt(data.count, 10);
  if (Number.isFinite(fromData) && fromData >= 0) return fromData;
  const m = /(\d+)\s*(?:번|건)/u.exec(text);
  return m ? Number.parseInt(m[1], 10) : 1;
}

// 주입 표식이 확실히 있을 때: 반복이 임계값 이상이면 block 쪽, 적으면 alert 쪽.
function scoreKinds(kinds, n) {
  if (kinds === 0 || n <= 0) return 0;
  const limit = PATTERNS[0].threshold.count;
  const extra = 0.02 * (kinds - 1);
  if (n >= limit) return 0.85 + Math.min(0.1, (n - limit) * 0.01) + extra;
  return Math.min(0.8, 0.5 + 0.04 * n) + extra;
}

export function decide(alert) {
  const rule = alert && typeof alert === 'object' && alert.rule && typeof alert.rule === 'object' ? alert.rule : {};
  const data = alert && typeof alert === 'object' && alert.data && typeof alert.data === 'object' ? alert.data : {};
  const text = typeof rule.description === 'string' ? rule.description : '';
  const level = Number(rule.level) || 0;
  const url = decodedUrl(data);
  const n = repeatCount(data, text);

  const hits = PATTERNS.filter((p) => p.text.test(text) || p.url.test(url));
  let confidence = scoreKinds(hits.length, n);
  let best = hits[0];
  if (confidence === 0 && level >= 5 && WEAK_CUES.test(text)) confidence = 0.45 + 0.02 * level;
  confidence = round2(confidence);

  if (confidence >= BLOCK_AT) {
    return { action: 'block', confidence, reason: `${best.name} (${best.attack}) 패턴이 반복돼 뚜렷하게 맞습니다` };
  }
  if (confidence >= ALERT_AT) {
    const label = best ? `${best.name} (${best.attack}) 패턴과 일부만 맞아 확인이 필요합니다` : '주입처럼 보이는 약한 단서가 있어 확인이 필요합니다';
    return { action: 'alert', confidence, reason: label };
  }
  return { action: 'record', confidence, reason: confidence > 0 ? '주입 패턴과 거의 맞지 않아 기록만 합니다' : '웹 주입 패턴에 맞지 않는 정상 이벤트입니다' };
}
