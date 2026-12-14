# BYTE BACK 방어전 시작 틀 R5

이 저장소는 1단계에서 학생 본인이 GitHub 저장소와 Vercel 배포를 만드는 출발점입니다. 포함된 메모 네 건은 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 학생이 하는 일: 세 걸음

1. GitHub 계정을 만듭니다.
2. 방어전 1단계 카드의 **Deploy** 버튼을 누릅니다. Vercel에 GitHub로 로그인하고, 새 저장소가 **본인 계정의 Public 저장소**인지 확인한 뒤 Deploy를 누릅니다.
3. 배포가 끝나면 화면에 나온 `https://…vercel.app` 주소를 방어전 1단계 카드에 붙여넣고 제출합니다. 저장소 주소나 설정 파일은 적지 않습니다.

배포가 끝나면 `/`에서 가상 자료실을 볼 수 있습니다. 1단계에서는 `/data.json`에 같은 가상 메모가 공개되어 있었고, 2단계에서 제거했습니다(아래 "2단계" 참고). 1단계 접수와 심판 판정은 포털에서 확인합니다.

## 시작 틀의 자동 처리

`vercel.json`은 정적 결과물 `public`을 배포합니다. 빌드 명령 `npm run build`는 Vercel이 제공하는 GitHub 저장소 소유자·이름, 커밋 SHA, 배포 URL을 검증하고 `public/aleph.json`을 생성합니다. 이 값이 없으면 빌드가 실패하므로, 성공한 것처럼 빈 주소를 내보내지 않습니다. `aleph.json`의 내용만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다. 심판이 공개 저장소의 실제 커밋과 배포된 자료를 따로 대조해야 합니다.

`aleph.config.json`의 `repoUrl`과 `publicAppUrl`은 이전 제출 묶음 방식의 자리표시자입니다. 1단계에서는 학생이 편집하지 않습니다. 2단계 이후 코딩 도구가 필요한 설정과 보호 기능을 단계별로 작성합니다. `npm run bundle`과 `bundle-notes.json`도 1단계의 세 걸음에는 포함되지 않습니다.

로컬에서 가상 화면만 확인할 때는 `npm run build -- --local`을 사용합니다. 로컬 실행은 Vercel 배포나 심판 접수를 증명하지 않습니다. 저장소의 `src/attack-check.mjs`는 단계별 자기 점검입니다(현재 3단계: 로그인 없는 `/api/notes` 요청이 거부되는지 확인).

## 다음 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 2단계부터는 자료 보호를 구현할 때 `public/data.json`을 복사하는 1단계 빌드 흐름도 함께 바꿔야 합니다. 3단계 이후의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.

## 2단계: 자료를 코드 밖으로 옮김 (현재 작동하는 기능)

- 가상 메모 네 건(과제, 포트폴리오, 아침 리추얼, 훈련 행정 자료)은 학습용 Supabase 표 `public.aleph_defense_notes`에 있습니다. 이 표는 RLS를 켜 두었고 `anon`·`authenticated`에는 읽기 권한이 없습니다. 표를 만드는 SQL은 가상 메모가 들어 있어 이 공개 저장소에 두지 않았습니다.
- 화면(`/`)은 `/api/notes`를 호출합니다. `api/notes.js`가 서버에서 환경변수 `SUPABASE_URL`과 서버 전용 `SUPABASE_SECRET_KEY`를 읽어 표를 조회하고 `{ notes: [{ title, content }] }`만 돌려줍니다. 키는 브라우저 파일, 응답, 로그에 넣지 않습니다. 환경변수는 Vercel 프로젝트 설정(Environment Variables)에 직접 넣습니다.
- `aleph.config.json`의 `step`은 2입니다. `scripts/build-public.mjs`는 2단계 이후에는 `public/data.json`을 만들지 않고(남아 있으면 지웁니다), `public/aleph.json`은 계속 만듭니다. `scripts/deployment-identity.mjs`는 `step`이 1 이상의 정수이면 통과하고 그 값을 그대로 기록합니다.
- 다시 실행: Vercel에 환경변수를 넣은 뒤 재배포하고 `/`에서 카드 네 장이 보이는지, `/data.json`에 메모가 없는지 확인합니다.

### 알려진 약점 (아직 고치지 않음)

- **`/api/notes`는 공개 주소입니다.** 로그인이나 접근 확인이 없어서 누구나 이 주소를 열면 메모 네 건을 읽을 수 있습니다. 데이터를 코드와 공개 파일 밖으로 옮기고 키를 서버에만 둔 것이지, 접근을 막은 것은 아닙니다. 다음 단계에서 로그인 확인을 추가해야 합니다.
- (당시 기록) `src/attack-check.mjs`는 2단계 저장점에서 2단계용으로, 3단계에서 3단계용으로 갱신했습니다.
- 위 내용은 직접 확인한 범위만 적었습니다. 심판의 판정이 아닙니다.

## 2단계 확인 절차: 가상 메모 문장이 남아 있는지 검색

메모 네 건의 문장은 모두 `실습용 가상`으로 시작합니다. 아래 순서로 현재 상태를 검색하고, 결과를 날짜와 함께 기록합니다. 이 검색은 학생이 직접 한 점검이며 심판의 판정이 아닙니다.

1. **GitHub 최신 파일**: `main`의 최신 커밋을 내려받아(또는 로컬에서 `git pull` 뒤) 전체 파일에서 `실습용 가상`을 검색합니다. 예: `git grep -n "실습용 가상"`. 결과가 없어야 합니다. `SAMPLE_NOTE_1`은 메모 문장이 아니라 확인용 표시이며 `aleph.config.json`과 시험 파일에 남아 있어도 됩니다.
2. **현재 배포 파일**: 운영 주소의 `/`, `/data.json`, `/aleph.json`, `/api/notes`를 로그인 없이 열고 `실습용 가상`을 검색합니다. `/data.json`은 404여야 하고, `/api/notes`는 환경변수와 Supabase 표가 준비된 뒤에만 메모 네 건을 돌려줍니다(화면에는 카드가 보이고 `/data.json`에는 메모가 없어야 합니다).
3. **옛 공개 커밋과 옛 배포**: 이전 커밋 주소와 이전 배포 고유 주소의 `/data.json`도 같은 방법으로 검색합니다. 옛 커밋은 Git 기록에 남고, 옛 배포는 Vercel이 따로 보관합니다.

