import { createClient } from '@supabase/supabase-js';

// 5단계 가점: 화면에 Supabase 공개 키를 두지 않기 위해 이메일·비밀번호 로그인을 서버 함수가 대신 합니다.
// 공식 SDK의 signInWithPassword를 서버에서 호출할 뿐, 비밀번호나 JWT를 직접 만들지 않습니다.
// 비밀번호와 키는 응답·로그에 넣지 않습니다. 이 경로는 로그인 전 요청을 받는 입구라 토큰 검사 대상이 아닙니다.
export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' });
  }
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    console.error('auth/login: 서버 환경변수가 설정되지 않았습니다.');
    return response.status(500).json({ error: 'SERVER_NOT_CONFIGURED' });
  }
  const { email, password } = request.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password
      || email.length > 320 || password.length > 256) {
    return response.status(400).json({ error: '이메일과 비밀번호를 입력해 주세요.' });
  }
  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error || !data?.session) {
      return response.status(401).json({ error: error?.message || 'LOGIN_FAILED' });
    }
    const { access_token, refresh_token, expires_at } = data.session;
    return response.status(200).json({ access_token, refresh_token, expires_at, email: data.user?.email ?? null });
  } catch {
    console.error('auth/login: 로그인 요청을 처리하지 못했습니다.');
    return response.status(502).json({ error: 'AUTH_UNAVAILABLE' });
  }
}
