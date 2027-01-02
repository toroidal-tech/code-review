# Code review

Codex reviews pull requests in Toroidal repositories through four lenses: direction, errors, security and simplicity. Each lens is a commit status (`Codex: errors` and so on) that a repository can require before merging. Direction asks what the change is for and whether this is the best way to get that result. It fails only when the change misses what was asked for, when nothing makes clear what that was, or when it can describe a clearly better way that works in that repository. Questions about the product are minor there, for the owner to decide.

This repository is public so that repositories in other organizations can read the lenses in `codex/lenses`. The workflow itself only works inside Toroidal, because Google checks which organization calls it. On a public repository, replies count only from people who can push to it.

## How a review runs

- It starts when a pull request leaves draft, on the ChatGPT plan of whoever signed in.
- A push cancels a running review and does not start one. The new commit has no statuses, so it can't be merged yet.
- To ask for a recheck, move the pull request back to draft, push the fixes, and mark it ready. Each lens then looks at its earlier blocking findings, your replies and the new changes. It also reports problems within its own subject that it missed before, but of those only bugs, security problems, misleading instructions, and duplication or needless structure that is large or much harder to fix after the merge can block. Direction is narrower: in a recheck it only looks at its earlier blocking findings and at an approach that the new changes bring in.
- A blocking finding fails its lens. Minor ones are only reported.
- Only a pull request into the default branch gets statuses, and an admin's into `main` or `master`, for [releases](#releases). Others, such as one on top of another pull request, get the comment alone. After changing the target branch, ask for a recheck.
- If Codex can't finish, after one retry, the lens shows an error. It never passes by default.

### Releases

A release is an admin's pull request into `main` or `master` in a repository whose default branch is neither, such as `dev`. Where `main` or `master` is the default branch, every pull request gets the normal review.

What a release takes from the default branch was reviewed on its way in, so the lenses look through it once more, for what goes wrong when it all comes together. Only a crash, a place where someone gets stuck, lost data, a security problem, or something that worked before the release and no longer does can block there. That means simplicity and direction can't. Smaller findings are minor, and the ones that would block on the default branch are marked "Fix on dev", with that branch's name. Whoever merges the release takes those to a pull request or an issue for that branch first.

Changes that never went through the default branch, such as a fix pushed to the release, get the normal review with everything that can block there. To see what those are, run `git diff origin/dev...HEAD`, with the repository's own default branch in place of `dev`. A recheck looks at the earlier blocking findings and the new changes, not at the whole release again, though a serious problem that it comes across still blocks.

### Model and computer

Reviews use Codex's default model at medium effort, and install the newest Codex version that is at least a week old, so new models arrive by themselves. A tampered release that nobody notices for a week could take the review login and the app's key; that risk was accepted on 2026-12-25 in exchange for updates without a manual step. If a new version breaks reviews, replace `--before` and `@latest` in `codex-review.yml` with the last version that worked, which the log of an earlier review shows. The `refresh` job below stays on a fixed version.

A review mostly waits for Codex, so it runs on GitHub's one-core computer, which costs a third per minute. GitHub ends every job there after 15 minutes. A review cut off like that leaves its statuses pending, so it can't pass by accident. A repository whose reviews take that long can go back to the two-core computer with `small: false` under `with:` in its `review.yml`.

To add a lens, put its file in `codex/lenses` and its name in `LENSES` in `codex/review.mjs`. A lens can take 12 minutes, so raise `timeout-minutes` of the `review` job in `codex-review.yml` by that much. The app's token, which publishes the results, lasts one hour: before the reviews together can take that long, make the job get a new one after them. Reviews that only read the lens files, such as those in other organizations, pick up a new file by themselves.

Start a pull request's description with what was asked for and why. The direction lens judges the change against that. When the owner accepts a risk or chooses a behavior on purpose, say so there too, and the lenses leave it out in every round. That counts only when the pull request's author is an admin of the repository and the description is unedited or was last edited by an admin. When it isn't, an admin says it in a normal comment on the pull request, not on a line of code. Give contributors write access and not admin, because whatever an admin's account posts counts as the owner's. Security is the exception: an accepted security risk belongs in the repository's review rules.

Each repository keeps its own rules under `## Code Review Rules` in `AGENTS.md`. The copy on the base branch is used.

## When a bug gets past a review

Change the review so that it would catch that kind of bug next time, in every repository:

1. Find out why it was missed: what the reviewer was told, what it could see and run, and how much time and effort it had.
1. Fix that cause in general terms. Better aims and more to check with keep paying off as models improve. A list of known bugs does not, so don't add the bug itself. Sharpen or remove a line before adding one. Leave the effort at medium: on 2026-12-31 the owner turned down high, which found more but uses too much of the ChatGPT plan.
1. Only what a reviewer can't know from the code, such as a promise to users, belongs in the rules of the one repository.
1. Try the new version on the change that had the bug, if you can, and say in the pull request whether you did.