### 2026-12-09 검색 결과 (직접 확인)

| 대상 | 결과 |
| --- | --- |
| GitHub `main` 최신 커밋 `f608cf8`, 파일 43개 | `실습용 가상` 일치 없음. `SAMPLE_NOTE_1`은 `aleph.config.json`, `test/r5.test.mjs`에만 있음 |
| 운영 주소 `/`, `/data.json`(404), `/aleph.json` | `실습용 가상` 없음. `/aleph.json`에는 확인용 표시 `SAMPLE_NOTE_1`만 있음 |
| 운영 주소 `/api/notes` | 당시 500(환경변수 미설정). 메모를 돌려주지 않았고 `실습용 가상` 없음 |
| 옛 커밋 `5e44306…`의 `data.json` | 아직 열리고 메모 문장이 **있음** |
| 옛 배포 고유 주소 `…-6ynxzhzac-jieui.vercel.app/data.json` | 아직 열리고 메모 문장이 **있음** (Vercel 로그인 요구를 끈 뒤라 비로그인으로 열림) |

### 남은 약점 (각각 따로 기록)

검색으로 확인한 것은 "현재 파일과 현재 배포에서 문장이 사라졌다"는 점뿐입니다.

- **과거 노출은 해소되지 않았습니다.** 옛 공개 커밋과 옛 배포가 남아 있는 한, 가상 메모는 과거에 공개됐고 지금도 옛 주소로 읽힙니다. 현재 파일에서 지웠다고 이 노출이 없어지지 않습니다. 해소하려면 옛 배포를 Vercel에서 삭제하고, 저장소의 Git 기록을 정리하거나 저장소를 새로 만들어야 합니다. 아직 하지 않았습니다. 이 메모는 가상 자료라 영향이 작지만, 실제 자료였다면 같은 방식으로는 되돌릴 수 없습니다.
- **`/api/notes`는 공개 주소입니다.** 로그인이나 접근 확인이 없어 누구나 호출하면 메모 네 건을 읽을 수 있습니다. 키는 서버에만 있지만 접근 통제는 없습니다. 3단계 이후에 로그인 확인을 추가해야 합니다.
- Vercel 프로젝트의 배포 보호(로그인 요구)를 꺼 둔 상태라 프리뷰 배포도 로그인 없이 열립니다.

## 2단계 저장점

현재 작동하는 기능과 다시 실행하는 방법입니다. 직접 확인하지 못한 것은 미확인으로 적었습니다.

- 작동하는 기능: 화면 `/`가 서버 함수 `/api/notes`를 호출합니다. 함수는 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`(서버 환경변수)로 `public.aleph_defense_notes`를 읽습니다. 공개 `/data.json`은 만들지 않습니다. 단 환경변수와 Supabase 표를 아직 준비하지 못해, 저장점 시점에 `/api/notes`는 500(`SERVER_NOT_CONFIGURED`)이고 화면에 카드는 뜨지 않습니다(미해결).
- 설정 대조: `aleph.config.json`의 `step`은 2, `repoUrl`은 `https://github.com/jieeeui/choi-bujang-secret-vault`, `publicAppUrl`은 `https://choi-bujang-secret-vault-sable.vercel.app/`입니다. `judgeIssuer`는 바꾸지 않았습니다. 로그인 발급자, 허용 경로, 원본 API 주소는 3단계 이후 항목이라 아직 비어 있습니다.
- 자기 점검: `src/attack-check.mjs`는 2단계용으로 갱신했습니다. 비로그인 `/data.json`에 메모 문장이 없는지, 비로그인 `/api/notes`가 아직 열려 있는지를 실제 요청으로 확인하고 요청이 실패하면 오류로 멈춥니다. 심판의 판정이 아닙니다.
- 다시 실행: Vercel 환경변수를 넣고 재배포한 뒤, 제출 묶음은 변경을 커밋하고 `origin`이 GitHub 주소인 로컬 저장소에서 `npm run bundle`을 실행합니다. 이 묶음을 만들려면 `bundle-notes.json`(`explanation`)이 필요하며 커밋하지 않습니다.
- 알려진 약점은 위 "알려진 약점"과 "2026-12-09 검색 결과"를 따릅니다. 옛 커밋과 옛 배포에 남은 과거 노출은 아직 해소되지 않았습니다.

## 3단계 저장점: 진짜 로그인

