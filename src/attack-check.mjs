// The student changes this check as each stage adds an attack to the same app.
// Never return tokens, private keys, real names, or note bodies.
const MEMO_PHRASE = '실습용 가상';

function appUrl(config) {
  let app;
  try {
    app = new URL(config.publicAppUrl);
  } catch {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (app.protocol !== 'https:' || app.username || app.password || app.search || app.hash
      || app.pathname !== '/' || app.hostname.endsWith('.example')) {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  return app;
}

async function request(app, path) {
  try {
    const response = await fetch(new URL(path, app), {
      redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { Accept: 'application/json' },
    });
    return { status: response.status, text: await response.text() };
  } catch {
    return { status: 0, text: '' };
  }
}

export async function runAttackChecks(config) {
  if (!Number.isInteger(config.step) || config.step < 1 || config.step > 12) {
    throw new Error('이 단계의 공격 점검을 src/attack-check.mjs에 구현해 주세요.');
  }
  const app = appUrl(config);
  if (config.step === 1) {
    if (typeof config.sampleMarker !== 'string' || !config.sampleMarker) throw new Error('가상 메모의 확인 표시를 넣어 주세요.');
    const { status, text } = await request(app, '/data.json');
    let visible = false;
    try {
      const data = JSON.parse(text);
      visible = data?.sampleMarker === config.sampleMarker && Array.isArray(data.notes) && data.notes.length > 0;
    } catch {
      // A non-JSON response is a failed check, not a successful deployment.
    }
    return [{ attackId: 'anonymous_note_read', expected: '비로그인 화면에서 가상 메모를 확인',
      observed: visible ? '비로그인 요청에서 공개 가상 메모 확인 표시가 보임' : `비로그인 요청에서 확인 표시가 보이지 않음 (HTTP ${status})` }];
  }
  if (config.step >= 3) {
    // 3~4단계(비로그인 요청만 점검. A/B 교차 시험은 로그인 계정이 필요해 별도로 기록): 로그인 없는 요청은 자료 없이 401/403과 JSON 오류로 거부되어야 한다.
    const list = await request(app, '/api/notes');
    if (list.status === 0) throw new Error('배포 주소에 요청을 보내지 못했습니다. 네트워크를 확인하고 다시 실행해 주세요. 실행하지 못한 점검은 통과로 기록하지 않습니다.');
    let jsonError = false;
    try { jsonError = typeof JSON.parse(list.text)?.error === 'string'; } catch { /* JSON이 아님 */ }
    const leaked = list.text.includes(MEMO_PHRASE);
    const checks = [];
    if (config.step >= 5) {
      // 원본 자료 주소를 공개 키로 직접 불러도 메모가 없어야 한다. 공개 키는 환경변수 SUPABASE_PUBLISHABLE_KEY로만 받는다(파일에 넣지 않음).
      const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY;
      if (typeof config.originalApiUrl === 'string' && publicKey) {
        let direct = { status: 0, text: '' };
        try {
          const origin = await fetch(new URL(config.originalApiUrl + '?select=id,title'), {
            redirect: 'error', signal: AbortSignal.timeout(10000), headers: { apikey: publicKey } });
          direct = { status: origin.status, text: await origin.text() };
        } catch { /* 실패한 점검은 통과로 적지 않는다 */ }
        if (direct.status === 0) throw new Error('원본 자료 주소에 요청을 보내지 못했습니다. 실행하지 못한 점검은 통과로 기록하지 않습니다.');
        checks.push({ attackId: 'direct_original_api_anon_read',
          expected: '공개 키로 원본 자료 주소를 직접 요청해도 메모가 없음',
          observed: `공개 키 직접 요청 HTTP ${direct.status}, 메모 문장 ${direct.text.includes(MEMO_PHRASE) ? '보임' : '안 보임'}` });
      }
    }
    if (config.step >= 10 && typeof config.restoreRoute === 'string' && config.restoreRoute.startsWith('POST /')) {
      // 10단계: 로그인 없는 복원 요청은 복원 없이 거부되어야 한다. 로그인한 복원 확인은 시험 계정이 필요해 별도로 기록한다(미실행).
      let restore = { status: 0, text: '' };
      try {
        const res = await fetch(new URL(config.restoreRoute.slice(5), app), { method: 'POST', redirect: 'error',
          signal: AbortSignal.timeout(10000), headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: '{}' });
        restore = { status: res.status, text: await res.text() };
      } catch { /* 실패한 점검은 통과로 적지 않는다 */ }
      if (restore.status === 0) throw new Error('복원 경로에 요청을 보내지 못했습니다. 실행하지 못한 점검은 통과로 기록하지 않습니다.');
      checks.push({ attackId: 'anonymous_restore_rejected',
        expected: '로그인 없는 복원 요청은 401 또는 403으로 거부됨',
        observed: `로그인 없는 복원 요청 HTTP ${restore.status}` });
    }
    return [...checks, { attackId: 'anonymous_notes_list_rejected',
      expected: '로그인 없는 /api/notes 요청은 401 또는 403과 JSON 오류로 거부됨',
      observed: `로그인 없는 /api/notes 요청 HTTP ${list.status}, JSON 오류 ${jsonError ? '있음' : '없음'}, 메모 문장 ${leaked ? '보임' : '안 보임'}` }];
  }
  // 2단계: 공개 data.json에는 메모가 없어야 하고, 공개 API는 아직 열려 있다.
  const data = await request(app, '/data.json');
  const notes = await request(app, '/api/notes');
  let apiNotes = 0;
  try {
    const body = JSON.parse(notes.text);
    if (Array.isArray(body?.notes)) apiNotes = body.notes.length;
  } catch {
    // Not JSON: counted as zero notes.
  }
  if (data.status === 0 || notes.status === 0) {
    throw new Error('배포 주소에 요청을 보내지 못했습니다. 네트워크를 확인하고 다시 실행해 주세요. 실행하지 못한 점검은 통과로 기록하지 않습니다.');
  }
  const dataLeak = data.text.includes(MEMO_PHRASE);
  return [
    { attackId: 'public_data_json_has_no_notes',
      expected: '비로그인 /data.json에 가상 메모 문장이 없음',
      observed: dataLeak ? `비로그인 /data.json에서 메모 문장이 보임 (HTTP ${data.status})`
        : `비로그인 /data.json에서 메모 문장이 보이지 않음 (HTTP ${data.status})` },
    { attackId: 'anonymous_api_notes_read',
      expected: '비로그인 /api/notes 요청은 아직 막혀 있지 않음(알려진 약점)',
      observed: `비로그인 /api/notes 요청 HTTP ${notes.status}, 읽힌 메모 ${apiNotes}건` },
  ];
}
