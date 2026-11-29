### Docs

- **The releases guide now records the two services that still run on the changelog stamp
  commit, and why that is accepted (#680).** `[skip ci]` keeps `CI`, `Version` and the Pages build
  off the `chore(release): v<x.y.z> [skip ci]` commit, but CodeQL default setup and the Supabase
  GitHub integration ignore it. CodeQL's extra scan per release is the price of keeping default
  setup instead of maintaining a `codeql.yml` whose failure to report would block every PR, and the
  Supabase integration has nothing to apply, since the stamp commit changes nothing under
  `supabase/`. The guide also says that the stamp commit normally shows exactly those three checks,
  so any other check there is a sign that `[skip ci]` or a path filter has stopped working.
  `docs/agents/merging.md`'s post-merge step points to the note.
