# Merging

Everything from an open pull request to a finished merge. `open-pr` stops when the PR opens; the
maintainer says when to merge, usually as "ship it and merge" or "merge it and complete all follow
ups". What gates a merge and how a version is minted are in
[Required checks and releases](releases.md); this file holds what to do, and what has gone wrong.

## Reading CI

- **The `Cloudflare Pages` check is never required.** Red or green, don't gate a merge on it.
- **`Workers Builds: magic-agenda` isn't required itself, but `E2E` tests the preview it builds.** So a
  failed build also fails `E2E`, at its "Resolve the preview URL" step, whose message names the
  commit and says what was missing. Read the build's log in the Cloudflare dashboard, from the link on
  its check. A code error there is the PR's. When the build passed only after `E2E` gave up on it,
  `gh run rerun <id> --failed` picks up the preview. When the message says the comment shows no
  commit, Cloudflare may not have commented because the build finished before the PR was opened (not
  seen yet); a new push builds again.
- **A job's log is unreadable until the whole run finishes.** `gh run view <run> --job <job> --log`
  says the run is still in progress while a 20-second `Config` job waits on a 16-minute `E2E`. Wait
  for the run before reading a diff.
- **A red `RLS` or `E2E` at the stack-start step is usually infrastructure.** A registry rate
  limit (`error from registry: Rate exceeded` on the `public.ecr.aws/supabase/...` pulls the stack
  now makes, or Docker Hub's `toomanyrequests`) and the `address already in use` on ports
  54322 or 54324 that follows a half-started stack all pass on `gh run rerun <id> --failed`.
  Recognize it by the step: no test ran.
- **`E2E` has a known upstream crash signature**: `Received signal 11 SEGV_MAPERR` from Chromium,
  triggered by the test runner's trace recording on the legacy `chrome-headless-shell` (#141).
  Switching to `channel: 'chromium'` in `playwright.config.ts` mitigated it and #141 is closed; if
  the signature recurs it is that bug, not the PR, and #141 is the issue to reopen.
- **A required check that fails on code the PR can't reach isn't the PR's fault**, however many
  times it fails. A control branch (`main` plus only this PR's changelog fragment) settles it; more
  reruns don't. A test seeded relative to today can behave differently by weekday.
- **`expect(element).toHaveFocus()` failing with `Received element with focus: <body>` right after
  a `findBy*` is a race in the test, not the PR.** `findBy*` resolves once the element is in the
  DOM, but focus usually moves in a passive effect, which React flushes in a later task. It hit
  about 1 run in 100 in `SettingsPage.test.tsx` (#706). The remedy is in the test: keep the found
  element and `await waitFor(() => expect(el).toHaveFocus())`. Change the component only if the
  element is replaced after it's focused, since a user would lose focus too.
- **A smoke test that waits about 7 s or 14 s on an unreachable Supabase is meeting the library's
  retry.** Before #699 the snapshot-fallback test in `smoke.spec.ts` waited about 14 s for its
  "Offline." banner against a 15 s limit (the whole test took 16 s on passing runs), and it timed
  out on #698, a docs-only PR. `SNAPSHOT_READ_RETRY` in `src/data/snapshotFallback.ts` explains the
  cause and now turns the retry off. The test allows 5 s, so a snapshot-backed read without the
  setting fails every run. The remedy is in the code, not a rerun: end that read in
  `.retry(SNAPSHOT_READ_RETRY)`.
- **Post-merge CI on `main` can go red from a flake the PR's run passed.** Check which job and test
  before treating it as a regression; `gh run list --branch main` maps runs to commits.
- **Poll `state` or `mergedAt`, never `mergeable`.** `mergeable` is computed lazily and can stay
  `UNKNOWN` forever, even on a merged PR, so a loop waiting on it never ends.
- **The end of `gh pr checks --watch` doesn't mean CI finished.** Run seconds after the PR opened,
  `gh pr checks 673 --watch --required --interval 30` returned with `E2E` and `RLS` still
  `pending`; its exit status went unread, so whether it errored is unknown. Re-read
  `gh pr checks <n>` afterward, or poll until no row other than `Cloudflare Pages` is `pending` or
  `queued`, then confirm `mergeStateStatus` is `CLEAN` before merging.
- **A step with `continue-on-error` reports success when its command failed.** Read the raw log or
  the uploaded artifact for such a step, not its conclusion.

## Before merging

- **A `BEHIND` branch can't merge**, even with every check green: the ruleset requires up-to-date
  branches. `gh pr view <n> --json mergeStateStatus` shows it; `gh pr update-branch <n>` fixes it and
  starts a fresh run.
- **On a Dependabot PR, use `gh pr update-branch <n> --rebase`**, because a merge commit on its
  branch can stop Dependabot rebasing it later. `@dependabot rebase` has been silently ignored for
  15 minutes and more. Pushing a commit of your own to a Dependabot branch ends Dependabot's
  management of that PR, which changes the catch-up: see "Dependabot catch-up" below.
- **Dependabot regenerates a group PR by itself** when another PR merges, which can remove the
  errors a fix was written for. Before writing a fix for a red Dependabot PR, check
  `gh run list --branch <its branch>` for a regeneration.
- **For a config-touching PR, read the `Config` diff**, never just its green
  ([When changing Supabase config](supabase-config.md)). The first one after a CLI bump or a plan
  change can carry lines the PR didn't cause; ask the maintainer before merging an `update` they
  didn't ask for.
- **Read every issue the PR mentions.** Closing keywords count anywhere in the PR body, even
  inside HTML comments or inline code spans. `closingKeywordRefs` in `land.mjs` scans the whole
  body. GitHub also reads closing keywords in any commit message that reaches `main`. Negating
  a keyword won't keep an issue open. In either place, use a placeholder like `Closes #<issue>`
  for examples or reword the sentence as “#277 stays open”. Put a closing keyword (fix, close
  or resolve, including their variants) before a real issue number only when you intend to close it.

## Blocked with no CodeQL analysis

The ruleset requires CodeQL results, but CodeQL is not one of the required status checks. So when no
analysis ran on the head, a PR can be `BLOCKED` with every required check green and nothing red to
read. Settle which case it is before changing anything. `$sha` is the full head commit:

```bash
gh pr view <n> --json headRefOid,isCrossRepository,mergeStateStatus
gh api "repos/jwh3times/magic-agenda/actions/runs?head_sha=$sha" --jq '.workflow_runs[] | [.path, .status, .conclusion] | @tsv'
gh api "repos/jwh3times/magic-agenda/commits/$sha/check-runs?per_page=100" --jq '.check_runs[] | [.name, .status, .conclusion, .output.title] | @tsv'
gh api "repos/jwh3times/magic-agenda/code-scanning/alerts?ref=refs/pull/<n>/head&state=open" --jq '.[] | [.rule.id, .html_url] | @tsv'
gh api graphql -F n=<n> -f query='query($n:Int!){repository(owner:"jwh3times",name:"magic-agenda"){pullRequest(number:$n){reviewThreads(first:100){nodes{isResolved path}}}}}' --jq '.data.repository.pullRequest.reviewThreads.nodes[] | select(.isResolved | not) | .path'
```

| What you see                                                                      | Case             | What to do                                                                                                    |
| --------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------------------------------------- |
| `dynamic/github-code-scanning/codeql`, not `completed`                            | Pending          | Wait for it.                                                                                                  |
| That run, or an `Analyze (...)` check, `completed` and `failure`                  | Failed           | Read its log, or see #520 below if one analysis is still `queued`.                                            |
| An open alert, or a failed `CodeQL` check                                         | A finding        | Fix it in the PR. Dismissing it is the maintainer's decision.                                                 |
| `isCrossRepository` is `true`                                                     | Fork restriction | Stop. Default setup doesn't analyze a fork's PR, so a new commit won't help. The `land` skill has the detail. |
| Only `ci.yml` ran, and `CodeQL` is neutral with `2 configurations not found`      | Neutral          | Not the recovery below. See the end of this section.                                                          |
| None of these: only `ci.yml` ran, and there is no `CodeQL` or `Analyze (...)` row | Absent           | The recovery below.                                                                                           |

The last command lists unresolved review threads, which also block a PR whose checks are all green.
CodeQL's run normally appears within seconds of a push, so once the required checks have finished, a
head with no run and no `CodeQL` check is absent rather than pending.

**Recovering an absent analysis takes the maintainer's word for that PR.** The step adds a commit to
the branch, and an approval to merge doesn't cover it. Report the evidence above, ask, and once they
agree:

1. Push one empty commit to the PR's branch:
   `git commit --allow-empty -m "ci: retrigger missing CodeQL analysis for <the change>"`.
2. Start over on the new head. Confirm the CodeQL run exists there and finished, that it raised no
   alert, that every required check passed on that head, and that `mergeStateStatus` is `CLEAN`.
   Nothing carries over from the old head.
3. If the new head has no analysis either, stop and report it. Don't push another commit, re-run
   checks in the hope of one, or change or bypass the ruleset.

This worked on #838. Its head `929bc9a` had all nine checks green and no CodeQL run more than ten
hours after the push, on a branch in this repository, with no alert or review thread. The maintainer
approved an empty commit (`116807a`), CodeQL started on it within seconds, and the PR merged once
every check had passed again. Why the first head got no run is unknown, so treat this as something
to try, not a known fix.

#520 is the nearest other case, and CodeQL did start there. Its run ended in `failure` with
`Analyze (actions)` still `queued` three hours later, never given a runner, and the `CodeQL` check
was neutral with `1 configuration not found`. An empty commit (`b19ea38`) got a full analysis there
too. The same approval and the same checks on the new head apply.

**A neutral `CodeQL` check titled `2 configurations not found` is a different sign, and hasn't held a
merge.** The head has no analysis there either, but the check did report. Dependabot PRs #764, #785,
#790, #796 and #833 all merged that way. #839 showed it too, and got an analysis when the ordinary
[Dependabot catch-up](#dependabot-catch-up) rebased it. Don't push an empty commit to a Dependabot
branch for this ([Before merging](#before-merging) says why). If a PR in this state is up to date and
still `BLOCKED`, stop and report it.

## Merging

`gh pr merge <n> --merge` once every required check on the current head is green. Merge commits
are the only method the repository allows, and GitHub deletes the merged branch on origin.

**A failed `gh pr merge` can mean either outcome.** With `main` checked out in another worktree it
prints a fatal error after a successful server-side merge, because its local cleanup tries to switch
branches; a TLS timeout has also left a PR open with nothing merged. Read the PR's state before
retrying, and retry only if it is still open, clean and on the expected head.

## After the merge: "complete all follow ups"

That phrase covers all of this, without asking between steps:

1. Confirm the PR's issue closed, and that every issue it only mentions is still open. If one closed
   by mistake, `gh issue reopen` it and set its board `Status` back by hand: reopening doesn't.
2. Confirm the post-merge `Version`, CI and CodeQL runs and the Workers Builds deploy succeeded,
   and that the tag exists on the merge commit, with `Version`'s
   `chore(release): v<x.y.z> [skip ci]` stamp commit on top. A `Version` run that ends with "main
   moved during this run" is benign: the next run releases both merges. Fast-forward local `main`
   afterwards, since the stamp commit lands after the merge. CodeQL and `Supabase Preview` run on
   the stamp commit too, by design: see [Required checks and releases](releases.md).
3. Set the board item to Done.
4. Tidy up: the branch, scratch files, a `vite preview` server on 4473, and the local stack if this
   session started it.
5. Search the private wiki for pages the change made stale, when one could be.
6. File any finding or offer still open in the thread: an unanswered "want me to file X?" counts as
   yes. A concrete defect goes in as `ready-for-agent`, a product choice as `needs-triage` with
   options.
7. Verify in a real browser anything nobody has seen there yet.

**A `Version` run that fails at "Create release App token" with `401 A JSON web token could not be
decoded` needs a new App key, not a re-run.** After #809 it left the merge deployed but unreleased:
CI, Pages and CodeQL succeeded, nothing was tagged or stamped, and a re-run of the failed job failed
the same way, though the same key had released v1.19.21 hours earlier. Why the key stopped working
is unknown. Only the owner can fix it: generate a new private key in the release App's settings and
set it as the `RELEASE_APP_PRIVATE_KEY` secret ([where it lives](releases.md)) with
`gh secret set RELEASE_APP_PRIVATE_KEY --env release < <key>.pem`. Then
`gh run rerun <id> --failed` tags the merge and pushes the stamp.

"Proceed" after the report means start the next ready item.

## Several PRs at once

- **Open PRs merge in any order.** No branch names a version: each carries only its own
  `changelog.d/` fragment, so catching up with `main` (merge `origin/main`, or "Update branch")
  never touches `CHANGELOG.md`, and `Version` numbers the merges in the order they land. A
  `CHANGELOG.md` conflict most likely means the branch added entries under `Unreleased` or a
  version section of its own, which `Changelog` rejects; move them into the branch's fragment.
- **A stacked PR needs no changelog work either.** Its fragment sits beside the first PR's; after
  the first merges, `Version` deletes the first's fragment on `main`, and merging `origin/main`
  carries that deletion over. Nothing in CI enforces the merge order, so the stacked PR's body must
  say "merge #N first". This only fits genuinely dependent branches.

## Dependency pull requests

- **A Dependabot PR needs no changelog work.** It writes no fragment, `Changelog` passes it, and
  `Version` gives its merge a one-bullet section from its PR title.
- **A green Dependabot CLI bump proves nothing about deploys.** The deploy workflows install
  `package.json`'s CLI version, so a CLI major can break them after merge. Read the workflows against
  the new version's behavior.
- **An axe-core bump can flag real violations the old scanner couldn't see.** Treat a new violation
  as a sharper scanner, not noise: fix it app-side in its own PR to `main`, then
  `@dependabot recreate` the bump.
- **The shared-skills PR (`chore/take-skills`, opened by `release-stamper[bot]`) is rebuilt from
  outside.** The `consumers.yml` workflow in `jwh3times/skills` rewrites the branch from this
  repository's `main` whenever a run has something to sync, so its head can move after any merge
  to `main`, a catch-up included. On #781 a sync replaced the `gh pr update-branch` merge within
  a minute, and the new head carried a `test-prover` update the approved head lacked. Before
  catching it up, check `gh run list -R jwh3times/skills --workflow consumers.yml --limit 1` and
  wait out a run in progress. After a `head-moved`, diff the new head against `origin/main`: more
  content than was approved needs the maintainer's word again.

## Changing the required checks

- **A required check must report on every PR, bots included.** Exempt a bot inside the step
  (`exit 0`), never with a job-level `if:`, or the job never reports and the PR can't merge. Detect
  the bot from `github.event.pull_request.user.login`, not `github.actor`, which becomes a human's
  name when someone re-runs the workflow.
- **Merge the PR that adds a job before making its check required.** A branch cut before the job
  existed can't report it.
- **`workflow_dispatch` registers only from the default branch.** A diagnostic workflow on a feature
  branch triggers on `push` scoped to that branch instead.
- **To edit the ruleset**, GET it whole, change one entry and PUT the full rules array back
  (`gh api -X PUT repos/jwh3times/magic-agenda/rulesets/18273908`). The legacy branch-protection API
  answers 404.

## Dependabot catch-up

Choose by who has committed to the branch. `land.mjs` reports `dependabot` from the PR's author
alone, so read the commits:
`gh pr view <n> --json commits --jq '[.commits[].authors[].login] | unique'`.

- **Only `dependabot[bot]`:** `gh pr update-branch <n> --rebase` ("Before merging"). A rebase can
  also make Dependabot close a group PR as "updatable in another way" without a replacement
  (PR #695); its next daily run opens a new one.
- **Anyone else too**, such as a pushed Playbook fix: `gh pr update-branch <n>`. Dependabot stopped
  managing the PR when that commit landed, so there is no later rebase to protect, and the merge
  keeps the pushed commit as it was tested (PR #729). It can't resolve a conflict: resolving one is
  a change to the branch, which needs the user's word, and `@dependabot recreate` would drop the
  fix.

## Deploys

- `ci.yml` — the post-merge CI run on `main`, which "complete all follow ups" confirms.
- `check: Workers Builds: magic-agenda` — the production deploy of the merge.
- `check: Cloudflare Pages` — the fallback's build, until #870 deletes the project. A failure reaches
  no user, but it leaves the fallback behind: report it, and it holds nothing up.
- `check: Analyze (javascript-typescript)` — CodeQL's default setup, which has no workflow file.
- `check: Analyze (actions)` — the same, for the workflows.
- `deploy-migrations.yml`, `deploy-functions.yml`, `deploy-auth-config.yml` — each runs only when
  the merge touches its paths (`supabase/migrations/**`; `supabase/functions/**`;
  `supabase/config.toml` and `supabase/templates/**`). No run on a merge that touches none of them
  is expected, not a failure.
