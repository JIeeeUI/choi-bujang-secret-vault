import { randomUUID } from 'node:crypto';
import { authenticate, send } from './notes.js';
import { decide, RULE_IDS } from '../src/decider.mjs';
import { detect } from '../src/detect.mjs';
import snapshot from '../backup/policy-snapshot.json' with { type: 'json' };

// 12단계: 탈환 작전실 요약. 로그인한 사용자만 읽고, 호출할 때마다 판정기·탐지 함수를 실제로 실행한 결과만 돌려줍니다.
// 메모 본문·토큰·비밀값은 담지 않습니다. 실행하지 않은 항목은 executed:false로 구분합니다.
const base = () => ({
  schema: 'aleph.decision.v1', requestId: randomUUID(), classId: 'class_fixture', projectId: 'project_fixture',
  subjectId: 'learner_fixture', deviceId: 'a'.repeat(16), service: 'notes', method: 'GET', path: '/notes/demo',
  route: 'GET /notes/:id', queryLength: 0, querySha256: '0'.repeat(64), at: new Date().toISOString(),
  policyRevision: 1, deviceRegistered: true, stepUp: { verified: false, authAgeSeconds: null }, recentEvents: [],
  signals: { source: 'judge_fixture', region: 'local', network: 'usual', hour: 14 },
});
const reads = (count, sub = 'learner_fixture') => Array.from({ length: count }, (_, i) => ({
  at: new Date(Date.UTC(2026, 9, 1) + i * 2000).toISOString(), method: 'GET', identity: { sub } }));

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return send(response, 405, { error: 'METHOD_NOT_ALLOWED' });
  }
  const auth = await authenticate(request, response);
  if (!auth) return undefined;
  try {
    const cases = [
      ['등록 기기의 자기 메모 읽기', {}, 'allow'],
      ['미등록 기기', { deviceRegistered: false }, 'deny'],
      ['메모 전체 목록 경로', { path: '/notes', route: 'GET /notes' }, 'deny'],
      ['반 공지 쓰기', { service: 'notices', method: 'PUT', path: '/notices/1', route: 'PUT /notices/:id' }, 'deny'],
      ['강사 자료 읽기', { service: 'instructor', path: '/instructor/files', route: 'GET /instructor/files' }, 'deny'],
      ['복합 이상 접속', { signals: { source: 'judge_fixture', region: 'foreign', network: 'unusual', hour: 3 },
        recentEvents: [{ kind: 'risk_signal', ageSeconds: 60, count: 20 }] }, 'step_up'],
    ];
    const decisions = [];
    for (const [name, patch, expected] of cases) {
      const input = { ...base(), ...patch };
      const out = await decide(input);
      decisions.push({ name, expected, actual: out.decision, reasonCode: out.reasonCode, ruleIds: out.ruleIds,
        requestId: input.requestId, passed: out.decision === expected });
    }
    const detections = [['조회 120건', reads(120), 'observe'], ['조회 121건', reads(121), 'propose_revocation']]
      .map(([name, events, expected]) => { const actual = detect(events).action; return { name, expected, actual, passed: actual === expected }; });
    const device = await auth.supabase.from('aleph_defense_device_approvals').select('status').eq('user_id', auth.userId).maybeSingle();
    const backup = await auth.supabase.from('aleph_defense_notes_backup').select('id', { count: 'exact', head: true }).eq('owner_id', auth.userId);
    return send(response, 200, {
      checkedAt: new Date().toISOString(),
      rules: { count: RULE_IDS.length, ids: RULE_IDS },
      decisions, detections,
      revocation: { executed: false, note: '회수 제안만 만들고 집행은 반 엔진 몫입니다. 이 앱은 집행하지 않았습니다.' },
      device: { status: device.data?.status ?? 'none' },
      recovery: { policyVersion: snapshot.policySha256, ownBackupNotes: backup.count ?? 0 },
    });
  } catch (error) {
    console.error('war-room: 요청을 처리하지 못했습니다.', error?.code ?? 'UNKNOWN');
    return send(response, 502, { error: 'WAR_ROOM_UNAVAILABLE' });
  }
}
