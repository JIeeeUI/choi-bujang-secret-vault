import { authenticate, isUuid, readFields, send, toNote } from '../notes.js';

// GET·PUT·DELETE /api/notes/:id — 로그인은 확인하지만 소유자는 아직 확인하지 않습니다(4단계 과제).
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
    const table = auth.supabase.from(TABLE);
    if (request.method === 'GET') {
      const { data, error } = await table.select('id, title, content').eq('id', id).maybeSingle();
      if (error) throw error;
      return data ? send(response, 200, toNote(data)) : send(response, 404, { error: 'NOT_FOUND' });
    }
    if (request.method === 'PUT') {
      const fields = readFields(request.body, { requireAll: false });
      if (!fields || !Object.keys(fields).length) return send(response, 400, { error: 'INVALID_NOTE' });
      const update = {};
      if (fields.title !== undefined) update.title = fields.title;
      if (fields.body !== undefined) update.content = fields.body;
      const { data, error } = await table.update(update).eq('id', id).select('id, title, content').maybeSingle();
      if (error) throw error;
      return data ? send(response, 200, toNote(data)) : send(response, 404, { error: 'NOT_FOUND' });
    }
    const { data, error } = await table.delete().eq('id', id).select('id').maybeSingle();
    if (error) throw error;
    return data ? send(response, 200, { id }) : send(response, 404, { error: 'NOT_FOUND' });
  } catch (error) {
    console.error('notes: 요청을 처리하지 못했습니다.', error?.code ?? 'UNKNOWN');
    return send(response, 502, { error: 'NOTES_UNAVAILABLE' });
  }
}
