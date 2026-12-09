import { createClient } from '@supabase/supabase-js';

// 2단계: 자료실 메모를 서버 함수가 읽어 줍니다. 키는 서버 환경변수에서만 읽고
// 응답·로그에 넣지 않습니다. 이 함수는 아직 로그인 없이 누구나 호출할 수 있습니다.
const TABLE = 'aleph_defense_notes';

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    console.error('notes: 서버 환경변수가 설정되지 않았습니다.');
    return response.status(500).json({ error: 'SERVER_NOT_CONFIGURED' });
  }
  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase
      .from(TABLE)
      .select('title, content')
      .order('id', { ascending: true });
    if (error) {
      console.error('notes: 자료를 읽지 못했습니다.', error.code ?? 'UNKNOWN');
      return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
    }
    return response.status(200).json({ notes: data });
  } catch {
    console.error('notes: 자료 요청 중 오류가 났습니다.');
    return response.status(502).json({ error: 'NOTES_UNAVAILABLE' });
  }
}
