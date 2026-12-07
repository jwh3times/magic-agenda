### Docs

- **`docs/agents/tooling.md` no longer says a read-only Claude agent gets a read-only Codex
  sandbox.** It said a `tools:` list without a file-writing tool becomes
  `sandbox_mode = "read-only"` in the generated `.codex/agents/` file. The shared `sync-agents.mjs`
  stopped writing that line (jwh3times/skills#145), since Codex runs a subagent in its parent's
  sandbox and ignores the key. Such an agent is now told in its `developer_instructions` that it
  only reads, which is advice, not enforcement.
