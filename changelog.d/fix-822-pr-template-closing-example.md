### Internal

- The pull request template's comment explains the link line with `Closes #<issue>` and
  `Part of #<issue>` instead of `Closes #123`. `/land` reads closing keywords anywhere in a PR's
  body, comments included, so every PR that kept the comment listed #123, an old merged PR, as a
  reference the merge would close, and stopped to ask before merging (#822).
