# 0002. 웹사이트를 Cloudflare Worker로 옮기고 저장소를 분리

- 날짜: 2026-12-01 (2026-12-04에 기록)
- 상태: 채택됨
- 이슈: #3

## 배경

- 웹사이트는 Overwolf 앱 저장소의 `index.html`을 Vercel이 그대로 서빙하고 있어서, 웹만 고치거나 배포할 수 없었습니다. 웹에 맞는 SEO 요소와 디자인을 넣으려면 앱 빌드도 함께 건드려야 했습니다.
- Vercel `apex-trace` 프로젝트의 `main` 브랜치는 Overwolf QA 제출본에 연결되어 있어서 바꾸면 안 됐습니다.
- `sinizlab.com`의 다른 사이트(허브, SyncGrid)는 이미 Cloudflare Worker로 운영하고 있었습니다.

## 결정

- 웹사이트를 Cloudflare Worker `apextrace-web`으로 서빙하고, `apextrace.sinizlab.com`을 이 Worker에 연결합니다. Vercel 프로젝트는 지우지 않고 도메인 연결만 뗍니다.
- 웹과 API를 별도 저장소로 나눕니다.
  - `ApexTrace-web`(공개): 웹 화면과 정적 자산. 서버 비밀 값이 없습니다.
  - `ApexTrace-api`(비공개): `trace-proxy-server`에서 옮긴 API. Worker `apextrace-api`로 배포하고 공개 주소를 두지 않습니다.
- 웹 Worker는 `/api/*`를 서비스 바인딩으로 API Worker에 넘깁니다. 웹 페이지와 API가 같은 도메인이라 CORS가 필요 없습니다.
- API 핸들러는 Vercel의 `req`/`res`를 흉내 내는 어댑터로 감싸서, 로직을 고치지 않고 옮깁니다. 관리자 API와 keep-alive cron은 Vercel에 남깁니다.

## 결과

- 웹은 `main`에 push하면 GitHub Actions로 자동 배포됩니다. 앱 빌드와 서로 영향을 주지 않습니다.
- 공개 저장소에 있는 키는 브라우저에 그대로 내려가는 Supabase anon 키 하나뿐입니다.
- API를 바꾸려면 다른 저장소(`ApexTrace-api`)에서 작업해야 합니다. 웹과 API의 응답 형식을 함께 바꿀 때는 두 저장소를 맞춰 배포해야 합니다.
- UI 코드는 앱의 `src/web`을 복사해서 시작했기 때문에, 이후 앱의 공통 컴포넌트 변경이 웹에 자동으로 따라오지 않습니다.
