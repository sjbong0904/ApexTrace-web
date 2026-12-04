# ApexTrace web: working rules for Claude

The owner works on ideas and planning. Claude does the bookkeeping: issues, board, commits, docs and release prep. Read `README.md` and `docs/README.md` for how the project is laid out.

## Where things live

| What | Where |
|---|---|
| Work items | GitHub Issues in `sjbong0904/ApexTrace-web` (forms in `.github/ISSUE_TEMPLATE/`) |
| Versions | Milestones: `v0.2.0` and later for scheduled work, `Backlog` for ideas not yet scheduled |
| Board | GitHub Project "ApexTrace web" (`gh project ... 1 --owner sjbong0904`) |
| Decisions | `docs/decisions/NNNN-title.md`, from `0000-template.md` |
| Release notes | `CHANGELOG.md`, written by release-please. Never edit entries by hand. |

Labels: `bug`, `enhancement`, `documentation`, `chore`, `priority: high`, `priority: low`.

Board IDs, for `gh project item-edit`:

- project: `PVT_kwHOA6WZb84BuhwI`
- Status field: `PVTSSF_lAHOA6WZb84BuhwIzhsl3LE`
- options: Todo `f75ad846`, In Progress `47fc9ee4`, Done `98236657`

New issues are not added to the board automatically unless the owner turned on the Auto-add workflow. Add them with `gh project item-add 1 --owner sjbong0904 --url <issue url>`.

## When the owner brings an idea

Use the `idea` skill (`/idea`). In short: ask only what is unclear, write the issue, put it in `Backlog` unless the owner names a version, add it to the board as Todo, and report the issue link.

## When implementing

1. Work from an issue. If there is none, create one first, then confirm the scope with the owner.
2. Set the issue to In Progress on the board.
3. Branch from `main` as `feat/<short-name>`, `fix/<short-name>` or `chore/<short-name>`.
4. Commit subjects start with a type prefix (`feat:`, `fix:`, `docs:`, `chore:`, `refactor:`, `style:`, `test:`, `ci:`). See `docs/releasing.md`.
5. Run `npm run lint` and `npm run build` before pushing.
6. Open the PR with `Fixes #N` in the body, following `.github/pull_request_template.md`. The issue closes and moves to Done when the PR merges.

## Keeping docs current

- A choice between real alternatives (library, data shape, hosting, UX direction) gets a decision record in `docs/decisions/` in the same PR.
- Changes to layout, commands, deploy or secrets update `README.md` in the same PR.
- After a release PR merges, close the milestone it completed.

## Ask first

Merging pull requests, merging release-please PRs, closing or deleting issues the owner wrote, and changing repository or project settings need the owner's go-ahead each time.

## Language

Issues, PRs, commits and files in this repository are written in English, matching the existing docs. Talk to the owner in Korean.
