### Docs

- The merging guide now covers a `Version` run that fails at "Create release App token" with
  `401 A JSON web token could not be decoded`: re-running it doesn't help, so the owner sets a new
  release App key in the `release` environment and then re-runs the failed job.
