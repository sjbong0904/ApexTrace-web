# Docs

Where planning, versions and decisions for ApexTrace web are kept.

| What | Where |
|---|---|
| Work to do, in progress, done | GitHub Issues and the project board |
| What goes into the next version | GitHub Milestones (one per version, e.g. `v0.2.0`) |
| What shipped in each version | [`CHANGELOG.md`](../CHANGELOG.md) and GitHub Releases |
| Why something was built the way it is | [`decisions/`](decisions/) |
| How a version is released | [`releasing.md`](releasing.md) |

## Workflow

1. Write every piece of work down as an issue (bug or feature template) and give it a milestone.
2. Move it across the board: Todo → In Progress → Done.
3. Reference the issue in the commit or PR (`Fixes #12`) so it closes on merge.
4. When a decision is worth remembering, add a record under `decisions/`.
5. Release as described in `releasing.md`.
