import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

// 10단계: 안전 정책(src/decider.mjs, aleph.config.json의 allowedRoutes, DB 접근 정책) 사본·해시·복원.
// 모든 시험은 backup/test-copy.json 사본에서만 합니다. 실제 src/, aleph.config.json은 읽기만 하고 고치지 않습니다.
const root = resolve(import.meta.dirname, '..');
const SNAPSHOT = resolve(root, 'backup', 'policy-snapshot.json');
const COPY = resolve(root, 'backup', 'test-copy.json');
const sha = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
const read = async (path) => JSON.parse(await readFile(path, 'utf8'));
const write = async (path, value) => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(value, null, 2) + '\n');
};
const say = (line) => process.stdout.write(line + '\n');
const fail = (message) => { throw new Error(message); };

async function livePolicy() {
  const config = await read(resolve(root, 'aleph.config.json'));
  return {
    decider: await readFile(resolve(root, 'src', 'decider.mjs'), 'utf8'),
    allowedRoutes: config.allowedRoutes,
    dbPolicy: { table: 'public.aleph_defense_notes', rls: true, rule: 'auth.uid() = owner_id', directGrants: 'service_role만' },
  };
}

// 사본이 없거나 해시가 맞지 않으면 중단합니다.
async function verifiedSnapshot() {
  if (!existsSync(SNAPSHOT)) fail('정책 사본(backup/policy-snapshot.json)이 없습니다. 중단합니다.');
  const snapshot = await read(SNAPSHOT);
  if (!snapshot.policy || sha(JSON.stringify(snapshot.policy)) !== snapshot.policySha256) {
    fail('정책 사본의 해시가 맞지 않습니다. 중단합니다.');
  }
  return snapshot;
}

function changes(base, current) {
  const out = [];
  if (base.decider !== current.decider) {
    const a = base.decider.split('\n');
    const b = current.decider.split('\n');
    for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
      if (a[i] !== b[i]) out.push('decider ' + (i + 1) + '행: 「' + (b[i] ?? '') + '」 -> 복원 「' + (a[i] ?? '') + '」');
    }
  }
  if (JSON.stringify(base.allowedRoutes) !== JSON.stringify(current.allowedRoutes)) out.push('allowedRoutes 다름');
  if (JSON.stringify(base.dbPolicy) !== JSON.stringify(current.dbPolicy)) out.push('dbPolicy 다름');
  return out;
}

const [command, flag] = process.argv.slice(2);
try {
  if (command === 'create') {
    if (existsSync(SNAPSHOT) && flag !== '--force') fail('사본이 이미 있습니다. 덮어쓰려면 --force를 붙이세요.');
    const policy = await livePolicy();
    await write(SNAPSHOT, { schema: 'aleph.policy.backup.v1', policy, policySha256: sha(JSON.stringify(policy)) });
    say('정책 사본을 만들었습니다. 해시 ' + sha(JSON.stringify(policy)));
  } else if (command === 'simulate') {
    const snapshot = await verifiedSnapshot();
    const policy = structuredClone(snapshot.policy);
    // 시험용 침공 흉내: 사본의 규칙 한 줄만 바꿉니다. 다른 서비스 규칙과 감사 이력은 그대로 둡니다.
    const target = 'if (request.deviceRegistered !== true) {';
    if (!policy.decider.includes(target)) fail('바꿀 규칙 줄을 찾지 못했습니다. 중단합니다.');
    policy.decider = policy.decider.replace(target, 'if (false) {');
    await write(COPY, { policy, otherServices: { notices: 'untouched' }, auditLog: ['시험 기록은 복원해도 보존됩니다'] });
    say('시험 사본에서 규칙 한 줄을 바꿨습니다(backup/test-copy.json). 실제 정책은 그대로입니다.');
  } else if (command === 'diff' || command === 'restore') {
    const snapshot = await verifiedSnapshot();
    if (!existsSync(COPY)) fail('시험 사본(backup/test-copy.json)이 없습니다. 먼저 simulate를 실행하세요. 중단합니다.');
    const copy = await read(COPY);
    const list = changes(snapshot.policy, copy.policy);
    say('복원할 버전: ' + snapshot.policySha256);
    say('바뀐 항목 ' + list.length + '개');
    for (const line of list) say(' - ' + line);
    if (command === 'restore') {
      if (!list.length) say('되돌릴 항목이 없습니다.');
      else if (flag !== '--yes') say('실행하지 않았습니다. 위 항목을 확인한 뒤 --yes를 붙여 다시 실행하세요.');
      else {
        await write(COPY, { ...copy, policy: structuredClone(snapshot.policy) });
        say('시험 사본의 정책을 복원했습니다. otherServices와 auditLog는 그대로입니다.');
      }
    }
  } else {
    say('사용: node scripts/policy-backup.mjs create | simulate | diff | restore [--yes]');
  }
} catch (error) {
  process.stderr.write('정책 사본 첫 오류: ' + error.message + '\n');
  process.exitCode = 1;
}
