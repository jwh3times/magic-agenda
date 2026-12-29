# Local runs

Running the suites, the lint and the local stack on a development machine without a false result.
What each layer covers, and how to run E2E locally, is in [Testing layers and lint policy](testing.md);
this file holds the traps, most of them on the maintainer's Windows machine.

## Judging a result

- **Judge lint and tests by exit code**, never by piped or tailed output. `npm run lint | tail` once
  showed only `npm notice` lines, and a grep for `Found` missed oxlint's `path:line:col: error`
  format, so three real errors "passed". Run `npx oxlint . ; echo $?`.
- **Lint red on files you didn't change** is usually a stale install: `node_modules` held oxlint
  1.80.0 against a `^1.82.0` pin and reported 388 errors. Compare
  `node -e "console.log(require('./node_modules/oxlint/package.json').version)"` with
  `package.json`, then `npm install`.
- **A unit test red in CI but green locally** can be a stale install too, and one hides failures as
  well as causing them: `node_modules` held jsdom 31.0.1 against the lockfile's 31.3.0, which adds
  `window.matchMedia`, so a fallback to the device's colour scheme read Dark locally and Light in
  CI. Compare the installed versions with `package-lock.json` and run `npm ci` before investigating.
- **Gate a `src/**` change with `npm run format:check` and `npm run build`** as well as tests and
  lint: `build` type-checks the tests, and once caught a typing break the others missed.
