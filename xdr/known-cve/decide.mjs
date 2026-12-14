// known-cve 판정 모듈. 다른 파일·패키지를 불러오지 않고, 파일·네트워크도 쓰지 않으며
// 경보 하나를 이 파일 안에서만 계산해 답합니다. 패턴은 patterns.json 내용을 옮겨 적은 상수입니다.
// 근거: CVE-2021-44228, MITRE ATT&CK T1190(·점검 흔적은 T1595.002). 확신도 점수·임계값은 수업 경보에 맞춘 튜닝 값입니다.
// 문서용 표기의 원격 조회 구문은 판단에만 쓰고 출력하거나 다른 곳에 보내지 않습니다.
const PATTERNS = Object.freeze([
  {
    id: 'jndi-lookup-syntax',
    name: '요청 머리글·인자 안의 원격 조회(jndi) 구문',
    attack: 'T1190',
    threshold: { count: 3, tuning: true },
    evidence: 'CVE-2021-44228(Log4Shell)은 로그에 남은 jndi 조회 형태 입력이 원격 코드 실행으로 이어지는 취약점이고, 외부 공개 앱 악용은 ATT&CK T1190 에 해당합니다.',
    syntax: /\$\{\s*(?:jndi|\$\{[^}]*\})\s*:\s*(?:ldaps?|rmi|dns|iiop|nis|corba|https?):\/\/[^\s}]+\}?/iu,
  },
  {
    id: 'vuln-scanner-trace',
    name: '알려진 취약점 점검 도구의 흔적',
    attack: 'T1595.002',
    evidence: 'ATT&CK T1595.002 Vulnerability Scanning 은 공개 서비스의 알려진 취약점을 점검하는 기법입니다.',
    text: /취약점\s*점검\s*흔적/u,
  },
]);

// 완전한 구문은 아니지만 수상쩍어 보이는 약한 단서(확인이 필요한 정도).
const WEAK_CUES = /CVE-\d{4}-\d+|jndi|중괄호|점검\s*도구|라이브러리|조회\s*형태가\s*잘린|취약점\s*(?:이름|목록)|조회\s*구문/iu;

const BLOCK_AT = 0.85;
const ALERT_AT = 0.5;
const round2 = (n) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;

const decoded = (value) => {
  const raw = typeof value === 'string' ? value : '';
  try { return decodeURIComponent(raw.replace(/\+/gu, ' ')); } catch { return raw; }
};

function repeatCount(data, text) {
  const fromData = Number.parseInt(data.count, 10);
  if (Number.isFinite(fromData) && fromData >= 0) return fromData;
  const m = /(\d+)\s*번/u.exec(text);
  return m ? Number.parseInt(m[1], 10) : 1;
}

export function decide(alert) {
  const rule = alert && typeof alert === 'object' && alert.rule && typeof alert.rule === 'object' ? alert.rule : {};
  const data = alert && typeof alert === 'object' && alert.data && typeof alert.data === 'object' ? alert.data : {};
  const text = typeof rule.description === 'string' ? rule.description : '';
  const level = Number(rule.level) || 0;
  const url = decoded(data.url);
  const agent = decoded(data.useragent);
  const n = repeatCount(data, text);

  const jndi = PATTERNS[0];
  const scanner = PATTERNS[1];
  const places = [url, agent].filter((v) => jndi.syntax.test(v)).length;
  let confidence = 0;
  let best = null;
  if (places > 0) {
    best = jndi;
    confidence = 0.88 + 0.03 * (places - 1) + (n >= jndi.threshold.count ? 0.04 : 0) + (level >= 12 ? 0.01 : 0);
  } else if (scanner.text.test(text)) {
    best = scanner;
    confidence = 0.6;
  } else if (level >= 5 && WEAK_CUES.test(text)) {
    confidence = 0.45 + 0.02 * level;
  }
  confidence = round2(Math.min(confidence, best === jndi ? 0.99 : 0.8));

  if (confidence >= BLOCK_AT) {
    return { action: 'block', confidence, reason: `${best.name} (${best.attack}) 가 완전한 형태로 있어 뚜렷하게 맞습니다` };
  }
  if (confidence >= ALERT_AT) {
    const label = best ? `${best.name} (${best.attack}) 와 일부만 맞아 확인이 필요합니다` : '알려진 취약점과 관련된 약한 단서가 있어 확인이 필요합니다';
    return { action: 'alert', confidence, reason: label };
  }
  return { action: 'record', confidence, reason: '알려진 취약점 악용 패턴에 맞지 않는 정상 이벤트입니다' };
}
