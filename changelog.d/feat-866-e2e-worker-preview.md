### Internal

- The required `E2E` check runs its deployed-preview tests against the Cloudflare Worker preview built
  from the pull request's head commit, instead of the Cloudflare Pages preview. It fails, naming the
  commit, when that preview is missing, failed or belongs to another commit, and never tests another
  one in its place. The job can now also read pull request comments, where Cloudflare posts the
  address (#866).

### Docs

- The testing and merging guides describe how `E2E` finds the preview, and what to do when it can't
  (#866).
