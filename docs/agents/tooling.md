# Agents, skills, and docs automation

Which documents and agent-facing trees a change has to keep aligned, and which of them are
generated. Read before editing `.mcp.json` or anything under `.claude/`, `.agents/`, or `.codex/`.

`AGENTS.md` is the **canonical agent guide**; `CLAUDE.md` is only an `@AGENTS.md` import so Claude Code
loads the same content. Edit `AGENTS.md` — never duplicate content into `CLAUDE.md`.

The project subagent `code-reviewer` lives in `.claude/agents/`: it reviews diffs against the
app/DB boundary, RLS, recurrence, and DnD correctness rules before merging. Whatever runs the change,
keep `AGENTS.md` and `README.md` aligned when it affects project behavior, commands, or
architecture, and put its release notes in the branch's `changelog.d/<branch-slug>.md` fragment,
never in `CHANGELOG.md` ([Required checks and releases](releases.md)). `ROADMAP.md` is a pointer to
GitHub Issues and holds no item list to update.

**The workflow skills the `shared-skills` block of `AGENTS.md` lists install from the shared
`jwh3times/skills` repository.** Their bodies are identical in every repository that installs
them; what is particular to this one is in the settings files under `docs/agents/` —
`workspace.md`, `issue-tracker.md`, `triage-labels.md`, `human-follow-up.md`, `docs.md`,
`releases.md`, `open-pr.md`, `dev-flow.md`, `handoffs.md`, `merging.md`, `dependabot.md`,
`guard.md` and `test-proof.md` — which
each skill's first step reads and, when one is missing, proposes. Change behavior here by editing a setting; fix a
skill body upstream, then reinstall. The other skills come from one pinned `mattpocock/skills`
snapshot, the same in every repository, and are never edited here either. The install commands for
both are in the `shared-skills` block of `AGENTS.md`.

Never run `npx skills update`: it re-runs the install for every agent it detects, which links
`.claude/skills/<name>` back to its authored source instead of copying it.

- **`open-pr`** takes a finished branch to an open PR: it evaluates the release level, writes the
  branch's `changelog.d/` fragment (`version.yml` stamps it into `CHANGELOG.md` after the merge),
  runs `docs-updater` on the branch's diff, runs the `Fast checks`, pushes, and opens or
  updates the PR. It stops at "PR open"; the maintainer merges.
- **`end-session`** closes a work session: issues and the board brought up to date, human
  follow-ups recorded, `docs-updater` run, `private/` reconciled, memory updated, and the local
  workspace audited against `workspace.md`'s never-remove and safe-to-remove lists. It never pushes
  the public repository; the companion is committed and pushed only through the shared companion
  commit procedure, with the maintainer's approval. A dated document under `private/` is
  **amended, never rewritten**.
- **`docs-updater`** finds where the docs and the code disagree and fixes the docs, following the
  `Doc map` in `docs/agents/docs.md` — what each document owns, when it changes, and which are
  frozen. It replaced the `docs-updater` subagent.
- **`handoff`** and **`lets-go`** (both user-invoked) carry a session between machines through a
  shared Handoffs folder. `/handoff` audits for work not merged to `origin/main`, writes a handoff
  document, marks it active in the folder's `handoff_map.json`, and runs `end-session`; `/lets-go`
  resumes this repository's active handoff after checking its claims against the checkout, and
  clears the entry so it is consumed once. `.agents/skills/handoff/handoff-map.mjs` is the only
  writer of the map. How the folder reaches a machine — a synced folder, or a local mirror pushed
  through the `proton-drive` CLI — is that machine's config (`~/.config/handoffs/config`; see
  `.agents/skills/handoff/machine-config.md`), not this repository's. This `/handoff` is the machine
  handoff, not `mattpocock/skills`' portable-file one that `ask-matt` describes.
