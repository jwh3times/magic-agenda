#!/usr/bin/env node
/**
 * Find the Worker preview that Workers Builds deployed from one commit, for the `E2E` job.
 *
 * This repository has no GitHub Deployments, and the build's check run links only to the Cloudflare
 * dashboard. The address is in Cloudflare's comment on the pull request, which opens with a base64
 * JSON block that its visible table is drawn from:
 *
 *   { worker_name, rows: [{ commit_hash, status, deployment_urls: ['https://2c260a39.preview…'] }] }
 *
 * That block is undocumented, so `preview-url.fixtures.json` holds real recordings of it, and any
 * other shape ends in an error that names the commit. **It never falls back to another preview or
 * to production**: a required check that tested the wrong build would pass for the wrong reason.
 */
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

const WORKER = 'magic-agenda'
const CHECK_NAME = `Workers Builds: ${WORKER}`
/** Only a GitHub App's own account can have `[bot]` in its login, so nobody else can pose as it. */
const CLOUDFLARE_LOGIN = 'cloudflare-workers-and-pages[bot]'
/** The base64 JSON block that opens Cloudflare's comment. */
const DATA_BLOCK = /^\[cloudflare-bot-data\]: #(\S+)/
/**
 * One deployment's address, which starts with its id and never changes what it serves. A branch's
 * address follows later pushes, so it is not accepted. The match is also what makes the answer safe
 * to write to `GITHUB_ENV`.
 */
const DEPLOYMENT_URL = /^https:\/\/[0-9a-f]{8}\.preview\.magicagenda\.app$/

const POLL_INTERVAL_MS = 15_000
const BUILD_TIMEOUT_MS = 10 * 60_000
/** Cloudflare updates its comment after the check goes green: 6 s after, on PR #860. */
const COMMENT_TIMEOUT_MS = 2 * 60_000

/** The rows of Cloudflare's comment about this Worker. A block it cannot read has no rows. */
function previewRows(comments) {
  return comments.flatMap((comment) => {
    if (comment.user?.login !== CLOUDFLARE_LOGIN) return []
    const block = DATA_BLOCK.exec(comment.body)
    if (!block) return []
    try {
      const data = JSON.parse(Buffer.from(block[1], 'base64').toString('utf8'))
      return data.worker_name === WORKER ? data.rows.filter(Boolean) : []
    } catch {
      // Not JSON, or JSON of another shape: reading it threw.
      return []
    }
  })
}

/** The address of the deployment built from `sha`, or why there is none to use yet. */
function addressFor(sha, comments) {
  const rows = previewRows(comments)
  const row = rows.find((candidate) => candidate.commit_hash === sha)
  if (!row) {
    const shown = rows.map((candidate) => candidate.commit_hash).join(', ')
    return { missing: `Cloudflare's comment on the pull request shows ${shown || 'no commit'}` }
  }
  const urls = Array.isArray(row.deployment_urls) ? row.deployment_urls : []
  const url = urls.find((candidate) => DEPLOYMENT_URL.test(candidate))
  // The row names a commit from the moment its build starts, so an address beside any other status
  // could still be the last build's.
  if (url && row.status === 'Deployed') return { url }
  const listed = urls.length ? `only ${JSON.stringify(urls)}` : 'no address'
  return { missing: `Cloudflare's comment gives it ${listed}, with the status "${row.status}"` }
}

/**
 * Wait for the preview of `sha` and answer its address, or throw an error that names `sha`.
 *
 * `read` answers what GitHub shows now: the commit's check runs and the pull request's comments.
 */
export async function waitForPreview({ sha, read, now = Date.now, sleep = wait }) {
  let deadline = now() + BUILD_TIMEOUT_MS
  let built = false
  for (;;) {
    const { checkRuns, comments } = await read()
    const build = checkRuns.find((run) => run.name === CHECK_NAME)
    let missing = `no "${CHECK_NAME}" check finished within ${BUILD_TIMEOUT_MS / 60_000} minutes`

    if (build?.status === 'completed') {
      if (build.conclusion !== 'success') {
        throw new Error(`The Worker preview build for ${sha} concluded "${build.conclusion}".`)
      }
      if (!built) deadline = now() + COMMENT_TIMEOUT_MS
      built = true
      const address = addressFor(sha, comments)
      if (address.url) return address.url
      missing = `the build passed, but ${address.missing}`
    }

    if (now() >= deadline) throw new Error(`No Worker preview to test for ${sha}: ${missing}.`)
    await sleep(POLL_INTERVAL_MS)
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function gh(...args) {
  return JSON.parse(
    execFileSync('gh', ['api', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }),
  )
}

async function main() {
  const [sha, pullRequest] = process.argv.slice(2)
  const repo = process.env.GITHUB_REPOSITORY
  if (!sha || !pullRequest) {
    throw new Error('usage: node scripts/preview-url.mjs <head sha> <pull request number>')
  }
  if (!repo) throw new Error('GITHUB_REPOSITORY is unset')

  const url = await waitForPreview({
    sha,
    read: async () => ({
      checkRuns: gh(`repos/${repo}/commits/${sha}/check-runs?per_page=100`).check_runs,
      // --slurp answers a list of pages, so more than 100 comments still parse as one document.
      comments: gh(
        '--paginate',
        '--slurp',
        `repos/${repo}/issues/${pullRequest}/comments?per_page=100`,
      ).flat(),
    }),
  })
  process.stdout.write(url)
}

// Only run the CLI when invoked directly, so importing the lookup in a test does not poll.
// pathToFileURL, not `new URL('file://' + argv[1])`: the manual form does not percent-encode, so a
// checkout path containing a space or a '%' produces a non-matching href and the CLI silently
// refuses to run.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}
