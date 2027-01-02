# Changelog

0.2.0부터의 항목은 release-please가 커밋 메시지로 작성합니다. 자세한 내용은 `docs/releasing.md`를 참고하세요.

## [0.1.1](https://github.com/sjbong0904/ApexTrace-web/compare/v0.1.0...v0.1.1) (2027-01-02)


### 새 기능

* 개인정보처리방침과 이용약관, EA 비제휴 고지 추가 ([#36](https://github.com/sjbong0904/ApexTrace-web/issues/36)) ([ef085c9](https://github.com/sjbong0904/ApexTrace-web/commit/ef085c90405a466e885fbb3bd72d6d8a37dc50aa))
* 메인페이지에 강조색 검색 버튼 추가와 스타일 정리 ([7bd5b27](https://github.com/sjbong0904/ApexTrace-web/commit/7bd5b27f71c59cd9daed9f6d153b4deb90311f06))
* 메인페이지에 강조색 검색 버튼 추가와 스타일 정리 ([dce80a3](https://github.com/sjbong0904/ApexTrace-web/commit/dce80a3201c025d22ebfcea6b79169060005378c)), closes [#19](https://github.com/sjbong0904/ApexTrace-web/issues/19)
* 메인페이지에 강조색 검색 버튼 추가와 스타일 정리 ([#20](https://github.com/sjbong0904/ApexTrace-web/issues/20)) ([7bd5b27](https://github.com/sjbong0904/ApexTrace-web/commit/7bd5b27f71c59cd9daed9f6d153b4deb90311f06))
* 모든 데이터를 API v2로 받고 Supabase 제거 ([#24](https://github.com/sjbong0904/ApexTrace-web/issues/24)) ([36af302](https://github.com/sjbong0904/ApexTrace-web/commit/36af3025fbf748f1d8bea3212c029d08376dc832)), closes [#16](https://github.com/sjbong0904/ApexTrace-web/issues/16)
* 번역이 빠진 웹 전용 문구 추가 ([#37](https://github.com/sjbong0904/ApexTrace-web/issues/37)) ([51b8feb](https://github.com/sjbong0904/ApexTrace-web/commit/51b8feb88d4bb6948bee86096e4c983cbb1afa30)), closes [#15](https://github.com/sjbong0904/ApexTrace-web/issues/15)
* 새 로고 적용과 헤더 워드마크 ([#26](https://github.com/sjbong0904/ApexTrace-web/issues/26)) ([888b774](https://github.com/sjbong0904/ApexTrace-web/commit/888b77471c62596f0579c615cef89c27c6d93050))
* 앱 디자인 적용과 프리미엄 기능 잠금 안내 ([#34](https://github.com/sjbong0904/ApexTrace-web/issues/34)) ([7c222d1](https://github.com/sjbong0904/ApexTrace-web/commit/7c222d1c417fe94469520345cf339e740990dd99)), closes [#33](https://github.com/sjbong0904/ApexTrace-web/issues/33) [#29](https://github.com/sjbong0904/ApexTrace-web/issues/29)
* 이름 규칙 통일, 이미지를 R2에서 불러오기 ([4b3c3bb](https://github.com/sjbong0904/ApexTrace-web/commit/4b3c3bbde336cda2fc5ff29fd43f688e621f66b3))
* 이름 규칙 통일, 이미지를 R2에서 불러오기 ([09b0bb8](https://github.com/sjbong0904/ApexTrace-web/commit/09b0bb8f32cad246646e669222a95c87574d64c5)), closes [#16](https://github.com/sjbong0904/ApexTrace-web/issues/16)
* 이름 규칙 통일, 이미지를 R2에서 불러오기 ([#22](https://github.com/sjbong0904/ApexTrace-web/issues/22)) ([4b3c3bb](https://github.com/sjbong0904/ApexTrace-web/commit/4b3c3bbde336cda2fc5ff29fd43f688e621f66b3))


### 버그 수정

* 'Unknown.' 같은 표기도 이름 없음으로 처리 ([1068a6e](https://github.com/sjbong0904/ApexTrace-web/commit/1068a6eb24baa4d16ebdc90f386aa6679e630448)), closes [#16](https://github.com/sjbong0904/ApexTrace-web/issues/16)
* 개인정보처리방침에 같은 매치의 다른 플레이어에게 남는 정보 명시 ([#38](https://github.com/sjbong0904/ApexTrace-web/issues/38)) ([d432684](https://github.com/sjbong0904/ApexTrace-web/commit/d4326840eb62bd218a80bc34a9aeff8dcfade40d)), closes [#35](https://github.com/sjbong0904/ApexTrace-web/issues/35)
* 개인정보처리방침에 삭제와 차단 처리 기록 추가 ([#40](https://github.com/sjbong0904/ApexTrace-web/issues/40)) ([dddc7a4](https://github.com/sjbong0904/ApexTrace-web/commit/dddc7a4f5010e6780f246c5f8abf324cd7dd6e8a)), closes [#39](https://github.com/sjbong0904/ApexTrace-web/issues/39)
* 개인정보처리방침에 프리미엄 중단 처리 추가 ([#43](https://github.com/sjbong0904/ApexTrace-web/issues/43)) ([2352264](https://github.com/sjbong0904/ApexTrace-web/commit/23522641fefce25b0e78503757022a5a22af2b90))
* 탭 제목의 구분 기호를 세로선으로 변경 ([#27](https://github.com/sjbong0904/ApexTrace-web/issues/27)) ([9e2c5b4](https://github.com/sjbong0904/ApexTrace-web/commit/9e2c5b46c17c4a7c8029e938a95371c58384df43))

## 0.1.0 (2026-12-03)

https://apextrace.sinizlab.com 첫 공개 버전입니다.

- 검색 중심의 홈 화면, 매치 목록과 매치 상세를 보여 주는 플레이어 화면
- 해시 라우트를 쓰는 공통 사이트 내비게이션 (검색, 티어표, 앱 다운로드)
- 프로필 카드를 세로로 쌓는 휴대폰 레이아웃
- 그래파이트 색상 테마, 앱 글꼴, 파비콘
- 압축된 images-v2 버킷에서 WebP 이미지 제공