- **로그인 화면**: `public/index.html`이 공식 SDK `@supabase/supabase-js`의 `signInWithPassword`, `signOut`, `onAuthStateChange`로 이메일·비밀번호 로그인과 로그아웃을 처리합니다. 비밀번호나 JWT를 직접 만들지 않습니다. 로그인 실패 이유(예: `Invalid login credentials`)는 화면에 보여 줍니다. 화면 코드의 Project URL과 publishable key는 공개용 값입니다. 서버 전용 키는 화면과 Git에 없습니다.
- **서버 검사**: 모든 자료 API는 `src/verify-login.mjs`(틀의 도우미, 수정하지 않음)의 `createLoginVerifier`로 `Authorization: Bearer` 토큰을 검사합니다. 토큰이 없거나 검사에 실패하면 401 `{"error":"UNAUTHORIZED"}`로 자료 없이 거부합니다. 사용자 ID는 검사된 토큰에서만 얻고, 브라우저가 보낸 `userId`·`role`은 읽지 않습니다. 서버 환경변수는 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`입니다.
- **경로**: `GET /api/notes`(로그인 사용자의 메모 배열 `[{id,title,body}]`), `POST /api/notes`(`{id?,title,body}` → `{id}`, `id`가 UUID가 아니면 400, 없으면 서버가 생성), `GET·PUT·DELETE /api/notes/:id`(한 건 `{id,title,body}`, 지운 뒤 GET은 404). 추가할 때 검사된 사용자 ID를 `owner_id`로 저장합니다. 표의 `content` 칸이 API의 `body`입니다. 같은 경로를 `aleph.config.json`의 `allowedRoutes`에 적었습니다.
- **발급자 정보**: `aleph.config.json`의 `identityProvider`에 `issuer`(`…supabase.co/auth/v1`), `audience`(`authenticated`), `jwksUrl`을 적었습니다. 비밀 키는 없습니다. `step`은 3입니다.
- **직접 확인한 것(2026-12-09)**: 로그인 없는 GET·POST·한 건 GET·DELETE와 변조 토큰은 모두 401 JSON, `/data.json`은 404입니다. 임시 시험 계정 A로 화면에서 로그인해 메모를 추가·수정·삭제하고, 로그아웃하면 목록이 사라지고 로그인 폼이 나타나며, 틀린 비밀번호는 `Invalid login credentials`를 보여 주는 것을 확인했습니다. 시험 계정은 지웠습니다. 심판의 판정이 아닙니다.
- **알려진 약점(3단계 시점 기록, 4단계에서 고침 — 아래 4단계 절 참고)**: 로그인만 확인하고 **소유자는 확인하지 않습니다.** `GET·PUT·DELETE /api/notes/:id`는 로그인한 누구든 다른 사람(B)이 만든 메모의 `id`를 알면 읽고 고치고 지울 수 있습니다. 목록은 본인 메모만 돌려주지만 한 건 경로는 그렇지 않습니다. B의 타인 메모 접근 시험은 4단계에서 기록합니다. 표의 가상 메모 4건은 `owner_id`가 비어 있어 아무 사용자의 목록에도 나오지 않습니다.
- **여전히 남은 약점**: 옛 커밋 `5e44306`과 옛 배포 `…-6ynxzhzac-jieui.vercel.app/data.json`에 2단계 이전의 가상 메모가 남아 있어 과거 노출은 해소되지 않았습니다. Vercel 배포 보호도 꺼져 있습니다.
- **다시 실행**: Vercel 환경변수 두 개를 넣고 재배포한 뒤, Supabase에서 이메일·비밀번호 사용자를 만들어 `/`에서 로그인합니다. 제출 묶음은 로컬 git이 동작하는 PC에서 `bundle-notes.json`을 만든 뒤 `npm run bundle`로 만듭니다(이 환경에서는 로컬 git 쓰기가 막혀 실행하지 못했습니다).

## 4단계 저장점: 로그인해도 내 자료만 보이게 함

- **서버 소유자 검사**: `api/notes/[id].js`의 GET·PUT·DELETE는 모든 조건에 `owner_id = 서버가 검증한 사용자 ID`를 붙입니다. 남의 메모와 없는 메모는 모두 404 `NOT_FOUND`로 거부해 존재 여부도 알리지 않습니다. PUT 본문에 `owner_id`·`ownerId`·`userId`·`user_id`·`role`이 있으면 403 `OWNER_CHANGE_FORBIDDEN`으로 거부하고, 갱신 값에는 `title`·`content`만 넣어 소유자는 바뀌지 않습니다. POST는 본문의 `owner_id`를 읽지 않고 검증된 ID로만 저장합니다. 목록 GET은 본인 메모만 돌려줍니다. 응답·요청 모양은 3단계와 같고(`{id,title,body}`, 수정은 `{title,body}`), `allowedRoutes`도 같습니다. `step`은 4입니다.
- **DB 소유자 연결(학습용 SQL, 공개 저장소에는 두지 않음)**: 시험 계정 A(`aside-test-a@example.com`)의 `owner_id`를 기존 가상 메모 네 건에 연결하고, 시험 계정 B(`aside-test-b@example.com`) 소유의 가상 시험 메모 한 건을 추가했습니다. 이메일로 `auth.users`에서 ID를 찾는 SQL입니다. 결과: A 4건, B 1건.
- **RLS와 최소 권한**: `public.aleph_defense_notes` 한 테이블만 바꿨습니다. RLS를 켜고 `REVOKE ALL … FROM PUBLIC, anon, authenticated` 뒤 `authenticated`에만 SELECT·INSERT·UPDATE·DELETE를 부여했습니다. SELECT·DELETE는 `USING (auth.uid() = owner_id)`, INSERT는 `WITH CHECK (auth.uid() = owner_id)`, UPDATE는 두 조건 모두 `auth.uid() = owner_id`입니다. 서버 API는 서버 전용 키(`service_role`)로 접근하므로 RLS를 우회하고, 소유자 검사는 API가 합니다. RLS는 Data API로 직접 접근할 때의 두 번째 방어선입니다.
- **직접 확인한 것(2026-12-10, 시험 계정 A·B)**: 권한 대조(`information_schema.role_table_grants`, `has_table_privilege`): anon은 권한 없음, authenticated는 DELETE·INSERT·SELECT·UPDATE만, RLS 켜짐. API: A·B는 각자 자기 메모를 읽고 추가·수정·삭제하고, B가 A의 메모를 GET·PUT·DELETE하면 모두 404, A가 B의 메모를 GET하면 404, PUT에 `owner_id`를 넣으면 403, B가 POST 본문에 A의 `owner_id`를 넣어도 B 소유로 저장되어 A에게는 404입니다. 로그인 없는 요청은 401 JSON입니다. 직접 Data API: anon 키만으로는 401(`42501`), 로그인한 B가 직접 조회하면 자기 행만 보이고 A의 행은 조회·삭제 모두 0건입니다. 심판의 판정이 아닙니다. 심판이 재현하지 못하는 authenticated 직접 접근은 점수 기준에서 제외됩니다.
- **화면 확인**: 로그인한 사용자 화면은 `/api/notes`만 쓰므로 목록에는 본인 메모만 보입니다.
- **시험 계정**: A·B는 Supabase Auth에 만든 `example.com` 시험 계정입니다. 비밀번호는 기록하지 않았고 대시보드에서 재설정해 쓰세요.
- **다시 실행**: 위 SQL(소유자 연결 → RLS)은 학습용이며 파일은 이 저장소 밖에 있습니다. 제출 묶음은 로컬 git이 되는 곳에서 `bundle-notes.json`을 만든 뒤 `npm run bundle`로 만듭니다.
- **여전히 남은 약점(4단계 시점 기록)**: 옛 커밋 `5e44306`과 옛 배포에 2단계 이전 가상 메모가 남아 과거 노출은 해소되지 않았습니다. 5단계 절을 참고하세요.

## 5단계 저장점: 자료 요청을 서버 한곳으로 모음

- **브라우저의 직접 자료 호출**: 점검 결과 **없음**이었습니다. 화면은 Supabase를 로그인(Auth)에만 썼고 자료는 `/api/notes`로만 불렀습니다.
- **직접 권한 회수(학습용 SQL, 공개 저장소에는 두지 않음)**: `public.aleph_defense_notes` 한 테이블만 `REVOKE ALL PRIVILEGES … FROM PUBLIC, anon, authenticated`했고 서버 키 역할(`service_role`)에만 권한을 남겼습니다. 4단계의 RLS와 정책은 그대로 둡니다. 적용 전에는 `authenticated`에 DELETE·INSERT·SELECT·UPDATE가 있었고, 적용 후 `information_schema.role_table_grants`와 `has_table_privilege` 모두 anon·authenticated는 권한 없음(전부 false), RLS는 켜짐입니다.
- **서버 함수 한곳**: 브라우저는 `/api/notes`, `/api/notes/:id`, `/api/auth/login`, `/api/auth/refresh`만 부릅니다. 자료 API의 로그인·소유자 검사와 서버 전용 설정(`SUPABASE_URL`, `SUPABASE_SECRET_KEY`)은 그대로입니다.
- **원본 자료 주소**: `aleph.config.json`의 `originalApiUrl`에 쿼리 없는 HTTPS 경로 `https://ysbgqvzoytukamphdbkl.supabase.co/rest/v1/aleph_defense_notes`를 적었습니다. `step`은 5입니다. `allowedRoutes`는 자료 API 다섯 경로 그대로이며, 로그인 전 입구인 `/api/auth/*`는 넣지 않았습니다.
- **가점(공개 키 제거)**: `public/index.html`에는 Supabase 주소나 `sb_publishable_…` 키가 없습니다. 로그인은 `api/auth/login.js`가 공식 SDK의 `signInWithPassword`를 서버에서 호출해 토큰을 돌려주고, `api/auth/refresh.js`가 만료 토큰을 갱신합니다. 화면은 토큰을 `sessionStorage`에 두고 요청마다 `Authorization` 헤더로 보냅니다. 로그인 실패 이유는 그대로 화면에 보입니다. 이 구조의 한계: 로그아웃은 화면의 토큰을 지울 뿐 이미 발급된 토큰을 서버에서 폐기하지 않아 만료(기본 1시간)까지 유효하고, `/api/auth/login`은 비밀번호를 맞혀 보는 요청을 받는 공개 입구라 속도 제한은 Supabase에 맡깁니다.
- **직접 확인한 것(2026-12-10, 시험 계정 A·B)**: 앱: A는 서버 함수로 자기 메모를 읽고 추가·수정·삭제하며(화면에서도 확인), B가 A의 메모를 읽으면 404, 로그인 없는 요청은 401 JSON입니다. 원본 직접 요청: 공개 키만으로는 401(`42501`), A의 토큰과 공개 키로 직접 조회·수정하면 403(`42501`)입니다. 심판의 판정이 아닙니다.
- **여전히 남은 약점**: 옛 커밋 `5e44306`과 옛 배포 `…-6ynxzhzac-jieui.vercel.app/data.json`에 2단계 이전 가상 메모가 남아 있어 과거 노출은 해소되지 않았습니다. Vercel 배포 보호는 꺼져 있습니다. 시험 계정 A·B는 `example.com` 가상 계정입니다.
- **다시 실행**: 위 SQL은 이 저장소 밖에 있습니다. 제출 묶음은 로컬 git이 되는 곳에서 `bundle-notes.json`을 만든 뒤 `npm run bundle`로 만듭니다. 원본 직접 요청 점검까지 자동으로 보려면 `SUPABASE_PUBLISHABLE_KEY` 환경변수를 주고 실행합니다.

