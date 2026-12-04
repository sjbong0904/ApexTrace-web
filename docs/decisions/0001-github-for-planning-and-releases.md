# 0001. GitHub for planning, versions and docs

- Date: 2026-12-04
- Status: accepted

## Context

ApexTrace web is planned, built and deployed by one person. Keeping plans, version history and notes in separate tools would mean updating several places for each change.

## Decision

Keep everything in this repository and on GitHub:

- plans as Issues, grouped by Milestones and tracked on a project board
- versions as release-please releases with `CHANGELOG.md`, driven by commit prefixes
- documents as Markdown in `docs/`, including decision records like this one

## Consequences

- Issues, commits, releases and deploys link to each other without extra work.
- Commit subjects need a type prefix from now on (see `docs/releasing.md`). Commits before this change are not in the changelog.
- Long-form brainstorming that does not fit an issue can still live elsewhere, but anything decided ends up here.
