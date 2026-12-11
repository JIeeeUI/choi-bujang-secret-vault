import { authenticate, send } from './notes.js';

// 11단계: 기기 승인 상태. 승인 여부는 서버가 DB(aleph_defense_device_approvals)에서 정하고, 이 경로에는 승인 기능이 없습니다.
// GET: 검증된 로그인 사용자의 상태(none|pending|approved|revoked)만 돌려줍니다.
// POST: 승인 요청을 대기(pending)로 남깁니다. 이미 있는 행은 바꾸지 않아서 요청만으로 승인·복구되지 않습니다.
// 승인은 운영자가 DB에서 직접 합니다. 브라우저가 보낸 userId·role·승인 값은 읽지 않고, 기기 키나 토큰은 저장하지 않습니다.
const TABLE = 'aleph_defense_device_approvals';

export default async function handler(request, response) {
  if (request.method !== 'GET' && request.method !== 'POST') {
    response.setHeader('Allow', 'GET, POST');
    return send(response, 405, { error: 'METHOD_NOT_ALLOWED' });
  }
  const auth = await authenticate(request, response);
  if (!auth) return undefined;
  try {
    const read = () => auth.supabase.from(TABLE).select('status').eq('user_id', auth.userId).maybeSingle();
    let { data, error } = await read();
    if (error) throw error;
    if (!data && request.method === 'POST') {
      const insert = await auth.supabase.from(TABLE).upsert({ user_id: auth.userId, status: 'pending' },
        { onConflict: 'user_id', ignoreDuplicates: true });
      if (insert.error) throw insert.error;
      ({ data, error } = await read());
      if (error) throw error;
    }
    return send(response, 200, { status: data?.status ?? 'none', approved: data?.status === 'approved' });
  } catch (error) {
    console.error('device: 요청을 처리하지 못했습니다.', error?.code ?? 'UNKNOWN');
    return send(response, 502, { error: 'DEVICE_UNAVAILABLE' });
  }
}
