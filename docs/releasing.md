# 릴리스

버전은 [유의적 버전(SemVer)](https://semver.org/lang/ko/) 규칙에 따라 `MAJOR.MINOR.PATCH`로 표기합니다. 버전이 `0.x`인 동안에는 minor 버전을 올릴 때도 무엇이든 바뀔 수 있습니다.

## 커밋 메시지

릴리스 노트는 `main`에 있는 커밋 제목으로 만들어지므로, 커밋 제목은 유형 접두어로 시작합니다. 접두어 뒤의 설명은 한국어로 씁니다.

| 접두어 | 의미 | 버전 변화 |
|---|---|---|
| `feat:` | 사용자에게 보이는 새 기능 | minor (`0.x`인 동안은 patch) |
| `fix:` | 버그 수정 | patch |
| `feat!:` 또는 `BREAKING CHANGE:` 푸터 | 호환되지 않는 변경 | major (`0.x`인 동안은 minor) |
| `docs:`, `chore:`, `refactor:`, `style:`, `test:`, `ci:` | 사용자에게 보이는 변화 없음 | 없음 |

예: `feat: 매치 목록에 순위 타일 표시`

## 릴리스 과정

1. `main`에 push할 때마다 `.github/workflows/release-please.yml`이 실행됩니다.
2. 아직 릴리스되지 않은 `feat:`나 `fix:` 커밋이 있으면, release-please가 `chore(main): release x.y.z`라는 풀 리퀘스트를 열거나 갱신합니다. 이 PR은 `package.json`의 버전을 올리고 `CHANGELOG.md`에 항목을 추가합니다.
3. 이 PR을 병합하면 `vx.y.z` 태그와 GitHub Release가 만들어집니다. 병합도 `main`에 대한 push이므로 `deploy.yml`이 평소처럼 배포합니다.
4. 해당 버전의 마일스톤을 닫습니다.

배포는 릴리스를 기다리지 않습니다. `main`에 push할 때마다 지금처럼 바로 배포됩니다. 릴리스는 이름을 붙여 둘 만한 시점을 표시하는 역할입니다.

## 필요한 저장소 설정

Settings → Actions → General → Workflow permissions에서 **Allow GitHub Actions to create and approve pull requests**를 켜야 합니다. 이 설정이 꺼져 있으면 release-please가 풀 리퀘스트를 열 수 없습니다.