- **`what-next`** (read-only, and an agent may run it unasked) reports what to work on next: an
  active handoff waiting for `/lets-go`, work already in flight, ready issues ranked by the
  `Priority order` in `docs/agents/issue-tracker.md` (`Priority`, then the board's order), what
  needs the maintainer, what needs shaping first, and blocks that have cleared — and names the one
  command to run. It changes no issue, label or board field.
- **`land`** (user-invoked) merges a pull request the maintainer has named: it catches the branch
  up, waits for its checks on the current head, merges with the command `docs/agents/merging.md`
  names, then confirms the version tag, the deploys and the issues the merge closed.
- **`dependabot`** reviews the open Dependabot pull requests against `docs/agents/dependabot.md`
  and reports a verdict for each, with its evidence; it posts a verdict, pushes a known fix or
  hands a PR to `land` only on the maintainer's word. Nothing merges a Dependabot PR on its own.

## Two authored trees, two generated trees — opposite directions on purpose

Both Claude Code and Codex are used on this repo, and they read different files. Rather than keep
hand-written copies that drift, each generated tree is produced from an authored one by
`scripts/sync-agents.mjs` (`npm run sync:agents`). The script is shared verbatim with the
maintainer's other repositories — change it in one and copy it to all, never fork it here:

| Authored (edit this)    | Generated (never edit)   | How                                            |
| ----------------------- | ------------------------ | ---------------------------------------------- |
| `.claude/agents/<n>.md` | `.codex/agents/<n>.toml` | frontmatter + body -> `developer_instructions` |
| `.agents/skills/<n>/**` | `.claude/skills/<n>/**`  | copied byte-for-byte; `SKILL.md` gets a banner |

The two rows run in **opposite** directions, and that asymmetry is deliberate, not a typo: each
authored tree is wherever something actually writes to it. Subagents are hand-written under
`.claude/agents/`. Skills are installed by a skills-sync tool (e.g. a Matt Pocock skills sync) that
writes real files straight into `.agents/skills/<n>/` — making that side authored is what keeps
installing or updating a skill a one-way write, with nothing to hand-copy back into `.claude/`.
Claude Code itself only discovers skills by scanning `.claude/skills` from the cwd up to the repo
root, so that side has to be the generated one. Both generated trees are **committed**, so a Codex
or Claude session gets them without running Node.

**Skills used to run the same direction as subagents** (`.claude/skills/` authored,
`.agents/skills/` generated), bridged by OS symlinks so both paths resolved to the same bytes. That
broke for two independent reasons, hit for real in this repo once a skills-sync tool wrote into
`.agents/skills/<n>/` and symlinked `.claude/skills/<n>` back to it:

1. `readdirSync(dir, { withFileTypes: true })` reports a symlinked directory as
   `isSymbolicLink()`, not `isDirectory()`. The sync script's directory walker filtered on
   `isDirectory()`, so it treated every symlinked skill as a single file and handed it to
   `readFileSync` — which throws `EISDIR` once it resolves through the link to a directory.
2. `git config core.symlinks` is `false` on a stock Windows checkout (no symlink privilege), so Git
   cannot store a symlink as a symlink: `git add` on one walks through it and stages the target's
   file contents under the link's path, silently duplicating every byte instead of recording a link.

**Never reintroduce a symlink under `.claude/skills/` or `.agents/skills/`** — either failure mode
comes back. `scripts/sync-agents.mjs` never follows a symlink: one in an authored tree is an error,
and one in a generated tree is reported by `--check` as orphaned and removed (the link, not its
target) by a sync, so a repeat shows up loudly instead of as one of the two failures above.

Rules for this pipeline:

- **`.claude/agents/` and `.agents/skills/` are authored — edit those directly.** `.codex/agents/`
  and `.claude/skills/` are generated — never hand-edit them, run `npm run sync:agents`. The script
  owns every byte in both generated trees, so a file with no source is deleted as stale.
- **Never "adapt" skill prose in transit.** A blind `CLAUDE.md` -> `AGENTS.md` substitution is what
  once produced "edit `AGENTS.md`, never add content to `AGENTS.md`". References to `CLAUDE.md` are
  correct as written for both tools, because it really does exist and really is just an import.
- Of the Claude-only frontmatter keys, only the read-only fact is translated, and only as advice:
  `tools:` without any file-writing tool opens `developer_instructions` with a line saying the
  agent only reads. Nothing enforces it, since Codex runs a subagent in its parent's sandbox and
  ignores a custom agent file's `sandbox_mode`. `model:`, `color:`, and the tool list
  itself are dropped (Claude's tiers name no Codex model; Codex uses
  `agents.default_subagent_model`). The instruction body is a TOML `'''` literal string, falling
  back to an escaped `"""` string only when the body contains `'''` or ends in a quote.
- A generated `SKILL.md` carries its banner as a YAML comment on line 2 — line 1 stays `---`, so the
  frontmatter still parses — rather than as prose after the closing `---`; every other file in a
  skill directory (`references/*.md`, `scripts/*.sh`, `agents/*.yaml`, …) is copied byte-for-byte.
- **Run `npm run format` before `npm run sync:agents`, never after.** The formatter's globs reached
  `**/*.md` in v1.4.4, which is the situation this bullet used to describe hypothetically. Neither
  _generated_ tree is formatted — `.codex/agents/` and `.claude/skills/` are both `.prettierignore`'d, so a
  generated file is never rewritten out from under the script — but `.claude/agents/<n>.md` **is**
  formatted and is the source for `.codex/agents/<n>.toml`. Sync first and the TOML embeds the
  pre-format body, so the next format pass makes it stale and the `Agents` job fails. Landing the
  markdown glob updated exactly one generated file for this reason.
- **`.agents/skills/` is `.prettierignore`'d even though it is authored**, which looks inconsistent
  with the table above until you check `skills-lock.json`: those files are vendored from
  `mattpocock/skills` and `jwh3times/skills` with a `computedHash` per skill. Formatting them would rewrite third-party
  content the installer expects byte-for-byte, and `scripts/check-skills.mjs` fails on the difference. Authored-vs-generated and ours-vs-vendored are separate axes; this directory is
  authored _and_ vendored, and the vendoring wins. `private/` is ignored for a different reason —
  git-ignored and local-only, so CI never sees it and formatting only rewrites security-review
  evidence in the maintainer's checkout.
- The required **`Agents` CI job** runs `npm run test:scripts`, the `node:test` suites: the shared
  scripts' own, and `scripts/appearance.test.mjs` for the app's pre-paint `public/appearance.js`
  (#803). They are listed once in `scripts/node-test-suites.ts`, which `vite.config.ts` also
  excludes from Vitest, so a new suite left off the list fails `npm test` with "No test suite found
  in file"; `npm run sync:agents:check`, which fails on any missing, hand-edited, or orphaned file
  that `sync-agents.mjs` writes (the two generated trees, the shared blocks in `AGENTS.md`, and
  the guard hooks in `.claude/settings.json`), and when the guard's parser rejects
  `docs/agents/guard.md`; `node scripts/check-skills.mjs`, which fails when an installed skill
  differs from `skills-lock.json`, or the lock from the install commands; `npm run check:claude-md`
  (`scripts/check-claude-md.mjs`), which asserts `CLAUDE.md` still contains its `@AGENTS.md`
  import line; `npm run lint:agents` (`scripts/lint-agent-neutrality.mjs`, shared verbatim like
  `sync-agents.mjs`), which fails on wording one tool cannot follow and on links that break once a
  file is mirrored; and `node scripts/check-docs.mjs`, which fails when a local link or anchor
  doesn't resolve, or when the Doc map in [docs.md](docs.md) leaves out a document. The
  `CLAUDE.md` check is repository-specific, so it lives outside the shared scripts; its Vitest test
  is `scripts/check-claude-md.test.mjs`.
- `skills-lock.json` at the repo root is the skills-sync tool's own lockfile (source repo + commit
  hash per installed skill) — committed as installer metadata, untouched by `sync-agents.mjs` and read by `check-skills.mjs`.

Completed implementation plans are archived under `docs/plans/`, `docs/specs/` and
`docs/superpowers/` (see
`docs/README.md`) — they are dated historical records of shipped work, not living documentation;
do not update them to match current code. They are not the only historical folders
(`docs/research/` is another), and not every folder is historical: `docs/README.md` says which
folders under `docs/` are dated records and which are **living** documentation kept current.
`docs/runbooks/` is one of the living ones: those operational procedures must be updated in the
same PR as whatever they describe.

## MCP servers

Everyone working here uses the same MCP servers, declared twice because the two tools read
different files. `.mcp.json` is Claude Code's project file: it asks each user to approve a project
server on first use. `.codex/config.toml` is Codex's project layer, which Codex ignores until the
project is marked `trusted` in the user's `~/.codex/config.toml`. Both files are authored —
`sync-agents.mjs` owns only `.codex/agents/` — so a change to one is made to the other in the same
PR.

| Server                                            | Scope                              | Use it for                                                                                    |
| ------------------------------------------------- | ---------------------------------- | --------------------------------------------------------------------------------------------- |
| Context7 (`https://mcp.context7.com/mcp`)         | committed, both tools              | current docs for Supabase, dnd-kit, Vite, Vitest, Playwright, oxlint, the Supabase CLI, Codex |
| Cloudflare API (`https://mcp.cloudflare.com/mcp`) | maintainer, user scope, both tools | reading Pages deployments, project settings and Bulk Redirects                                |
| The harness's own browser                         | per tool, nothing to configure     | checking a change in a real browser (Claude in Chrome, or Codex's browser)                    |