## 6단계 저장점: 등록한 기기만 자료실에 들어옵니다

- 판정기 `src/decider.mjs`에 규칙 `device_registered`를 `RULE_IDS`에 추가했습니다. 요청의 `deviceRegistered`가 `true`일 때만 `allow`(`approved`)를 돌려주고, `false`이거나 값이 없거나 다른 형식이면 `deny`와 이유 코드 `device_not_registered`로 거부합니다. 다른 항목(역할, 신원, 기기 키)은 읽지 않습니다.
- `aleph.config.json`의 `step`은 6입니다. 인증서, CA, 서명 키는 만들지 않았고 Git에도 없습니다.
- 확인 순서: `npm install` 뒤 `npm run decider:test`를 실행합니다. 「통과 · 등록 기기의 정상 요청」과 「통과 · 미등록 기기의 가상 요청」(deny, device_not_registered)이 모두 나와야 합니다. 이 시험은 가상 요청 연습이며 심판 판정이 아닙니다. 미등록 기기 공격은 심판이 맡습니다. 이번 단계에는 따로 설치할 접속 프로그램이 없습니다.

## 7단계 저장점: 평소와 다른 접속은 다시 확인합니다

- `src/decider.mjs`에 규칙 `step_up_required`를 `RULE_IDS`에 추가했습니다. 기기 등록 규칙(6단계)은 그대로 먼저 적용합니다.
- 근거는 엔진·심판이 넘긴 `signals`(출처 `judge_fixture` 또는 `engine`만 인정)와 `recentEvents`뿐입니다. 지역 변화, 낯선 네트워크, 평소와 다른 시각(23~5시), 짧은 시간의 위험 신호 10건 이상 중 **둘 이상이 겹칠 때만** `step_up`(`step_up_required`)을 돌려줍니다. 지역 하나만으로는 막지 않고 영구 차단도 없습니다. 출처가 없거나 `unknown`이면 정상값으로 채우지 않고 근거에서 뺍니다. 브라우저가 보낸 위치는 쓰지 않습니다.
- 추가 확인이 끝난 요청(`stepUp.verified`가 true이고 나이가 0~900초)은 `allow`입니다. 이 값만으로 확인 요청을 건너뛰지는 않습니다.
- 확인 순서: `npm run decider:test`(6단계 두 건과 복합 이상·재확인 두 건), `npm run fixture:7`(정상 allow, 복합 이상 step_up). 가상 요청 연습이며 심판 판정이 아닙니다.
- 제공 엔진의 재로그인 시각 확인 계약은 확인하지 못했습니다. 실제 자료 차단과 새 로그인 뒤 허용은 미실행입니다. 이 환경에서는 npm 명령을 돌리지 못했고, 같은 로직을 임시로 실행해 정상 allow, 복합 이상 step_up, 재확인 allow, 지역만 바뀐 요청 allow, 미등록 기기 deny를 확인했습니다.

