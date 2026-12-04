# ApexTrace web: Claude 작업 규칙

소유자는 아이디어와 기획에 집중하고, Claude는 이슈, 보드, 커밋, 문서, 릴리스 준비 같은 기록 작업을 맡습니다. 프로젝트 구조는 `README.md`와 `docs/README.md`를 읽고 파악합니다.

## 관리 위치

| 무엇 | 어디에 |
|---|---|
| 작업 항목 | `sjbong0904/ApexTrace-web`의 GitHub 이슈 (양식은 `.github/ISSUE_TEMPLATE/`) |
| 버전 | 마일스톤: 일정이 잡힌 작업은 `v0.2.0` 이후 버전, 아직 일정이 없는 아이디어는 `Backlog` |
| 보드 | GitHub 프로젝트 "ApexTrace" (`gh project ... 1 --owner sjbong0904`). ApexTrace-app, ApexTrace-api와 함께 쓰는 보드이며, 공통 규칙은 전역 `CLAUDE.md`의 "ApexTrace 프로젝트 관리" 절에 있습니다. |
| 결정 기록 | `docs/decisions/NNNN-제목.md`, `0000-template.md`를 복사해서 작성 |
| 릴리스 노트 | `CHANGELOG.md`, release-please가 작성. 항목을 직접 고치지 않습니다. |

라벨: `bug`, `enhancement`, `documentation`, `chore`, `priority: high`, `priority: low`

`gh project item-edit`에 쓰는 보드 ID는 다음과 같습니다.

- 프로젝트: `PVT_kwHOA6WZb84BuhwI`
- Status 필드: `PVTSSF_lAHOA6WZb84BuhwIzhsl3LE`
- 옵션: Todo `f75ad846`, In Progress `47fc9ee4`, Done `98236657`

소유자가 Auto-add 워크플로를 켜지 않았다면 새 이슈는 보드에 자동으로 추가되지 않습니다. 이때는 `gh project item-add 1 --owner sjbong0904 --url <이슈 URL>`로 추가합니다.

## 소유자가 아이디어를 말할 때

`idea` 스킬(`/idea`, 사용자 스킬)을 사용합니다. 앱이나 API에 해당하는 아이디어는 그 저장소에 이슈를 만듭니다. 요약하면, 불분명한 점만 묻고, 이슈를 작성하고, 소유자가 버전을 지정하지 않았다면 `Backlog`에 넣고, 보드에 Todo로 올린 뒤 이슈 링크를 보고합니다.

## 구현할 때

1. 이슈를 기준으로 작업합니다. 이슈가 없으면 먼저 만들고, 소유자에게 범위를 확인받습니다.
2. 보드에서 이슈를 In Progress로 옮깁니다.
3. `main`에서 `feat/<짧은-이름>`, `fix/<짧은-이름>`, `chore/<짧은-이름>` 형식으로 브랜치를 만듭니다.
4. 커밋 제목은 유형 접두어(`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `style:`, `test:`, `ci:`)로 시작합니다. `docs/releasing.md`를 참고합니다.
5. push하기 전에 `npm run lint`와 `npm run build`를 실행합니다.
6. `.github/pull_request_template.md` 양식에 맞춰, 본문에 `Fixes #N`을 넣어 PR을 엽니다. PR이 병합되면 이슈가 닫히고 Done으로 옮겨집니다.

## 문서 갱신

- 실제로 여러 대안 중에서 고른 결정(라이브러리, 데이터 구조, 호스팅, UX 방향 등)은 같은 PR에서 `docs/decisions/`에 결정 기록을 남깁니다.
- 구조, 명령어, 배포, 시크릿이 바뀌면 같은 PR에서 `README.md`를 갱신합니다.
- 릴리스 PR이 병합되면, 그 릴리스로 완료된 마일스톤을 닫습니다.

## 먼저 물어볼 일

PR 병합, release-please PR 병합, 소유자가 작성한 이슈를 닫거나 지우는 일, 저장소나 프로젝트 설정 변경은 매번 소유자의 승인을 받고 진행합니다.

## 작성 언어

- 문서, 이슈, PR 제목과 본문, 커밋 메시지, 결정 기록은 기본적으로 한국어로 작성합니다.
- 커밋 접두어(`feat:` 등), 브랜치 이름, 코드 식별자, 명령어, 파일 경로, 고유 명사는 원래 표기를 유지합니다.
- 코드 주석은 해당 파일의 기존 관례를 따릅니다.
- 소유자와는 한국어로 대화합니다.
