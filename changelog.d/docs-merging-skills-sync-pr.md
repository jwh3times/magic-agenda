### Docs

- **`docs/agents/merging.md` warns that the shared-skills PR is rebuilt while it lands.** The
  `consumers.yml` sync in `jwh3times/skills` rewrites `chore/take-skills` from `main` whenever it
  has something to sync. On #781 it replaced a catch-up within a minute, and the new head carried a
  `test-prover` update the approved head lacked. The guide now says to wait out a running sync
  before catching the PR up, and to diff a moved head against `main` before merging it.
