---
name: pr-description
description: Writes a pull request description (Motivation, Changes, Test, and before/after screenshots for UI changes) from the changes on the current branch. Use when the user asks for a PR description, text or summary.
argument-hint: '[base branch, defaults to master]'
---

# PR description

Base branch: the one the user passes (`$ARGUMENTS`), or `master` if none.

## 1. Look at the changes

Replace `<base>` with the base branch:

- `git status --short`
- `git log --format='%h %s%n%b' <base>..HEAD`
- `git diff --stat <base>...HEAD`
- `git diff <base>...HEAD`

If the diff is large, read it folder by folder. Do not write from commit messages alone.

If there are no new commits, say so and stop. If there are uncommitted changes, leave them out and say so.

## 2. Motivation

Look for the reason in the conversation and the commits. If it is not clear, ask the user before writing. Do not make it up.

## 3. Test

Run `npm run typecheck`, `npm run lint` and `npm test`. They test the current files: if there are uncommitted changes, point that out outside the description.

- Mark `[x]` only for what you ran and passed.
- If something fails, leave it as `[ ]` and add the error in one line. Do not fix it.
- Add specific manual tests based on the diff, as `[ ]`: screen, action and expected result.

## 4. Screenshots

Only if the diff changes something visible (`.tsx`, `.css`, `messages/`, Tailwind config). Otherwise skip this step and leave the section out.

1. Pick the affected pages. For a shared component, use grep to find the pages that use it. Up to 4 paths, the most affected first.
2. Run this in the background (it can take several minutes), then wait for it to finish:

   `node .claude/skills/pr-description/screenshots.mjs <base> /path1 /path2`

3. Open each image and check it: no error screen, no loading state, no real personal data. Leave out the ones that fail and say so.
4. Tell the user the folder where the images are.

- The script logs in with `SCREENSHOT_EMAIL` and `SCREENSHOT_PASSWORD` from `.env.screenshots`. Never read that file or ask for the password in chat. If it is missing, ask the user to create it with a demo account, not their own.
- Opening the app creates that account's recurring movements for the month. This is another reason to use a demo account.
- If the script fails or skips a page, say so and go on without it. Never run `prisma db push` or migrations for this.
- It does not click: dialogs and forms that need a click are not captured. List them as manual tests.
- Do not commit or upload the images.

## 5. Write

Return a suggested title and the description in a `markdown` block to copy. Write in English unless the user asks for another language.

```markdown
## Motivation

One to three sentences: what the problem was and why this change is made.

## Changes

- One change per bullet, grouped by feature and not by file.

## Test

- [x] `npm run typecheck`
- [x] `npm run lint`
- [x] `npm test`
- [ ] Manual test: screen, action and expected result

## Screenshots

### Page name (desktop)

| Before                               | After                               |
| ------------------------------------ | ----------------------------------- |
| _drag here: home-desktop-before.png_ | _drag here: home-desktop-after.png_ |
```

Repeat the table for each page and size, with the real file names. If a page is new, write "New page" under Before.

## Rules

- Short, clear sentences. No filler or adjectives like "robust" or "seamless".
- Most important first. Up to 8 bullets in Changes.
- Always mention migrations, new environment variables, API changes, and removed code that changes something for the user.
- Do not include secrets or personal data.
- Do not commit, push or create the PR unless the user asks.