Context7 needs no account or key. The Cloudflare server signs in with the maintainer's Cloudflare
account through OAuth, so it is not committed. To set it up:

```bash
claude mcp add --transport http --scope user cloudflare-api https://mcp.cloudflare.com/mcp
# then sign in from /mcp inside Claude Code

# Codex: add to ~/.codex/config.toml, then run `codex mcp login cloudflare-api`
# [mcp_servers.cloudflare-api]
# url = "https://mcp.cloudflare.com/mcp"
```

A claude.ai account may already provide Context7 as a connector. The committed server then
duplicates it, which only costs tool-list space. Turn one of them off for this project in `/mcp` if
you want a shorter list.

**Deliberately not used**, and why:

- **A 1Password MCP server.** It returns resolved secret values into the model's context and so
  into the transcript, which is what keeping `op://` references and resolving them with `op run` /
  `op inject` exists to prevent. One ran from an unpinned `npx -y` community package with vault
  access, and was removed.
- **A Supabase MCP server.** Its SQL and management tools act on the hosted project outside
  migrations, the `Config` preview, and the production posture checks (`AGENTS.md`, "When changing
  the schema"). Read production state through those scripts, never by querying it from a session.
- **Git and GitHub MCP servers** (GitKraken, GitHub MCP). Plain `git` and the `gh` CLI are what the
  docs, the skills, and the recorded `gh` workarounds assume. The shared skills accept GitHub MCP
  only as a fallback when `gh` is unavailable. The GitKraken server also exposes checkout and stash
  tools, and those operations have destroyed uncommitted work here before.
- **Personal account connectors** (mail, calendar, drive). They are not project tooling, and
  nothing here should depend on them.

**Adding a server** means a PR that adds it to both files, explains its use in the table above, and
satisfies the two rules in `AGENTS.md`: no secret values and no production changes. A server that
needs credentials is maintainer scope and stays out of both files; never commit a token, even as an
environment-variable default.