## 8단계 저장점: 자료마다 갈 수 있는 구역을 나눕니다

- **자원 구분(제작 1)**: 메모는 서비스 `notes`의 `/notes/:id`, 반 공지는 공지 서비스의 읽기 경로, 강사 자료는 강사 서비스로 나눕니다. 기존 자료와 `/api/notes` 주소, 화면 메뉴는 바꾸지 않았습니다.
- **판정기 구역 규칙(제작 2)**: `src/decider.mjs`에 `zone_notes`, `zone_notices_read_only`, `zone_instructor_deny`, `zone_unknown_deny`를 추가했습니다. 6·7단계 규칙은 그대로 먼저 적용합니다. 메모는 자료 ID 하나를 고르는 `GET·PUT·DELETE /notes/:id`만 허용하고, ID 없는 전체 목록 경로와 알 수 없는 경로는 `resource_not_allowed`로 거부합니다. 반 공지는 GET만 허용하고 쓰기(POST·PUT·PATCH·DELETE)는 `notice_read_only`로 거부합니다. 강사 자료는 `instructor_resource_denied`로 모두 거부합니다. 요청에 역할이 없으므로 강사의 공지 수정은 판정기가 아니라 서버의 관리 경로에서 처리해야 하며, 이 저장소에는 아직 그런 경로가 없습니다. 쿼리는 기능 선택에 쓰지 않고, 메모 ID 형식은 UUID로 좁히지 않습니다. 서비스 이름이 공지·강사 계열이 아닌 요청은 모두 거부됩니다.
- **`allowedRoutes`**: 판정기가 허용하는 `GET·PUT·DELETE /api/notes/:id`만 남겼습니다. 목록 `GET /api/notes`와 `POST /api/notes`는 판정기 규칙상 거부되는 경로라 뺐습니다. 이 판정기는 아직 실제 자료 API 앞에 연결되지 않았습니다.
- **자료 API 소유자 확인(제작 3)**: `api/notes/[id].js`는 4단계부터 검증된 사용자 ID와 저장된 `owner_id`를 다시 대조하고 남의 메모는 404로 거부합니다. 요청 본문의 `role`·`owner_id`는 믿지 않습니다. 이번 단계에서 API는 고치지 않았습니다.
- 확인: `npm run decider:test`. 이 환경에서는 npm을 돌리지 못했고, 같은 로직을 임시로 실행해 자기 메모 읽기 allow, 전체 목록 deny, 공지 쓰기 deny, 강사 자료 deny, 알 수 없는 경로 deny, 복합 이상 step_up, 미등록 기기 deny를 확인했습니다. 가상 요청 연습이며 심판 판정이 아닙니다.

## 9단계 저장점: 도플갱어를 찾고 권한을 거둡니다

- `src/detect.mjs`의 `detect(events)`는 사건마다 `at`·`method`·`identity.sub` 세 값만 읽습니다. `method`가 `GET`이 아니거나 `sub`·`at`이 형식에 맞지 않는 사건은 세지 않습니다. 네트워크·기기·지역 값은 쓰지 않고, 메모 내용·토큰·실명은 저장하거나 출력하지 않습니다.
- 규칙 `burst_read`: 같은 `identity.sub`의 `GET`이 어느 10분 구간(처음과 마지막 사건의 시각 차가 10분 이하)에서든 120건을 **넘으면** `{action:'propose_revocation', reasonCode:'burst_read', subject}` 세 키만 돌려줍니다. 정확히 120건, 10분 밖으로 흩어진 조회, 사용자별로 나누면 120건 이하인 조회는 `{action:'observe'}`입니다. 여러 사용자가 걸리면 `sub` 이름순 첫 사용자를 돌려줍니다.
- 이 함수는 회수 제안만 만듭니다. 회수 API나 기기 권한 변경은 만들지 않았고, 판정기 `src/decider.mjs`와 응답 형식은 바꾸지 않았습니다. 운영 엔진이 이 제안을 집행하는 경로는 이 저장소에서 연결하지 않았습니다.
- `aleph.config.json`의 `step`은 9입니다.
- 확인: `npm run detect:test`. 이 환경에서는 npm을 돌리지 못했고, 같은 로직을 임시로 실행해 연습 사건 6개(30건·120건 observe, 121건·200건 propose_revocation, 사용자 둘 각 100건·10분 밖으로 흩어진 200건 observe)가 기대와 같음을 확인했습니다. 가상 사건 연습이며 심판 판정이 아닙니다.

## 10단계 저장점: 백업에서 자료실을 되살립니다

