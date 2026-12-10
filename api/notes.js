import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { createLoginVerifier } from '../src/verify-login.mjs';
import config from '../aleph.config.json' with { type: 'json' };

// 3~4단계: 로그인한 사용자만 자기 가상 메모를 다룹니다. 키는 서버 환경변수에서만 읽고
// 응답·로그에 넣지 않습니다. 추가할 때 owner_id는 검증된 사용자 ID로만 저장하고 본문의 값은 읽지 않습니다.
const TABLE = 'aleph_defense_notes';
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

export const isUuid = (value) => typeof value === 'string' && UUID.test(value);
export const toNote = (row) => ({ id: row.id, title: row.title, body: row.content });

export function send(response, status, body) {
  response.setHeader('Cache-Control', 'no-store');
  return response.status(status).json(body);
}

// 서버가 검사한 토큰에서 나온 사용자만 돌려줍니다. 브라우저가 보낸 userId·role은 보지 않습니다.
export async function authenticate(request, response) {
  let rt;
  try { rt = runtime(); } catch { rt = null; }
  if (!rt) {
    console.error('notes: 서버 설정을 확인할 수 없습니다.');
    send(response, 500, { error: 'SERVER_NOT_CONFIGURED' });
    return null;
  }
  let identity = null;
  try { identity = await rt.verify(request.headers?.authorization); } catch { identity = null; }
  if (!identity) {
    send(response, 401, { error: 'UNAUTHORIZED' });
    return null;
  }
  return { supabase: rt.supabase, userId: identity.userId };
}

export function readFields(body, { requireAll }) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const out = {};
  for (const [key, max] of [['title', 200], ['body', 5000]]) {
    if (body[key] === undefined && !requireAll) continue;
    if (typeof body[key] !== 'string' || !body[key].trim() || body[key].length > max) return null;
    out[key] = body[key];
  }
  return out;
}

export default async function handler(request, response) {
  if (request.method !== 'GET' && request.method !== 'POST') {
    response.setHeader('Allow', 'GET, POST');
    return send(response, 405, { error: 'METHOD_NOT_ALLOWED' });
  }
  const auth = await authenticate(request, response);
  if (!auth) return undefined;
  try {
    if (request.method === 'GET') {
      const { data, error } = await auth.supabase.from(TABLE).select('id, title, content')
        .eq('owner_id', auth.userId).order('created_at', { ascending: true }).order('id', { ascending: true });
      if (error) throw error;
      return send(response, 200, data.map(toNote));
    }
    const fields = readFields(request.body, { requireAll: true });
    const given = request.body?.id;
    if (!fields || (given !== undefined && !isUuid(given))) return send(response, 400, { error: 'INVALID_NOTE' });
    const id = given ?? randomUUID();
    const { error } = await auth.supabase.from(TABLE)
      .insert({ id, owner_id: auth.userId, title: fields.title, content: fields.body });
    if (error) {
      if (error.code === '23505') return send(response, 409, { error: 'NOTE_EXISTS' });
      throw error;
    }
    return send(response, 201, { id });
  } catch (error) {
    console.error('notes: 요청을 처리하지 못했습니다.', error?.code ?? 'UNKNOWN');
    return send(response, 502, { error: 'NOTES_UNAVAILABLE' });
  }
}
