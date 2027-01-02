# ApexTrace web

https://apextrace.sinizlab.com 웹사이트입니다. ApexTrace 데스크톱 앱이 기록한 Apex Legends 플레이어의 매치를 조회할 수 있습니다.

빌드한 React 사이트를 Cloudflare Worker(`apextrace-web`)가 서빙합니다. `/api/*` 요청은 서비스 바인딩을 통해 별도의 `apextrace-api` Worker로 전달됩니다. 이 Worker는 프리미엄 구독을 위한 Overwolf 로그인과 결제 연결(`/premium/*`)도 처리합니다([결정 0009](docs/decisions/0009-web-premium-checkout.md)).

화면은 앱의 무료 화면을 기준으로 하며, 앱의 컴포넌트를 복사해서 웹에 맞게 고칩니다. 리플레이와 세부 통계는 웹에서 잠겨 있고 앱에서 이용할 수 있다고 안내합니다([결정 0008](docs/decisions/0008-follow-app-design.md)).

## 개발

```
npm install
npm run dev        # Vite 개발 서버 (/api는 운영 사이트로 전달, 환경 변수 API_TARGET으로 변경)
npm run preview    # 빌드한 뒤 wrangler로 Worker를 로컬에서 실행
npm run lint
npm test           # Worker 테스트 (node --test)
npm run build
node scripts/build-fonts.mjs   # Pretendard 패키지를 갱신한 뒤 src/fonts.css를 다시 생성
```

## 배포

`main`에 push하면 GitHub Actions(`.github/workflows/deploy.yml`)가 빌드하고 배포합니다. 풀 리퀘스트에서는 빌드만 합니다.

워크플로가 사용하는 저장소 시크릿은 다음과 같습니다.

| 시크릿 | 내용 |
|---|---|
| `CLOUDFLARE_API_TOKEN` | 계정의 Workers Scripts 편집 권한이 있는 API 토큰 |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare 계정 ID |

웹 결제(앱에서 쓰는 프리미엄을 웹에서 판매)는 Worker 시크릿 `OVERWOLF_CLIENT_ID`, `OVERWOLF_CLIENT_SECRET`, `SESSION_SECRET`과 `wrangler.jsonc`의 `WEB_CHECKOUT`이 모두 준비되어야 켜집니다. 켜는 방법은 [`docs/web-premium.md`](docs/web-premium.md)에 있습니다.

매치와 플레이어 데이터는 모두 같은 출처의 `/api/v2`로 받습니다. 저장소와 브라우저 번들에 키가 없습니다.

## 기획과 릴리스

작업은 GitHub 이슈로 관리하고, 버전마다 마일스톤 하나로 묶습니다. 버전 번호, `CHANGELOG.md`, GitHub Release는 release-please가 만들기 때문에 커밋 제목은 `feat:`, `fix:`, `docs:` 같은 접두어로 시작합니다. 자세한 내용은 [`docs/`](docs/README.md), 특히 [`docs/releasing.md`](docs/releasing.md)를 참고하세요.

## 구조

| 경로 | 역할 |
|---|---|
| `index.html` | 페이지 뼈대, SEO 태그 |
| `src/web/main.web.tsx` | 진입점, `SimpleWebApp`을 렌더링 |
| `src/api/`, `src/storage/` | API v2 클라이언트와 IndexedDB 저장소 ([결정 0006](docs/decisions/0006-api-v2-and-local-store.md)) |
| `src/` | 앱에서 가져온 컴포넌트, 테마, 유틸리티 |
| `src/fonts.css` | `scripts/build-fonts.mjs`가 생성한 글꼴 정의. 직접 고치지 않습니다. |
| `public/` | robots.txt, sitemap.xml, 파비콘, 브랜드 마크 |
| `worker/index.js` | Worker: 정적 자산 서빙과 `/api/*` 전달 |
| `worker/premium.js` | Overwolf 로그인, 프리미엄 가격과 결제 연결 |
| `test/` | Worker 테스트 |
| `design-system/` | 리디자인용 디자인 미리보기 |