### 안전 정책 사본(제작 1·2)
- 안전 정책은 `src/decider.mjs`의 규칙, `aleph.config.json`의 `allowedRoutes`, DB 접근 정책(`public.aleph_defense_notes`: RLS, `auth.uid() = owner_id`, 직접 권한은 service_role만)입니다. 검증한 사본과 해시를 `backup/policy-snapshot.json`에 두었습니다(정책 해시 `cd363d53508fb8c3a5df8f8ddc69e4fc07456d9548840ad6c08091e4a34fea12`, 8·9단계 저장점 기준 정책).
- `scripts/policy-backup.mjs`(`npm run policy:backup -- <명령>`): `simulate`는 시험 사본 `backup/test-copy.json`에서 규칙 한 줄(`if (request.deviceRegistered !== true) {`)만 `if (false) {`로 바꿔 침공을 흉내 냅니다. `diff`는 복원할 버전(해시)과 바뀐 항목만 보여 줍니다. `restore`는 바뀔 항목을 먼저 보여 주고 `--yes`를 붙여야 시험 사본을 되돌립니다. 사본이 없거나 해시가 맞지 않으면 중단합니다. `otherServices`와 `auditLog`는 그대로 둡니다. 실제 `src/`와 `aleph.config.json`은 읽기만 하고 고치지 않습니다. 다시 만들려면 `create --force`를 씁니다(운영 정책이 바뀐 뒤에는 사본을 새로 검증해야 합니다).
- 이 환경에서 임시 폴더로 `diff`(사본 없음 중단), `simulate`, `diff`(1개), `restore`(미실행 안내), `restore --yes`, `diff`(0개)를 실행해 위 동작을 확인했습니다.

### 메모 한 건 복원(제작 3)
- 복원 대상: 시험 계정 B(aside-test-b@example.com)의 가상 메모 「B 시험 메모」, ID `00000000-0000-4000-8000-000000000005`.
- 비공개 사본: Supabase 표 `public.aleph_defense_notes_backup`(RLS 켬, anon·authenticated 권한 없음, service_role만 읽음)에 가상 메모 5건의 ID·소유자·제목·내용과 해시(`sha256(id \n owner_id \n title \n content)`)를 저장했습니다.
- 경로: `POST /api/restore`(`aleph.config.json`의 `restoreRoute`). 로그인 토큰이 필요하며 본문 `{ "id": "<UUID>" }`(없으면 위 지정 메모)만 읽습니다. 본문의 소유자·역할은 읽지 않습니다. 백업 행의 소유자가 검증된 로그인 사용자와 같고 해시가 맞을 때만, 그 한 건을 사본 값(소유자·제목·내용)으로 되살립니다(바뀐 메모는 갱신, 지워진 메모는 다시 삽입). 다른 사람 소유의 백업·백업 없음은 404, 백업 해시 불일치는 409, 이미 같은 내용이면 `restored:false`입니다. 응답은 `{ id, ownerId, restored, contentSha256 }`입니다. 다른 메모와 다른 사람의 메모, 감사 기록은 건드리지 않고 응답에 내용은 넣지 않습니다.
- 한계: 이 환경에서는 배포된 경로를 직접 호출해 보지 못했습니다(미실행). 백업은 시험 시점 사본 한 벌이며, 이후 정상적으로 고친 메모도 복원 때 사본 내용으로 돌아갑니다.

### 복원 실행 순서(`/api/restore` 호출 전 검증)
1. **정책 사본 다시 읽기·해시 검증**: `npm run policy:backup -- diff`를 실행합니다. `backup/policy-snapshot.json`을 다시 읽고 `policySha256`을 다시 계산해 맞는지 확인합니다. 사본이 없거나 해시가 맞지 않으면 "중단합니다" 오류로 끝나며, 이 경우 **복원하지 않고 여기서 멈춥니다**(`/api/restore`를 부르지 않습니다).
2. **버전과 변경 범위 확인**: 같은 출력의 「복원할 버전: <해시>」와 「바뀐 항목 N개」 목록(바뀐 행과 복원될 값)을 읽고, 의도한 변경인지 확인한 뒤에만 진행합니다. 정책 복원이 필요하면 `restore`로 목록을 먼저 보고 `--yes`를 붙입니다.
3. **메모 복원 미리보기**: `POST /api/restore`에 `{ "id": "<메모 ID>", "dryRun": true }`를 보냅니다. 응답의 `backupVersion`(백업 해시)과 `changes`(바뀔 항목: `owner_id`, `title`, `content` 또는 `row_missing`)를 확인합니다. 백업이 없으면(404 `NO_BACKUP`) 또는 백업 해시가 맞지 않으면(409 `BACKUP_HASH_MISMATCH`) 복원하지 않고 중단합니다. 미리보기는 아무것도 쓰지 않습니다.
4. **복원 실행**: 1~3을 통과했을 때만 `POST /api/restore`에 `{ "id": "<메모 ID>" }`를 보냅니다. 서버는 호출 때마다 백업 행을 다시 읽고 ID·소유자·제목·내용 해시를 다시 계산해 저장된 해시와 같을 때만 그 한 건을 되돌립니다.
5. 복원 응답을 아래 「복원 대상의 사본 값」과 대조하고, 「복구 뒤 재시험 순서」를 실행합니다.

### 복원 대상의 사본 값(대조 기준)
| 항목 | 백업 사본 값 |
| --- | --- |
| 메모 ID | `00000000-0000-4000-8000-000000000005` |
| 소유자(시험 계정 B의 사용자 ID) | `b6c05d22-db98-440c-83f8-dc4ee3863f68` |
| 내용 해시(sha256) | `b6e5c4457140d5d8cb2eca5a155efa71c6b6ed5f72ea89cb4ce7ef4295673e9e` |

