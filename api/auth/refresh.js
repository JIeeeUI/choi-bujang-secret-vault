import { createClient } from '@supabase/supabase-js';

// 5단계 가점: 화면이 만료된 로그인 토큰을 새로 받는 서버 함수입니다. 키는 서버 환경변수에서만 읽습니다.
export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    console.error('auth/refresh: 서버 환경변수가 설정되지 않았습니다.');
    return response.status(500).json({ error: 'SERVER_NOT_CONFIGURED' });
  }
  const refreshToken = request.body?.refresh_token;
  if (typeof refreshToken !== 'string' || !refreshToken || refreshToken.length > 512) {
    return response.status(400).json({ error: 'INVALID_REQUEST' });
  }
  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await supabase.auth.refreshSession({ refresh_token: refreshToken });
    if (error || !data?.session) return response.status(401).json({ error: 'UNAUTHORIZED' });
    const { access_token, refresh_token, expires_at } = data.session;
    return response.status(200).json({ access_token, refresh_token, expires_at, email: data.user?.email ?? null });
  } catch {
    console.error('auth/refresh: 요청을 처리하지 못했습니다.');
    return response.status(502).json({ error: 'AUTH_UNAVAILABLE' });
  }
}
