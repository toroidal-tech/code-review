# Code review

What this repository does and how to set it up is in `README.md`.

- Only the owner decides on a merge to `main`, because `main` can reach the Codex login.
- This repository is public. Never name a person in it: not in files, branch names, commit messages or authors, nor in pull request titles, descriptions, comments and replies. That includes email addresses, account names, "Requested by" lines and quotes. Write "the owner".
- Commit as `Claude <noreply@anthropic.com>`. Merge by pushing the approved commit to `main` as a fast-forward: GitHub's merge button writes the name of the account into the commit.
- Start a pull request's description with what was asked for and why.
- Move a pull request back to draft before pushing fixes, then mark it ready for a recheck.

## Code Review Rules

- This repository is public. Flag secrets, any person's name, account or email address, and anything about a private repository.
- Reviews in another organization read `codex/lenses` from `main` and expect the fields in `codex/findings.schema.json`. Flag a moved, renamed or changed file there that would break them.
- `codex/review.mjs` runs on text from pull requests. Flag any way that text could run as a command, or reach a step that holds a token.
- Flag anything that lets commands run by Codex read the login, reach the network or write files.
- Flag a path that ends in a passing status without a finished review.
- Only the `refresh` job may replace the login. Flag a way for it to lose a refreshed login, or for a review to get the refresh token.
- One risk is accepted, since 2026-12-25: the `review` job installs the newest Codex version that is at least 7 days old, without anyone approving it. A tampered release that nobody notices for a week could take the review login and the app's key. Do not report that. It does not cover a shorter wait, another package, or the `refresh` job, which must stay on a fixed version.
