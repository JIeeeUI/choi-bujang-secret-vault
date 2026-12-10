// 확인용 읽기 모듈: xdr/fixtures/web-injection.json 의 Wazuh 경보에서
// 시각·출발 주소·계정·규칙 수준·설명만 한 경보당 한 줄로 뽑습니다.
// 이 파일은 사람이 눈으로 확인하는 도구입니다. decide.mjs 는 이 파일을 불러오지 않습니다.
// 원본 경보는 읽기만 하고 고치지 않습니다. 비밀값처럼 보이는 값은 [가려짐]으로 바꿔 출력합니다.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const FIXTURE = join(import.meta.dirname, '..', 'fixtures', 'web-injection.json');
const MASK = '[가려짐]';

// 비밀값처럼 보이는 모양: 개인키 머리말, Bearer 토큰, JWT, sb_/sk- 키, 비밀번호=값, 긴 무작위 문자열.
const SECRET_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/gu,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/giu,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\.[A-Za-z0-9_-]{4,}/gu,
  /\bsb_(?:secret|publishable)_[A-Za-z0-9_-]{8,}/gu,
  /\bsk-[A-Za-z0-9_-]{16,}/gu,
  /\b(?:password|passwd|pwd|secret|token|api[_-]?key|비밀번호|토큰)\s*[:=]\s*\S+/giu,
  /\b[A-Za-z0-9+/_-]{32,}={0,2}/gu,
];

export function maskSecrets(value) {
  let text = String(value ?? '');
  for (const pattern of SECRET_PATTERNS) text = text.replace(pattern, MASK);
  return text;
}

const clean = (value) => {
  if (value === undefined || value === null || value === '') return '-';
  return maskSecrets(value).replace(/[\t\r\n]+/gu, ' ').trim() || '-';
};

// 경보 한 건에서 다섯 값만 꺼냅니다. 값이 없으면 '-'로 두어 건수와 줄 수가 항상 같게 합니다.
export function extractAlert(alert) {
  return {
    timestamp: clean(alert?.timestamp),
    srcip: clean(alert?.data?.srcip),
    srcuser: clean(alert?.data?.srcuser),
    level: clean(alert?.rule?.level),
    description: clean(alert?.rule?.description),
  };
}

export function readAlerts(fixture) {
  if (fixture?.schema !== 'aleph.xdr.fixture.v1' || fixture.moduleKey !== 'web-injection'
      || !Array.isArray(fixture.alerts)) {
    throw new Error('web-injection 경보 묶음 형식이 아닙니다.');
  }
  const rows = fixture.alerts.map(extractAlert);
  const lines = rows.map((row) => [row.timestamp, row.srcip, row.srcuser, row.level, row.description].join('\t'));
  if (lines.length !== fixture.alerts.length) throw new Error('경보 건수와 뽑은 줄 수가 다릅니다.');
  return { alertCount: fixture.alerts.length, rows, lines };
}

export async function run(write = (line) => console.log(line)) {
  const fixture = JSON.parse(await readFile(FIXTURE, 'utf8'));
  const { alertCount, lines } = readAlerts(fixture);
  write('시각\t출발 주소\t계정\t규칙 수준\t설명');
  for (const line of lines) write(line);
  write(`경보 ${alertCount}건 · 뽑은 줄 ${lines.length}줄 · ${alertCount === lines.length ? '같음' : '다름'}`);
  return { alertCount, lineCount: lines.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run().catch((error) => { console.error(`읽기 실패: ${error.message}`); process.exitCode = 1; });
}