## The Codex login

All repositories share one ChatGPT login, kept in Google Secret Manager. Refreshing it replaces it, so only one job does that: `refresh` in `codex-review.yml`, on Mondays and Thursdays. A refreshed login lasts 10 days, so there is time to fix a failed run. If a run refreshed the login but could not save it, [sign in](#sign-in) again. There are two secrets:

- `codex-login-code-review` is the full login. Only the `refresh` job can read or replace it.
- `codex-login-for-reviews` is a copy without the refresh token, which the `refresh` job writes. Any repository in the organization can read it, but only through `codex-review.yml`.

Google checks that the job comes from `codex-review.yml` on the `main` branch of this repository. Commands that Codex runs can't read the login or reach the network. Whoever can change `main` here can reach the login, so treat merges to it accordingly.

## Who posts the results

The comments and statuses come from a private GitHub App, Toroidal Code Review. Any workflow in a pull request can post statuses as GitHub Actions, so the branch rule only accepts them from the app. Its key is in the secret `code-review-app-key`, which only `codex-review.yml` on `main` can read. The app can write pull requests and statuses, but not code, so it can't merge either.

## Setup, once

This is done. The Google commands here and below need an owner of the project; on the owner's Mac, put `gcp-owner` in front of each `gcloud`.

The pool is only for this workflow: access is granted to the whole pool, so never add another provider to it.

```bash
PROJECT=toroidal-infra
gcloud services enable iam.googleapis.com sts.googleapis.com iamcredentials.googleapis.com secretmanager.googleapis.com --project "$PROJECT"
gcloud iam workload-identity-pools create code-review --location global --project "$PROJECT"
gcloud iam workload-identity-pools providers create-oidc github \
  --location global --workload-identity-pool code-review --project "$PROJECT" \
  --issuer-uri "https://token.actions.githubusercontent.com" \
  --attribute-mapping "google.subject=assertion.sub,attribute.repository_owner_id=assertion.repository_owner_id,attribute.job_workflow_ref=assertion.job_workflow_ref,attribute.refresh=assertion.repository_id == '1517325423' && assertion.ref == 'refs/heads/main' ? 'yes' : 'no'" \
  --attribute-condition "assertion.repository_owner_id == '119698439' && assertion.job_workflow_ref == 'toroidal-tech/code-review/.github/workflows/codex-review.yml@refs/heads/main'"
```

Then the two secrets for the login:

```bash
NUMBER=$(gcloud projects describe "$PROJECT" --format 'value(projectNumber)')
POOL="principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/code-review"
grant() { gcloud secrets add-iam-policy-binding "$1" --project "$PROJECT" --role "roles/secretmanager.$2" --member "$POOL/$3"; }

gcloud secrets create codex-login-code-review --replication-policy automatic --project "$PROJECT"
grant codex-login-code-review secretAccessor attribute.refresh/yes
grant codex-login-code-review secretVersionManager attribute.refresh/yes

gcloud secrets create codex-login-for-reviews --replication-policy automatic --project "$PROJECT"
grant codex-login-for-reviews secretAccessor attribute.repository_owner_id/119698439
grant codex-login-for-reviews secretVersionManager attribute.refresh/yes
```

Create the GitHub App in the organization, private, without a webhook, with write access to Pull requests and Commit statuses. Put its client ID in `codex-review.yml` as `APP_CLIENT_ID`, generate a private key, and store it:

```bash
gcloud secrets create code-review-app-key --replication-policy automatic --project "$PROJECT"
grant code-review-app-key secretAccessor attribute.repository_owner_id/119698439
gcloud secrets versions add code-review-app-key --project "$PROJECT" --data-file KEY.pem && rm KEY.pem
```

Last, [sign in](#sign-in).

Check that no agent account can read the secrets through a role on the project, such as Owner or Secret Accessor.

## Add a repository

1. Install the Toroidal Code Review app on it.
1. Copy `.github/workflows/review.yml` into it, and put its rules under `## Code Review Rules` in `AGENTS.md`.
1. Once a review has run, add the repository to the organization's branch rule, which requires the statuses from the app.

## Sign in

Do this during setup, and when the refresh fails twice in a row or could not save the new login. It makes a separate login and leaves your own Codex alone.

```bash
(export CODEX_HOME=$(mktemp -d)
echo 'cli_auth_credentials_store = "file"' > "$CODEX_HOME/config.toml"
codex login && gcloud secrets versions add codex-login-code-review --project toroidal-infra --data-file "$CODEX_HOME/auth.json"
rm -rf "$CODEX_HOME")
```

Then publish the copy for reviews:

```bash
gh workflow run codex-review.yml --repo toroidal-tech/code-review
```
