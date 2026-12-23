---
name: committing
description: Safe git commit workflow - isolate the task's files, review the staged diff, avoid secrets and unrelated changes, and write a commit message that matches the project's tags. Use only when the user explicitly asks to commit.
---
# Committing

Commit only when the user explicitly asks. Never commit during normal implementation. Before starting, confirm the task's files and run any outstanding checks from `AGENTS.md`; do not commit with known failing checks without the user's approval.

## 1. Inspect before staging
Run:
```bash
git status --short
git diff --stat
git diff -- <task files>
git log --oneline -10
```
List the paths changed for the current task. Treat every other modified or untracked path as the user's work: leave it unstaged and untouched. Never use `git add .`, `git add -A`, `git add -u`, `git commit -a`, `git stash`, `git reset --hard`, or interactive commands such as `git add -p` or `git rebase -i`.

If the task's files cannot be separated from unrelated changes in the same file, stop and ask the user how to proceed.

## 2. Stage only intended paths
Stage explicit paths:
```bash
git add -- path/to/file.php path/to/component.tsx
```
Review what will be committed:
```bash
git diff --cached --stat
git diff --cached
git status --short
```
Confirm every staged path belongs to the task. If something is wrong, unstage it without discarding the working copy:
```bash
git restore --staged -- path/to/unwanted-file
```

Never stage:
- Secrets or credentials: `.env`, `.env.production`, `auth.json`, keys, tokens, passwords.
- Dependencies and build output: `vendor/`, `node_modules/`, `public/build/`, cache or log files.
- Runtime data: `database/database.sqlite`, uploaded files, storage dumps.
- IDE or local config: `.idea/`, `.vscode/`, `.phpunit.result.cache`.
- Lockfiles unless the task intentionally changed dependencies and the lockfile matches the manifest.
- `artifacts/` or `database/backup.sql` unless the user explicitly asked to commit those tracked files; warn about large or binary files first.

Remove debug code, temporary files and accidental formatting from the staged diff. Never print or commit secret values.

## 3. Write the commit message
Follow the repository format:

```text
[TAG] Imperative sentence

- Change one
- Change two

Co-Authored-By: Agent Name <email>
```

Subject rules:
- Use one of these tags only: `[FEATURE]`, `[IMP]`, `[BUGFIX]`, `[RFT]`, `[TASK]`.
- `[FEATURE]`: new user-facing capability.
- `[IMP]`: improve an existing feature, UX, validation or behavior.
- `[BUGFIX]`: fix wrong behavior or a regression.
- `[RFT]`: refactor, style or cleanup with no intended behavior change.
- `[TASK]`: docs, skills, config, tooling, maintenance or tests only.
- Do not use `[FEAT]`, `[FIX]`, `[GENERAL]` or untagged subjects.
- Use imperative mood, sentence case, no trailing period, and keep the subject at 72 characters or less.

Body rules:
- Omit the body for a small, self-explanatory change.
- Otherwise add a blank line, then 1-4 concise `- ` bullets explaining what and why; wrap at 72 characters. Do not list every file.
- Add `Co-Authored-By` only when your client provides a verified agent identity and email. Never copy another agent's model name or invent an email; omit the trailer when unknown.

## 4. Commit safely
```bash
git commit -m "[TAG] Imperative sentence" -m "- Change one
- Change two"
```
Never bypass hooks with `--no-verify`. If a hook fails, fix the issue, stage only the intended fixes, and create a new commit; do not amend a failed commit. If a hook rewrites files, review the changes and stage only the task's files.

Never amend, rebase, reset, cherry-pick, force-push or push unless the user explicitly asks. Follow the repository rule: never commit unless the user asked.

## 5. Verify and report
```bash
git status --short
git show --stat --oneline HEAD
```
Report the commit hash, subject, committed files, and any remaining unstaged or untracked files. Leave unrelated changes untouched and mention them only so the user knows they were not included.