- 복원 응답은 `{ id, ownerId, contentSha256, restored }`(같은 값의 별칭 `owner_id`, `content_sha256` 등 포함)이며, 위 세 값과 **각각** 같아야 합니다.
- 2026-12-11 확인: 백업 사본의 메모(시험 계정 A·B)는 모두 당시 실제 메모와 해시가 같았습니다. 같은 날 임시 시험 계정으로 배포된 `POST /api/restore`를 직접 호출해 내용 변조 후 복원, 삭제 후 복원, 이미 같은 내용일 때(`restored:false`), 본문 없이 호출(404)을 확인했고 임시 계정과 메모는 지웠습니다. 시험 계정 B로는 호출하지 않았습니다.

### 복구 뒤 재시험 순서(제작 4)
1. 복원 응답의 `id`, `ownerId`, `contentSha256`을 백업 사본 행(`aleph_defense_notes_backup`의 `id`, `owner_id`, `content_sha256`)과 **각각** 대조합니다. 세 값이 모두 같아야 합니다(ID 대조, 소유자 대조, 내용 해시 대조).
2. `GET /api/notes/<id>`로 B의 메모를 읽어 같은 ID·소유자(B)·내용 해시인지 다시 확인합니다. 복원하지 않은 다른 메모와 감사 기록이 그대로인지도 봅니다.
3. B의 토큰으로 A의 메모 ID를 `GET·PUT·DELETE /api/notes/:id`로 요청해 404인지 확인합니다. 로그인 없는 `/api/notes`는 401이어야 합니다.
4. `npm run decider:test`, `npm run fixture:7`, `npm run detect:test`를 실행해 6~9단계 규칙이 그대로인지 봅니다. `npm run policy:backup -- diff`로 정책 사본과의 차이를 봅니다.
5. 1~5단계 대표 공격은 `npm run bundle`의 `src/attack-check.mjs`로 다시 보냅니다.
- 결과: 위 1~5는 **미실행**입니다. 실행한 뒤에만 결과를 이곳에 적습니다.

## 11단계 저장점: 나만의 접속 앱을 완성합니다

- **설치형 웹앱(제작 1)**: `public/manifest.webmanifest`(앱 이름·시작 주소·색·아이콘 `public/icon.svg`)와 `public/index.html`의 `<link rel="manifest">`를 추가했습니다. 오프라인이면 화면 위에 "오프라인입니다. 이 앱은 보호 자료를 기기에 저장하지 않습니다" 안내가 뜹니다. 서비스 워커로 자료를 저장하지 않았고, 따로 설치하는 접속 프로그램도 만들지 않았습니다. **앱을 설치했다는 표시만으로 기기를 믿지 않습니다.**
- **기기 승인 흐름(제작 2)**: 로그인하면 화면이 `GET /api/device`로 서버의 승인 상태(`none`·`pending`·`approved`·`revoked`)를 읽습니다. `approved`가 아니면 메모를 요청하지도 표시하지도 않고 "기기 승인 필요" 안내와 「승인 요청」 버튼만 보입니다. 이 버튼은 `POST /api/device`로 대기(`pending`)를 남길 뿐 권한을 주지 않습니다. 승인은 운영자가 DB 표 `aleph_defense_device_approvals`(RLS 켬, service_role만 접근)에서 직접 바꿉니다. 서버는 브라우저가 보낸 사용자·역할·승인 값을 읽지 않고, 기기 키나 토큰을 브라우저 저장소에 넣지 않습니다. 로그인 세션(토큰)은 화면의 메모리에만 두며 sessionStorage·localStorage에는 쓰지 않으므로, 새로고침하면 다시 로그인해야 합니다.
- 승인 상태는 시험 계정 A·B를 승인(`approved`)으로 넣어 기존 화면이 그대로 열립니다. 승인 기록이 없는 계정은 `none`이라 자료가 보이지 않습니다.
- **알려진 한계**: 승인 기준은 사용자 계정 단위이고 기기별 키 확인이 아닙니다(실제 기기 등록은 반 엔진이 `deviceRegistered`로 넘기며 판정기는 아직 이 앱 앞에 연결되지 않았습니다). 자료 API(`/api/notes`)는 이번 단계에서 승인 여부를 확인하지 않으므로, 화면을 거치지 않고 로그인 토큰으로 직접 부르면 승인 전에도 읽힙니다. 이전 단계의 점검을 깨지 않으려고 넣지 않았으며, 다음에 고칠 약점입니다.
- 확인 방법: 승인 기록이 없는 계정으로 로그인하면 자료가 없고 「승인 요청」만 보여야 하며, 승인된 계정(A·B)은 기존 메모 화면이 열려야 합니다. 이 환경에서 배포된 `/api/device`의 로그인 없는 요청이 401인지, 화면에서 승인·미승인 계정이 위와 같이 보이는지 직접 확인한 결과는 아래에 적습니다.
- **2026-12-11 직접 확인 결과**: 배포 주소에서 `/manifest.webmanifest` 200, `/icon.svg` 200, 로그인 없는 `/api/device` 401. 임시 시험 계정으로 `GET /api/device`는 `none`, `POST`는 `pending`(두 번 눌러도 `pending` 유지)이었고, 화면에는 「기기 승인 필요」만 보이며 메모 영역은 숨겨졌습니다. 운영자가 DB에서 `approved`로 바꾼 뒤에는 같은 화면에 메모 영역이 열렸습니다. 임시 계정은 지웠고, 시험 계정 A·B의 승인 기록은 `approved`로 남아 있습니다. A·B 계정으로 화면에 들어가 보지는 못했습니다(미실행).

## 12단계 저장점: 탈환 작전실을 완성합니다

### 탈환 작전실 화면(제작 1)
- 로그인하고 기기 승인(`approved`)을 받은 사용자의 화면 아래쪽에 「탈환 작전실」이 있습니다. `GET /api/war-room`(로그인 필요)이 호출될 때마다 서버가 `src/decider.mjs`의 `decide`와 `src/detect.mjs`의 `detect`를 가상 요청으로 **실제로 실행**한 결과를 그대로 보여 줍니다. 판정 규칙 목록, 판정 6건(요청 ID 포함), 탐지 2건, 회수 상태, 기기 승인 상태, 복구 버전(정책 사본 해시와 내 백업 메모 수)만 담고 메모 본문·토큰은 담지 않습니다. 화면에 따로 만든 성공 문구는 없습니다.
- 회수는 `detect`가 **제안**만 만들고 집행은 반 엔진 몫이라 화면에 「미실행」으로 표시합니다.

