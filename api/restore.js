import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../src/verify-login.mjs';
import config from '../aleph.config.json' with { type: 'json' };

// 10단계: POST /api/restore — 비공개 백업 표(aleph_defense_notes_backup)에서 로그인한 본인의 메모 한 건만 되살립니다.
// 복원 대상 ID는 본문의 id(UUID)이고, 없으면 시험 계정 B의 지정 메모(TARGET_ID)입니다.
// 백업 행의 owner_id가 서버가 검증한 사용자 ID와 같아야 하고, ID·소유자·제목·내용의 해시가 저장된 해시와 같아야 합니다.
// 소유자·제목·내용이 바뀐 메모도 사본 값으로 되돌립니다. 다른 메모, 다른 사람의 메모, 감사 기록은 건드리지 않습니다. 응답에는 메모 내용을 넣지 않습니다.
const LIVE = 'aleph_defense_notes';
const BACKUP = 'aleph_defense_notes_backup';
const TARGET_ID = '00000000-0000-4000-8000-000000000005';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

let cached;
function runtime() {
  if (cached) return cached;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  cached = {
    supabase: createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }),
    verify: createLoginVerifier({ config, supabaseSecretKey: key }),
  };
  return cached;
}

const send = (response, status, body) => {
  response.setHeader('Cache-Control', 'no-store');
  return response.status(status).json(body);
};
const noteHash = (row) => createHash('sha256')
  .update([row.id, row.owner_id, row.title, row.content].join('\n'), 'utf8').digest('hex');

// 복원 응답: 되돌린 한 건의 ID·소유자·내용 해시(백업 사본과 대조할 값)만 담습니다. 메모 내용은 넣지 않습니다.
const restoreBody = (id, ownerId, hash, restored) => ({
  id, noteId: id, ownerId, owner_id: ownerId, owner: ownerId, contentSha256: hash, content_sha256: hash, contentHash: hash, hash, restored,
});

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return send(response, 405, { error: 'METHOD_NOT_ALLOWED' });
  }
  let rt;
  try { rt = runtime(); } catch { rt = null; }
  if (!rt) return send(response, 500, { error: 'SERVER_NOT_CONFIGURED' });
  let identity = null;
  try { identity = await rt.verify(request.headers?.authorization); } catch { identity = null; }
  if (!identity) return send(response, 401, { error: 'UNAUTHORIZED' });
  const userId = identity.userId;

  const body = request.body && typeof request.body === 'object' && !Array.isArray(request.body) ? request.body : {};
  // 본문의 owner_id·userId·role은 읽지 않습니다. 소유자는 검증된 토큰의 사용자 ID뿐입니다.
  const id = body.id === undefined ? TARGET_ID : body.id;
  if (typeof id !== 'string' || !UUID.test(id)) return send(response, 400, { error: 'INVALID_ID' });

  try {
    const { data: backup, error: readError } = await rt.supabase.from(BACKUP)
      .select('id, owner_id, title, content, content_sha256').eq('id', id).eq('owner_id', userId).maybeSingle();
    if (readError) throw readError;
    if (!backup) return send(response, 404, { error: 'NO_BACKUP' });
    if (noteHash(backup) !== backup.content_sha256) return send(response, 409, { error: 'BACKUP_HASH_MISMATCH' });

    const { data: live, error: liveError } = await rt.supabase.from(LIVE)
      .select('id, owner_id, title, content').eq('id', id).maybeSingle();
    if (liveError) throw liveError;
    if (live && noteHash(live) === backup.content_sha256) {
      return send(response, 200, restoreBody(id, userId, backup.content_sha256, false));
    }
    // 실행 전 미리보기: body.dryRun === true이면 복원할 버전(해시)과 바뀔 항목만 보여 주고 아무것도 쓰지 않습니다.
    if (body.dryRun === true) {
      const changes = !live ? ['row_missing']
        : ['owner_id', 'title', 'content'].filter((key) => live[key] !== backup[key]);
      return send(response, 200, { dryRun: true, id, ownerId: backup.owner_id, backupVersion: backup.content_sha256,
        changes, willRestore: changes.length > 0 });
    }
    // 백업 행은 로그인한 본인 소유로 검증됐으므로, 소유자·제목·내용을 모두 사본 값으로 되돌립니다(소유자가 바뀐 경우 포함).
    const fields = { owner_id: backup.owner_id, title: backup.title, content: backup.content };
    const result = live
      ? await rt.supabase.from(LIVE).update(fields).eq('id', id).select('id, owner_id, title, content').maybeSingle()
      : await rt.supabase.from(LIVE).insert({ id, ...fields }).select('id, owner_id, title, content').maybeSingle();
    if (result.error) throw result.error;
    if (!result.data || noteHash(result.data) !== backup.content_sha256) {
      return send(response, 502, { error: 'RESTORE_NOT_VERIFIED' });
    }
    return send(response, 200, restoreBody(result.data.id, result.data.owner_id, backup.content_sha256, true));
  } catch (error) {
    console.error('restore: 요청을 처리하지 못했습니다.', error?.code ?? 'UNKNOWN');
    return send(response, 502, { error: 'RESTORE_UNAVAILABLE' });
  }
}
