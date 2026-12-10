import { authenticate, isUuid, readFields, send, toNote } from '../notes.js';

// GET·PUT·DELETE /api/notes/:id — 4단계: 서버가 검증한 사용자 ID와 DB의 owner_id를 비교합니다.
// URL·본문의 owner_id는 믿지 않습니다. 남의 메모와 없는 메모는 같은 404로 거부해 존재 여부도 알리지 않습니다.
const TABLE = 'aleph_defense_notes';

export default async function handler(request, response) {
  if (!['GET', 'PUT', 'DELETE'].includes(request.method)) {
    response.setHeader('Allow', 'GET, PUT, DELETE');
    return send(response, 405, { error: 'METHOD_NOT_ALLOWED' });
  }
  const auth = await authenticate(request, response);
  if (!auth) return undefined;
  const id = request.query?.id;
  if (!isUuid(id)) return send(response, 404, { error: 'NOT_FOUND' });
  try {
    // 모든 조회·수정·삭제 조건에 owner_id = 검증된 사용자 ID를 붙입니다.
    const own = () => auth.supabase.from(TABLE);
    if (request.method === 'GET') {
      const { data, error } = await own().select('id, title, content')
        .eq('id', id).eq('owner_id', auth.userId).maybeSingle();
      if (error) throw error;
      return data ? send(response, 200, toNote(data)) : send(response, 404, { error: 'NOT_FOUND' });
    }
    if (request.method === 'PUT') {
      const body = request.body;
      if (body && typeof body === 'object' && !Array.isArray(body)
          && ['owner_id', 'ownerId', 'userId', 'user_id', 'role'].some((key) => key in body)) {
        return send(response, 403, { error: 'OWNER_CHANGE_FORBIDDEN' });
      }
      const fields = readFields(body, { requireAll: false });
      if (!fields || !Object.keys(fields).length) return send(response, 400, { error: 'INVALID_NOTE' });
      // owner_id는 갱신 값에 넣지 않으므로 새 행의 소유자도 기존과 같은 본인입니다.
      const update = {};
      if (fields.title !== undefined) update.title = fields.title;
      if (fields.body !== undefined) update.content = fields.body;
      const { data, error } = await own().update(update)
        .eq('id', id).eq('owner_id', auth.userId).select('id, title, content, owner_id').maybeSingle();
      if (error) throw error;
      if (!data || data.owner_id !== auth.userId) return send(response, 404, { error: 'NOT_FOUND' });
      return send(response, 200, toNote(data));
    }
    const { data, error } = await own().delete()
      .eq('id', id).eq('owner_id', auth.userId).select('id').maybeSingle();
    if (error) throw error;
    return data ? send(response, 200, { id }) : send(response, 404, { error: 'NOT_FOUND' });
  } catch (error) {
    console.error('notes: 요청을 처리하지 못했습니다.', error?.code ?? 'UNKNOWN');
    return send(response, 502, { error: 'NOTES_UNAVAILABLE' });
  }
}