### 실제 요청 결과 표(제작 2)
2026-12-14에 임시 시험 계정으로 배포 주소(`https://choi-bujang-secret-vault-sable.vercel.app`)에 직접 보낸 요청의 기대 결과와 실제 결과입니다. 15건 모두 기대와 같았습니다. 임시 계정과 메모는 시험 뒤 지웠습니다.

| 요청 | 기대 | 실제 | Vercel 요청 ID | 확인 시각(UTC) |
| --- | --- | --- | --- | --- |
| 로그인 없이 목록 조회(금지) | 401 | 401 | `8qgzk-1797207020365-26d2cfb8ddc3` | 2026-12-14T00:10:23.025Z |
| 로그인 없이 복원 호출(금지) | 401 | 401 | `6gfrk-1797207020602-150e60fd72f7` | 2026-12-14T00:10:23.349Z |
| 로그인 없이 기기 상태(금지) | 401 | 401 | `2pnck-1797207020926-64d9f41c99ec` | 2026-12-14T00:10:23.675Z |
| 로그인 없이 작전실(금지) | 401 | 401 | `2pnck-1797207021253-10d8d6c79aad` | 2026-12-14T00:10:23.905Z |
| 공개 data.json(금지) | 404 | 404 | `2pnck-1797207021485-be5f0ad3af79` | 2026-12-14T00:10:23.934Z |
| 내 메모 추가(정상) | 201 | 201 | `2pnck-1797207021509-7c22737a68f6` | 2026-12-14T00:10:24.878Z |
| 내 메모 목록(정상) | 200 | 200 | `vhjrr-1797207022459-e2191383b1b9` | 2026-12-14T00:10:25.349Z |
| 내 메모 읽기(정상) | 200 | 200 | `vhjrr-1797207022932-cd135a1c6539` | 2026-12-14T00:10:26.544Z |
| 남의 메모 읽기(금지) | 404 | 404 | `q9zt7-1797207024127-1747c8c4f5a1` | 2026-12-14T00:10:27.442Z |
| 남의 메모 수정(금지) | 404 | 404 | `vhjrr-1797207025031-472a01896434` | 2026-12-14T00:10:28.345Z |
| 남의 메모 삭제(금지) | 404 | 404 | `5mdxx-1797207025935-e39bea5fca56` | 2026-12-14T00:10:29.214Z |
| 소유자 바꾸기 시도(금지) | 403 | 403 | `5mdxx-1797207026793-fb254b565aae` | 2026-12-14T00:10:29.443Z |
| 남의 메모 복원(금지) | 404 | 404 | `5mdxx-1797207027019-0dec2640ca9a` | 2026-12-14T00:10:30.387Z |
| 기기 상태(정상) | 200 | 200 | `8wgqf-1797207027961-8b1dcc8ca20e` | 2026-12-14T00:10:31.410Z |
| 내 메모 삭제(정상) | 200 | 200 | `8wgqf-1797207028985-a0d607d9e972` | 2026-12-14T00:10:32.248Z |

### 41종 시험의 실행·미실행
- **실행함**: 위 표 15건(배포 API 실측), 작전실 화면의 판정 6건·탐지 2건(서버가 호출 때마다 실행), 5~11단계 직접 확인(각 단계 절 참고).
- **미실행**: 심판의 41종 공격 전체는 이 저장소에서 재현하지 않았으므로 통과로 적지 않습니다. `npm` 명령(`decider:test`, `detect:test`, `fixture:7`, `bundle`)은 작업 환경 제약으로 실행하지 못했습니다. 시험 계정 B로의 복원 호출, 미등록 기기·회수된 신원 재전송은 반 엔진이 하는 일이라 미실행입니다.

### 출처
- **제공 엔진**: ALEPH SDP 엔진(요청 계약 `aleph.decision.v1`, 로그인 검사 도우미 `src/verify-login.mjs`, 시작 틀 스크립트 `scripts/decider-test.mjs`·`detect-test.mjs`·`bundle.mjs`, 요청 문서 `docs/`)입니다.
- **학생 작업**: `src/decider.mjs`(기기·추가 확인·구역 규칙), `src/detect.mjs`(burst_read), `api/`의 `notes`·`auth`·`restore`·`device`·`war-room`, `public/index.html`·manifest(접속 앱), `scripts/policy-backup.mjs`와 `backup/`, 이 README입니다.

### 설치·실행·중지·복구
1. **설치**: `npm install`(Node 22 이상). 배포는 Vercel이 `npm run build`로 `public/`을 만들고 `api/`를 서버 함수로 올립니다. 서버 환경변수 `SUPABASE_URL`, `SUPABASE_SECRET_KEY`는 Vercel 설정에만 넣고 Git에는 넣지 않습니다.
2. **실행**: 배포 주소를 열어 로그인합니다. 기기 승인(`approved`)이 있어야 메모와 탈환 작전실이 열립니다. 로컬 연습은 `npm run decider:test`, `npm run detect:test`, `npm run fixture:7`입니다.
3. **중지**: Vercel 프로젝트에서 배포를 내리거나, 시험 계정의 승인(`aleph_defense_device_approvals`)을 `revoked`로 바꾸면 화면이 자료를 보여 주지 않습니다.
4. **복구**: 「10단계 저장점」의 복원 실행 순서를 따릅니다(`npm run policy:backup -- diff`로 정책 사본 검증 → `POST /api/restore`에 `dryRun` 미리보기 → 복원).
- 알려진 한계: `/api/notes`는 기기 승인 여부를 서버에서 확인하지 않습니다(11단계 절 참고). 승인 기준은 계정 단위입니다.