- **The full unit suite can fail locally under parallel load and pass in CI.** Before investigating,
  rerun the failing file alone and rerun the whole suite; if both pass, it is load. One exception
  that is real: a test that fails in the suite but passes alone, in file order, is often an
  unconsumed `mockRejectedValueOnce` from the test before it. For the two files that spawn `bash`,
  on Windows, follow [Which bash the tests use](#which-bash-the-tests-use) instead.
- **`vitest run src/` is not `npm test`.** `npm test` also runs the Vitest tests under `scripts/`,
  in jsdom (the `environment` default in `vite.config.ts`'s `test` block) unless a file opts into
  node with `// @vitest-environment node` on line 1. `src/test/setup.ts` loads in both
  environments, so guard any DOM global there with `typeof X !== 'undefined'`.
- **`npm test` never runs the `node:test` suites; `npm run test:scripts` does.** They are the
  canonical scripts' own and `scripts/appearance.test.mjs`, which runs `public/appearance.js` the
  way a browser does (#803). They are listed once, in `scripts/node-test-suites.ts`, and
  `vite.config.ts` excludes the same list from `npm test`. A new one needs no environment header,
  but it must go on that list: left off, `npm test` picks it up and fails it with "No test suite
  found in file". Never run them as a glob (`node --test scripts/*.test.mjs`): that sweeps in the
  Vitest-based files too, and node's runner reports failures for them that aren't real.
- **A new Vitest test under `scripts/` that builds a path from `import.meta.url` needs
  `// @vitest-environment node` on line 1.** Under the configured jsdom environment
  `new URL('../x', import.meta.url)` throws before any test runs, and the file reports "no tests".

## Formatting

- **Run Prettier only on the files you changed**, never on a directory. Over `supabase/` it rewrites
  the Edge Functions (which `deno fmt --check` then fails) and the production auth email templates,
  and local `format:check` catches neither. Over `src/dnd/` it rewrote an unrelated `.html`
  prototype. Before pushing, check `git diff --name-only origin/main` for files you didn't mean to
  touch.
- **Run `npm run format` before `npm run sync:agents`**, never after: `.claude/agents/*.md` is
  formatted and is the source of the generated TOML.

## Edge Functions

- **Run `deno test` from inside `supabase/functions/`.** Deno finds `deno.json` and `deno.lock` from
  the working directory upward, never from a path argument, and a root-invoked run fails on cold
  caches.
- **`deno fmt` owns `supabase/functions/`**, with its own line width. The `format` script's globs
  leave `supabase/` out, but `.prettierignore` does not. Run `deno fmt` from inside
  `supabase/functions/` before pushing: the `Functions` check runs `deno fmt --check` there.
- **A stray `deno.lock` at the repository root**, or a change to `supabase/functions/deno.lock`, can
  appear after a Deno run. Delete or restore it before committing: the committed
  `supabase/functions/deno.lock` is the real one.
- **A new transitive dependency needs `node_modules` rebuilt**, not just `deno install`:
  `rm -rf supabase/functions/node_modules && deno install`. The symptom is `ERR_MODULE_NOT_FOUND`
  for a package that is installed.
- **An untyped `createClient` infers rows as `never`.** Use `.returns<T[]>()`, and derive a parameter
  type from a factory (`type Admin = ReturnType<typeof adminClient>`).
- **The planner graph loaded by `materialize-series`** (series, recurrence, dates, checklist steps,
  field ownership, mappers) needs explicit `.ts` import specifiers, because Deno loads it
  ([Recurrence](recurrence.md)).

## Ports

The maintainer runs several repositories at once, so each owns a fixed set of host ports. The
machine-wide map is `C:\dev\PORTS.md` on the maintainer's Windows machine; this section is the
repository's own record and stands without it. This repository is **slot 3**, holds **Supabase
block k=0 (54320–54329)**, and owns the **private block 41300–41399**. A new port (a test server, a
stub, an inspector) takes the lowest unused number in the private block and is added here. Never
bind a port outside this list, even one that looks idle.

| Port  | Service                                                           | Set in                                                                                    |
| ----- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| 5473  | Vite dev server (`npm run dev`)                                   | `vite.config.ts` `server.port`; `supabase/config.toml` `additional_redirect_urls`         |
| 4473  | `vite preview`, served for E2E locally and in CI                  | `vite.config.ts` `preview.port`; `scripts/e2e-local-setup.ts`; `.github/workflows/ci.yml` |
| 41300 | The app as a Cloudflare Worker (`npm run worker:serve`)           | `scripts/serve-worker.mjs`                                                                |
| 41301 | Pages-to-Worker cutover rehearsal (`npm run test:worker-upgrade`) | `tests/e2e/worker-upgrade.spec.ts`; `playwright.worker-upgrade.config.ts`                 |
| 54320 | Supabase shadow database (`db diff`)                              | `supabase/config.toml` `[db] shadow_port`                                                 |
| 54321 | Supabase API (REST, Auth, Storage, Functions)                     | `[api] port`                                                                              |
| 54322 | Supabase Postgres                                                 | `[db] port`                                                                               |
| 54323 | Supabase Studio                                                   | `[studio] port`                                                                           |
| 54324 | Mailpit web UI                                                    | `[local_smtp] port`                                                                       |
| 54325 | Mailpit SMTP                                                      | `[local_smtp] smtp_port`                                                                  |
| 54326 | Mailpit POP3                                                      | `[local_smtp] pop3_port`                                                                  |
| 54327 | Analytics (Logflare)                                              | `[analytics] port`                                                                        |
| 54328 | Edge-runtime Chrome inspector (instead of the CLI's 8083)         | `[edge_runtime] inspector_port`                                                           |
| 54329 | Connection pooler (disabled locally)                              | `[db.pooler] port`                                                                        |

Vite sets `strictPort` for both servers, so a port already in use stops `npm run dev` or
`vite preview` with an error instead of moving to the next port, where the auth redirect allow-list
no longer matches. The slot's other ports (Postgres 5732–5734, pgAdmin 5350, app 8083) are reserved
for this repository and unused. The `localhost:5473` redirect entry is in production's allow-list too,
because `supabase/config.toml` is production config.

## The local stack

- **Windows WinNAT can reserve every local Supabase port.** `supabase start` fails with `bind: An
attempt was made to access a socket in a way forbidden` on 54322, and
  `netsh int ipv4 show excludedportrange protocol=tcp` shows a range such as 54216–54515. The fix is
  `net stop winnat` then `net start winnat` in an administrator shell. Never move the ports: they
  live in `supabase/config.toml`, which is production config, and the block is allocated to this
  repository ([Ports](#ports)).
- **`npm run test:rls:up` restores a cached stack and doesn't apply new migrations.**
  `npx supabase db reset` does; it targets the local stack by default since Supabase CLI v3.
- **Stopping a background `vite preview` can leave its child listening on 4473**, so the next
  `--strictPort` preview fails while the old process serves whatever `dist/` now holds. Find it with
  `netstat -ano | grep ":4473 .*LISTENING"` and stop it by PID. A background `npm run worker:serve`
  leaves its `workerd` process on 41300 the same way.
- **Rehearsing TOTP needs no dependency.** About 20 lines of `node:crypto` (base32-decode the secret,
  HMAC-SHA1 over the big-endian 30-second counter, dynamic truncation) is a working generator;
  `supabase.auth.mfa.enroll` returns `totp.secret`. `tests/rls/helpers.ts` has the client and
  stack-config patterns.

## Windows shells and scripts

- **`python` is the Microsoft Store stub and hangs** rather than failing, so a `python … || node …`
  fallback never runs. Use Node with a script file.
- **Never pass a script to Git Bash as `spawnSync('bash', ['-c', script])` from Node.** Node quotes
  the argument by MSVCRT rules and MSYS2 parses it by its own, so `\\` collapses and long text
  arrives truncated (#571). Write the script to a file or send it on stdin.
- **Tests that spawn `bash` get whichever one Windows finds first on `PATH`.** These are
  `scripts/backup.test.ts` and `scripts/config-preview.test.ts`. From PowerShell on the maintainer's
  machine that is `C:\Windows\System32\bash.exe`, the WSL launcher; from Git Bash it is Git's own. See
  [Which bash the tests use](#which-bash-the-tests-use).
- **PowerShell's execution policy rejects the `npm.ps1` and `npx.ps1` shims.** Call `npm.cmd` and
  `npx.cmd`.
- **`$TMPDIR` is unset in Git Bash here**, so `"$TMPDIR/x"` resolves to `/`. Use an explicit path.
- **A script outside the repository can't resolve its `node_modules`.** Import by absolute
  `file:///…/node_modules/<package>/…` path.
- **Playwright on Windows turns `/c/Users/...` into `C:cUsers...`.** Write `C:/Users/...` in a
  spec.
- **Don't use `git stash -u` here.** An undeletable empty `.codex-domain-issues/` makes it fail after
  writing the stash, leaving the changes in the tree and a duplicate stash entry. Use a worktree.

### Which bash the tests use

Ask Node, from the same shell that runs the tests, because the tests resolve `bash` through Node:

```bash
node -e "const r = require('child_process').spawnSync('bash', { input: 'uname -s', encoding: 'utf8' }); console.log(r.status, r.stdout, r.stderr)"
```

Git Bash answers `0 MINGW64_NT-...`. Anything else is another bash. On the maintainer's machine the
WSL launcher answers `1` with `execvpe(/bin/bash) failed: No such file or directory`, because the only
WSL distribution there is Docker Desktop's, which has no bash.

These files fail in different ways, so read the output before choosing a remedy:

- **The wrong bash fails nearly everything, every time.** On 2026-12-22 the two files failed 41 of 42
  tests with that `execvpe` line in the output, and passed all 42 with Git Bash first.
- **A timeout in a few tests, different ones each run, is not explained by the wrong bash.** It has
  come up with Git Bash too, including while other test jobs were running. The cause is still open in
  #834.
- **A retry test that prints `rate limited` but lacks the expected `Attempt 1 of 2` line** was seen
  once under Git Bash and hasn't been reproduced. It belongs to #834 too.

For any of them, stop other test jobs and try one standalone run with Git Bash first and two workers.
Run these PowerShell lines in one call, because an agent's shell may not keep `PATH` for the next one.
The second line must print `MINGW64_NT` before the test result means anything:

```powershell
$env:PATH = "C:\Program Files\Git\bin;$env:PATH"
node -e "const r = require('child_process').spawnSync('bash', { input: 'uname -s', encoding: 'utf8' }); console.log(r.status, r.stdout, r.stderr)"
npm.cmd test -- --maxWorkers=2
```

Judge the run by its exit code. This has given a clean full run after intermittent timeouts, but it
isn't a guaranteed fix. If tests still fail this way, add what you saw to #834: which bash Node
resolved, and what else was running. Don't raise a timeout, loosen an assertion, or rerun until it
passes.

## Worktrees

- **A worktree's local `main` goes stale**: `git fetch` doesn't move a branch that isn't checked out
  there. Diff against `origin/main`, and branch with `git checkout -b <topic> origin/main`.
- **Undo a deliberate mutation with an inverse edit**, written in the same step as the mutation,
  never with `git checkout <file>` or `git restore`: those have discarded uncommitted work three
  times. Make a checkpoint commit or a copy first.

## The private wiki

`human-todo` holds only outstanding steps. When an action is done, close its issue, set the board
item to Done, and move its section, ticked and with its result, to the top of `Human-todo-archive`.

Wiki pages are stored with LF line endings, but a machine with `core.autocrlf=true` checks them out
as CRLF. Clone, edit and commit with the same setting throughout: committing with
`core.autocrlf=false` on a default clone rewrites every page. Check `git diff --stat` before
pushing.
