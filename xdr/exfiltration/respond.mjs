// exfiltration 대응 연결. decide.mjs 의 결과 가운데 차단 후보만 거부 규칙으로 만들고,
// 알림을 xdr/alerts.log 에 한 줄씩 쌓습니다. 파일 쓰기와 판정기 연결은 이 파일만 합니다.
// decide.mjs 와 src/decider.mjs 는 고치지 않습니다. 기존 판정기 규칙은 그대로 두고 앞에 거부 확인만 덧댑니다.
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { decide } from './decide.mjs';

export const DENY_RULE_ID = 'xdr.exfiltration_deny';
export const DENY_REASON_CODE = 'exfiltration_blocked';
export const BLOCK_CONFIDENCE = 0.85;
export const DEFAULT_TTL_SECONDS = 3600; // 수업용 튜닝 값: 규칙은 1시간 뒤 스스로 사라집니다.
export const MAX_TTL_SECONDS = 86400;

const ROOT = join(import.meta.dirname, '..', '..');
const FIXTURE = join(ROOT, 'xdr', 'fixtures', 'exfiltration.json');
const RULES_FILE = join(ROOT, 'xdr', 'exfiltration', 'deny-rules.json');
const LOG_FILE = join(ROOT, 'xdr', 'alerts.log');

// 정상 사용자를 막지 않기 위해 사설·루프백·링크로컬 주소와 주소가 아닌 값은 규칙으로 만들지 않습니다.
export function ruleableSource(ip) {
  if (typeof ip !== 'string') return false;
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/u.exec(ip);
  if (!m) return false;
  const [a, b, c, d] = m.slice(1).map(Number);
  if ([a, b, c, d].some((n) => n > 255)) return false;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  return true;
}

// 경보와 decide 결과를 받아 거부 규칙과 보류 사유를 만듭니다. 차단 후보(block, 확신도 0.85 이상)만 대상입니다.
export function buildDenyRules(alerts, decisions, { now = Date.now(), ttlSeconds = DEFAULT_TTL_SECONDS, allowlist = [] } = {}) {
  const ttl = Math.min(MAX_TTL_SECONDS, Math.max(1, Math.floor(ttlSeconds)));
  const nonBlockSources = new Set();
  alerts.forEach((alert, i) => {
    const ip = alert?.data?.dstip;
    if (ip && decisions[i]?.action !== 'block') nonBlockSources.add(ip);
  });
  const rules = new Map();
  const skipped = [];
  alerts.forEach((alert, i) => {
    const d = decisions[i];
    if (!d || d.action !== 'block' || d.confidence < BLOCK_CONFIDENCE) return;
    const ip = alert?.data?.dstip;
    const alertId = typeof alert?.id === 'string' ? alert.id : '';
    let why = '';
    if (!alertId) why = 'no_alert_id';
    else if (!ruleableSource(ip)) why = 'unsafe_source';
    else if (allowlist.includes(ip)) why = 'allowlisted';
    else if (nonBlockSources.has(ip)) why = 'shared_source';
    if (why) { skipped.push({ alertId, dstip: ip ?? '', why }); return; }
    const old = rules.get(ip);
    if (old) {
      old.evidenceAlertIds.push(alertId);
      old.confidence = Math.max(old.confidence, d.confidence);
      return;
    }
    rules.set(ip, {
      ruleId: DENY_RULE_ID,
      action: 'deny',
      reasonCode: DENY_REASON_CODE,
      match: { dstip: ip },
      confidence: d.confidence,
      evidenceAlertIds: [alertId],
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + ttl * 1000).toISOString(),
      note: d.reason,
    });
  });
  return { rules: [...rules.values()], skipped };
}

export const activeRules = (rules, now = Date.now()) =>
  rules.filter((r) => r?.action === 'deny' && Date.parse(r.expiresAt) > now);

// 기존 판정기(baseDecide)를 감싸는 문입니다. 만료되지 않은 거부 규칙에 걸릴 때만 먼저 거부하고,
// 그 밖에는 기존 판정기에 그대로 넘깁니다(기존 규칙은 바뀌지 않습니다).
// 출발 주소는 요청 본문이 아니라 엔진이 확인해 따로 넘긴 context.dstip(막을 목적지) 만 씁니다.
export function withDenyRules(baseDecide, getRules, clock = () => Date.now()) {
  return async function gatedDecide(request, context = {}) {
    const ip = context?.dstip;
    if (typeof ip === 'string') {
      const hit = activeRules(await getRules(), clock()).find((r) => r.match?.dstip === ip);
      if (hit) {
        return {
          schema: 'aleph.decision.v1',
          requestId: request.requestId,
          decision: 'deny',
          reasonCode: DENY_REASON_CODE,
          ruleIds: [DENY_RULE_ID],
        };
      }
    }
    return baseDecide(request);
  };
}

const oneLine = (value) => String(value ?? '').replace(/[\t\r\n]+/gu, ' ').trim();

export function alertLogLine(at, alert, d, ruleMade) {
  return [new Date(at).toISOString(), d.action, oneLine(alert?.id), oneLine(alert?.data?.dstip),
    d.confidence, ruleMade ? 'deny_rule' : 'no_rule', oneLine(d.reason)].join('\t');
}

export async function respond(alerts, { now = Date.now(), ttlSeconds, rulesFile = RULES_FILE, logFile = LOG_FILE } = {}) {
  const decisions = [];
  for (const alert of alerts) decisions.push(await decide(alert));
  const { rules, skipped } = buildDenyRules(alerts, decisions, { now, ttlSeconds });
  const ruled = new Set(rules.flatMap((r) => r.evidenceAlertIds));
  const lines = [];
  alerts.forEach((alert, i) => {
    if (decisions[i].action !== 'record') lines.push(alertLogLine(now, alert, decisions[i], ruled.has(alert.id)));
  });
  await mkdir(join(logFile, '..'), { recursive: true });
  if (lines.length) await appendFile(logFile, `${lines.join('\n')}\n`, 'utf8');
  await writeFile(rulesFile, `${JSON.stringify({ schema: 'aleph.xdr.deny-rules.v1', moduleKey: 'exfiltration', rules }, null, 2)}\n`, 'utf8');
  return { decisions, rules, skipped, logged: lines.length };
}

export const loadRules = async (rulesFile = RULES_FILE) => {
  try { return JSON.parse(await readFile(rulesFile, 'utf8')).rules ?? []; } catch { return []; }
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const fixture = JSON.parse(await readFile(FIXTURE, 'utf8'));
    const out = await respond(fixture.alerts);
    console.log(`경보 ${fixture.alerts.length}건 · 거부 규칙 ${out.rules.length}개 · 보류 ${out.skipped.length}건 · 알림 ${out.logged}줄`);
  } catch (error) {
    console.error(`대응 실패: ${error.message}`);
    process.exitCode = 1;
  }
}

