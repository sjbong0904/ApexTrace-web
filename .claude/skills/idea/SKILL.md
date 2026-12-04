---
name: idea
description: Turn the owner's idea for ApexTrace web into planned GitHub issues on the project board. Use when the owner types /idea, or describes a feature, change or improvement they want ("it would be nice if...", "let's add...") without asking for it to be built right now.
---

# /idea: from idea to planned issue

The owner gives an idea, often one line. Turn it into issues that someone could build from without asking again. Do not write code in this skill.

## 1. Understand

- Read the idea. Look at the relevant part of `src/` only as far as needed to know what exists today.
- Search for duplicates: `gh issue list --state all --search "<keywords>"`. If one exists, show it and ask whether to update it instead.
- Ask the owner only what you cannot decide sensibly yourself, at most three questions in one message: who it is for, what "done" looks like, and anything that would change the size of the work. Suggest a default answer for each, so the owner can just say "ok".

## 2. Shape

- Write the issue in the feature form's sections:
  - **Why**: the problem or who it helps, in one or two sentences.
  - **What**: the behavior, concretely. Mention the screens or files involved when known.
  - **Done when**: a checklist of observable results, including desktop and phone width when UI changes.
- If it is more than about a day of work, split it into issues that can each ship alone. Make a parent issue that lists them as a task list (`- [ ] #N`).
- If the idea forces a choice between real alternatives, note the options in the issue and say that a decision record will be written when it is built.

## 3. Record

For each issue:

```
gh issue create --title "<short imperative title>" --body-file <file> --label enhancement --milestone "<milestone>"
gh project item-add 1 --owner sjbong0904 --url <issue url> --format json --jq .id
gh project item-edit --id <item id> --project-id PVT_kwHOA6WZb84BuhwI --field-id PVTSSF_lAHOA6WZb84BuhwIzhsl3LE --single-select-option-id f75ad846
```

- Milestone: `Backlog` unless the owner named a version. Use `v0.2.0` (or the next open version milestone) only when the owner says it belongs in the next release.
- Add `priority: high` or `priority: low` only when the owner said so.
- Use `bug` instead of `enhancement` when the idea is really a fix.
- Write the issue in English (see `CLAUDE.md`).

## 4. Report

Reply in Korean with:

- the issue links and titles, and the milestone each went into
- a short summary of what you decided on the owner's behalf, so they can correct it
- the next step you suggest (for example "구현을 시작할까요?"), without starting it
