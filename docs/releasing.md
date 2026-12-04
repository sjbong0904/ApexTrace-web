# Releasing

Versions follow [Semantic Versioning](https://semver.org): `MAJOR.MINOR.PATCH`. While the version is `0.x`, a minor bump may change anything.

## Commit messages

Release notes are built from commit subjects on `main`, so start each subject with a type:

| Prefix | Meaning | Version bump |
|---|---|---|
| `feat:` | new feature visible to users | minor (patch while `0.x`) |
| `fix:` | bug fix | patch |
| `feat!:` or a `BREAKING CHANGE:` footer | breaking change | major (minor while `0.x`) |
| `docs:`, `chore:`, `refactor:`, `style:`, `test:`, `ci:` | no user-facing change | none |

Example: `feat: show placement tile on match rows`. The rest of the subject keeps the usual style.

## How a release happens

1. Every push to `main` runs `.github/workflows/release-please.yml`.
2. When `feat:` or `fix:` commits are waiting, release-please opens or updates a pull request named `chore(main): release x.y.z`. It bumps `package.json` and adds the entries to `CHANGELOG.md`.
3. Merging that pull request creates the `vx.y.z` tag and the GitHub Release. The merge is a push to `main`, so `deploy.yml` deploys it as usual.
4. Close the matching milestone.

Deploys do not wait for a release: every push to `main` still goes live. A release marks a point worth naming.

## Repository setting this needs

Settings → Actions → General → Workflow permissions → tick **Allow GitHub Actions to create and approve pull requests**. Without it release-please cannot open its pull request.
