# Required checks and releases

How a change lands on `main` and becomes a release. Read before opening a PR, picking a version, or
changing a workflow that gates a merge.

`main` is **protected: PR-only, no direct pushes** (no admin bypass). Land changes via a branch + PR.
The ruleset's one bypass actor is the release GitHub App, "Always allow", so `Version` can push its
stamp commit; nothing else pushes to `main`.

The App's private key, `RELEASE_APP_PRIVATE_KEY`, is an environment secret of the `release`
environment, and `Version`'s job declares `environment: release`. The environment's
deployment-branch policy admits only `main`, so a workflow on another branch cannot read the key, as
it could a repository secret. The environment, its policy and the secret are set in repository
settings, not in code.

The nine required status checks are `Format`, `Test`, `Build`, `Functions`, `Agents`, `Changelog`,
`Config`, `RLS`, and `E2E`. These checks and the CodeQL gate must pass, and review threads must be
resolved before merge (0 approvals required, so you can self-merge once green). The
[active ruleset](https://github.com/jwh3times/magic-agenda/rules/18273908) is authoritative for all
merge requirements and scanning thresholds.
`Config` previews the pending `supabase config push` on PRs touching `supabase/config.toml` or
`supabase/templates/**` and no-ops elsewhere — it is required, so it reports on every PR. It is
green whenever the diff ran, pending changes included, so read that diff before merging
([When changing Supabase config](supabase-config.md)). Branch names must not start
with `release/` — a ruleset protects that namespace and rejects the push; use `chore/release-vX.Y.Z`.
Workers Builds builds & deploys `main` (`npm run build` -> `dist`) to the Worker that serves
magicagenda.app, so production only ships after a checks-passing merge. Database migrations are applied to production on the same merge by the `Deploy Migrations` workflow (triggered by changes
under `supabase/migrations/**`). Cloudflare Pages builds the same merge as the fallback, until #870
deletes that project. `VITE_*` vars are inlined at
**build time**, so they must be set in both the Worker's build variables (production and previews) and
the Pages project, not just locally. Every merge to `main` is also a release: the `Version` workflow
(`.github/workflows/version.yml`) tags `v<major>.<minor>.<build>` and creates a GitHub Release. The
version is computed by `scripts/next-version.mjs`'s rule: for an existing major/minor line the build
auto-increments from the highest existing `v<major>.<minor>.*` tag; for a new major/minor line the
`package.json` build is used as-is, so `x.y.0` is valid and does not auto-bump to `x.y.1`.

**No branch names a version** (`Scheme: stamp-on-tag`, [ADR 0005](../adr/0005-stamp-changelog-on-tag.md)).
A branch writes its entries to its own `changelog.d/<branch-slug>.md` fragment, never to
`CHANGELOG.md`; the `open-pr` skill does this. After the merge, `Version` runs
`scripts/stamp-changelog.mjs`, which turns that merge's fragments (or, with none, its PR title) into
its dated section with its compare link, deletes them, pushes one `chore(release): v<x.y.z> [skip ci]`
commit through the release App, tags the merge commit, and creates the Release from the section.
So open PRs merge in any order, and a Dependabot merge gets a section without a backfill. The
required `Changelog` job runs `scripts/check-changelog.mjs`, which fails when a fragment doesn't
parse, or when the branch removes or renumbers a version section, adds one other than the backfill
below, adds entries to `## [Unreleased]`, or edits or deletes another merge's fragment. The check
doesn't read the body of a released section: a change there rewrites release history, and only
review catches it. The branch may still empty `Unreleased`, change prose such as the
policy text at the top of `CHANGELOG.md`, and add a backfill section for a version already tagged
with none, which only a merge from before this scheme leaves. The check has no Dependabot
exemption, and it runs on every PR, as a required check must: one that never reports leaves a PR
unmergeable forever. A fragment may use this changelog's own `### Internal` and `### Docs`
categories; the stamp sorts them after Keep a Changelog's six.
`next-version.mjs`, `check-changelog.mjs`, `stamp-changelog.mjs`, `check-docs.mjs`, `check-skills.mjs`
and `sync-main.mjs`, with their `node:test` suites, are canonical in `jwh3times/skills`: fix them
there, then copy them here.

**The stamp commit is the tip of `main` but carries no tag**, and Workers Builds and Cloudflare
Pages both skip it, as they skip every `[skip ci]` commit; production is the merge commit's build. A hosted build of the stamp
commit (a manual retry, say) would show the _next_ release's number under the rule below, since it
is an untagged tip of `main`.

**Two services still run on the stamp commit, and both are accepted (#680).** `[skip ci]` keeps
`CI`, `Version` itself and the Pages build off it, and the `Deploy *` workflows' path filters do
the rest. But two services are not ours to filter, and they run on every push to `main`, the stamp
commit included:

- **CodeQL default setup** (`Analyze (actions)`, `Analyze (javascript-typescript)`) ignores
  `[skip ci]`, so each merge costs one more scan, of a commit that changes only `CHANGELOG.md` and
  `changelog.d/`. That is deliberate. Skipping it means moving to advanced setup with a committed
  `codeql.yml`, which leaves us maintaining the action pins, the language matrix and the query
  suite. And if that workflow ever fails to report on a PR, the ruleset's CodeQL gate blocks every
  PR. A few minutes of Actions time per release is the cheaper side of that trade.
- **The Supabase GitHub integration** (`Supabase Preview`) is an App, not a workflow, so it can't
  be filtered per commit either. It has nothing to apply here: the stamp commit changes nothing
  under `supabase/`.

So the stamp commit normally shows exactly three checks (CodeQL's two and `Supabase Preview`), as
`v1.18.103`'s did. Any other check there means something no longer honors `[skip ci]` or the path
filters.

**The app shows its own release, resolved at build time** (Settings footer, for example
`v1.17.22 · a37c862`). The version is in no source file: `package.json` carries only the
major/minor line, and the build number is the tag `Version` pushes after the merge, while
Cloudflare builds the same commit on its own schedule. `scripts/build-info.ts` therefore
resolves it while Vite builds, and `vite.config.ts` injects the result as `__BUILD_INFO__`:

- a tag on the commit itself wins, because `Version` may finish before the deploy build starts and
  counting on from the highest tag would then name the _next_ release;
- otherwise `computeNextVersion` from `next-version.mjs`, the same computation the tag workflow
  runs, so the two cannot disagree — but only when every tag is in view **and** the commit is the
  tip of `main`. An older commit still waiting for its tag would otherwise be given a later
  release's number;
- **anything uncertain resolves to no version and the commit alone is shown** (`Build a37c862`): a
  branch or preview build, an incomplete tag list, or a line with no tags. Someone reads this
  to decide whether a fix is live, so a wrong version is worse than none.

**Cloudflare Pages builds from a shallow clone with no tags**, measured on the first production
build (v1.17.23), which showed a commit and no version. So a hosted build of `main` reads the tags
and the branch tip from the remote with `git ls-remote`; the repository is public, so that needs no
credential. Every other build reads the local clone and needs no network. A hosted build is one that
sets `CF_PAGES` or, on Workers Builds, `WORKERS_CI`. Its branch and commit come from
`CF_PAGES_BRANCH` and `CF_PAGES_COMMIT_SHA`, or `WORKERS_CI_BRANCH` and `WORKERS_CI_COMMIT_SHA`,
since Pages checks a commit out detached. A host that names no branch gets no version.

Vitest gets a fixed `v0.0.0 · 0000000`, and the settings visual canary rewrites the label to
`Build 0000000` before its screenshot, because a PR build shows a commit that changes on every run.
No test reaches a real hosted build: after changing `scripts/build-info.ts`, read the footer on the
live site, or the `{version,commit}` object in the deployed bundle.

## Scheme

stamp-on-tag — `.github/workflows/version.yml` tags every merge to `main`
`v<major>.<minor>.<build>`. Each branch's entries live in its own `changelog.d/<branch-slug>.md`
fragment; the workflow stamps them into the merge's dated section and tags the merge commit
(ADR 0005).

## Ask before bumping

always
