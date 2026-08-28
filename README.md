# shareschool

교사 전용 나눔·소모임 플랫폼 프로토타입. 이 브랜치는 PRD의 T1~T11(가입/승인,
RLS, 나눔 CRUD)까지 구현한 3인 프로토타입 비교용 슬라이스입니다. 학교
검색(카카오), 소모임, 학교정보, 내 설정 탭은 아직 없습니다.

## 시작하기

```bash
npm install
cp .env.local.example .env.local   # 값 채우기
npm run dev
```

`.env.local`에 필요한 값:

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
  — Supabase 프로젝트에서 발급.
- `KAKAO_REST_API_KEY` — 아직 코드에서 쓰이지 않음(T14+ 예정).

## 데이터베이스

`supabase/migrations/`에 SQL로 스키마를 관리합니다. Supabase CLI로 로컬
스택을 띄울 수 있는 환경이면:

```bash
npx supabase start
npx supabase db reset   # migrations + seed.sql 적용
```

이 환경(샌드박스)에서는 Docker Hub 이미지 pull이 조직 네트워크 정책에
막혀 있어 `supabase start`를 확인하지 못했습니다. 대신 `supabase/test-harness/`
아래 스크립트로 로컬 bare Postgres 위에서 마이그레이션과 RLS/트리거를
검증했습니다:

```bash
# postgresql 설치 후
psql -f supabase/test-harness/00_mock_auth.sql -d <db>
psql -f supabase/test-harness/00b_mock_storage.sql -d <db>
psql -f supabase/migrations/20260101000001_profiles_schools.sql -d <db>
psql -f supabase/migrations/20260101000002_category_check.sql -d <db>
psql -f supabase/migrations/20260101000003_share_schema.sql -d <db>
psql -f supabase/migrations/20260101000004_storage.sql -d <db>
psql -f supabase/test-harness/01_seed.sql -d <db>
psql -f supabase/test-harness/02_rls_smoke.sql -d <db>
psql -f supabase/test-harness/03_storage_smoke.sql -d <db>
```

`00_mock_auth.sql`/`00b_mock_storage.sql`은 실제 Supabase가 아니라 이
환경에서만 쓰는 `auth`/`storage` 스키마 스텁입니다 -- 실제 프로젝트에는
적용하지 마세요.

## 첫 관리자 만들기

가입 승인 화면 자체는 관리자 권한이 있어야 쓸 수 있으므로, 최초 관리자는
Supabase 대시보드(또는 서비스 롤 연결)에서 직접 만듭니다.

```sql
update profiles set role = 'admin', status = 'approved' where email = '...';
```
