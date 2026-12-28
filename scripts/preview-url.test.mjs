import { describe, expect, test } from 'vitest'
import recorded from './preview-url.fixtures.json'
import { waitForPreview } from './preview-url.mjs'

/**
 * Real responses, recorded on 2026-12-27 and trimmed to the fields a lookup could read, with the
 * Cloudflare account id blanked. `deployed` is PR #860. `noAddress` is PR #872, built before the
 * preview domain existed: the build passed and Cloudflare had no address to report.
 */
const { deployed, noAddress } = recorded

/** Answer each poll with the next response, then keep repeating the last one, on a fake clock. */
function lookUp(sha, ...responses) {
  let clock = 0
  let polls = 0
  const result = waitForPreview({
    sha,
    read: async () => responses[Math.min(polls++, responses.length - 1)],
    now: () => clock,
    sleep: async (ms) => {
      clock += ms
    },
  })
  return { result, polls: () => polls, waited: () => clock }
}

const CHECK = 'Workers Builds: magic-agenda'
const MINUTE = 60_000
const PUSHED_NEXT = 'a'.repeat(40)

/** Cloudflare's data block, which opens its comment. */
const BLOCK = /(?<=^\[cloudflare-bot-data\]: #)\S+/

/** The recording with the Worker's own check run changed. */
const withCheck = (recording, change) => ({
  ...recording,
  checkRuns: recording.checkRuns.map((run) => (run.name === CHECK ? { ...run, ...change } : run)),
})

/** The recording with the data block of Cloudflare's Worker comment replaced. */
const withData = (recording, data) => ({
  ...recording,
  comments: recording.comments.map((comment) => ({
    ...comment,
    body: comment.body.replace(BLOCK, data),
  })),
})
const encode = (value) => Buffer.from(JSON.stringify(value), 'utf8').toString('base64')
const decode = (recording) =>
  recording.comments
    .map((comment) => BLOCK.exec(comment.body)?.[0])
    .filter(Boolean)
    .map((data) => JSON.parse(Buffer.from(data, 'base64').toString('utf8')))[0]
const withRow = (recording, change) => {
  const data = decode(recording)
  return withData(recording, encode({ ...data, rows: [{ ...data.rows[0], ...change }] }))
}

describe('waitForPreview', () => {
  test("answers the deployment's own address for the commit under test", async () => {
    await expect(lookUp(deployed.sha, deployed).result).resolves.toBe(
      'https://2c260a39.preview.magicagenda.app',
    )
  })

  test('waits for a build that has not started or finished', async () => {
    const notStarted = { checkRuns: [], comments: [] }
    const building = withCheck(deployed, { status: 'in_progress', conclusion: null })
    const { result, polls } = lookUp(deployed.sha, notStarted, building, deployed)
    await expect(result).resolves.toBe('https://2c260a39.preview.magicagenda.app')
    expect(polls()).toBe(3)
  })

  test("after a second push, waits for the new commit's row instead of using the first's", async () => {
    // Measured on PR #860: Cloudflare updated its comment 6 s after its check went green.
    const caughtUp = withRow(deployed, {
      commit_hash: PUSHED_NEXT,
      deployment_urls: ['https://0badcafe.preview.magicagenda.app'],
    })
    const { result, polls } = lookUp(PUSHED_NEXT, deployed, caughtUp)
    await expect(result).resolves.toBe('https://0badcafe.preview.magicagenda.app')
    expect(polls()).toBe(2)
  })

  test('never uses an address listed beside a commit that is still building', async () => {
    // The row names the new commit as soon as its build starts, and says "Building" until the
    // comment catches up with the green check. An address there could only be an earlier build's.
    const building = withRow(deployed, { status: 'Building' })
    const caughtUp = withRow(deployed, {
      deployment_urls: ['https://0badcafe.preview.magicagenda.app'],
    })
    await expect(lookUp(deployed.sha, building, caughtUp).result).resolves.toBe(
      'https://0badcafe.preview.magicagenda.app',
    )
    await expect(lookUp(deployed.sha, building).result).rejects.toThrow(/status "Building"/)
    const notDeployed = withRow(deployed, { status: 'Build succeeded' })
    await expect(lookUp(deployed.sha, notDeployed).result).rejects.toThrow(
      /status "Build succeeded"/,
    )
  })

  test('fails, naming both commits, when the comment never moves on from another one', async () => {
    const { result, waited } = lookUp(PUSHED_NEXT, deployed)
    await expect(result).rejects.toThrow(new RegExp(`${PUSHED_NEXT}.*shows ${deployed.sha}`, 's'))
    // The build is over, so only the comment is awaited: minutes less than a build gets.
    expect(waited()).toBeLessThanOrEqual(3 * MINUTE)
  })

  test('fails, naming the commit, when no build ever finishes', async () => {
    const building = withCheck(deployed, { status: 'in_progress', conclusion: null })
    const { result, waited } = lookUp(deployed.sha, building)
    await expect(result).rejects.toThrow(deployed.sha)
    expect(waited()).toBeGreaterThanOrEqual(10 * MINUTE)
    expect(waited()).toBeLessThanOrEqual(11 * MINUTE)
  })

  test.each(['failure', 'cancelled', 'timed_out', 'skipped'])(
    'fails at once, naming the commit, when the build ended as %s',
    async (conclusion) => {
      const { result, polls } = lookUp(deployed.sha, withCheck(deployed, { conclusion }))
      await expect(result).rejects.toThrow(new RegExp(`${deployed.sha}.*"${conclusion}"`, 's'))
      expect(polls()).toBe(1)
    },
  )

  test("ignores another Worker's build", async () => {
    const other = { name: 'Workers Builds: other', status: 'completed', conclusion: 'failure' }
    const both = { ...deployed, checkRuns: [other, ...deployed.checkRuns] }
    await expect(lookUp(deployed.sha, both).result).resolves.toBe(
      'https://2c260a39.preview.magicagenda.app',
    )
  })

  test('fails, naming the commit, when the build passed and has no address', async () => {
    await expect(lookUp(noAddress.sha, noAddress).result).rejects.toThrow(
      new RegExp(`${noAddress.sha}.*Build succeeded`, 's'),
    )
  })

  test('ignores a comment that only looks like Cloudflare wrote it', async () => {
    // Anyone can comment on a public pull request, and could point this required check anywhere.
    const url = 'https://0badcafe.preview.magicagenda.app'
    const forged = withRow(deployed, { deployment_urls: [url] }).comments.map((comment) => ({
      ...comment,
      user: { login: 'someone', type: 'User' },
    }))
    const both = { ...deployed, comments: [...forged, ...deployed.comments] }
    await expect(lookUp(deployed.sha, both).result).resolves.toBe(
      'https://2c260a39.preview.magicagenda.app',
    )
    const alone = { ...deployed, comments: forged }
    await expect(lookUp(deployed.sha, alone).result).rejects.toThrow(/shows no commit/)
  })

  test('ignores a comment with no author, and data that does not open the comment', async () => {
    const orphaned = deployed.comments.map((comment) => ({ ...comment, user: null }))
    const quoted = deployed.comments.map((comment) => ({ ...comment, body: `> ${comment.body}` }))
    const comments = [...orphaned, ...quoted]
    await expect(lookUp(deployed.sha, { ...deployed, comments }).result).rejects.toThrow(
      /shows no commit/,
    )
  })

  test("ignores another Worker's comment", async () => {
    const other = withData(deployed, encode({ ...decode(deployed), worker_name: 'other' }))
    await expect(lookUp(deployed.sha, other).result).rejects.toThrow(/shows no commit/)
  })

  test("takes the deployment's own address when others are listed beside it", async () => {
    const row = withRow(deployed, {
      deployment_urls: [
        'https://feat-866-e2e.preview.magicagenda.app',
        'https://2c260a39.preview.magicagenda.app',
      ],
    })
    await expect(lookUp(deployed.sha, row).result).resolves.toBe(
      'https://2c260a39.preview.magicagenda.app',
    )
  })

  test.each([
    ['production', 'https://magicagenda.app'],
    [
      "the branch's address, which follows later pushes",
      'https://my-branch.preview.magicagenda.app',
    ],
    ['another site', 'https://2c260a39.preview.magicagenda.app.example.com'],
    ['a look-alike domain', 'https://2c260a39.previewXmagicagenda.app'],
    ['a look-alike host', 'https://2c260a39Xpreview.magicagenda.app'],
    ['a look-alike top level', 'https://2c260a39.preview.magicagendaXapp'],
    ['a branch address that is all hex', 'https://beef.preview.magicagenda.app'],
    [
      'another site with ours in its path',
      'https://example.com/https://2c260a39.preview.magicagenda.app',
    ],
    ['an address on a second line', 'A=b\nhttps://2c260a39.preview.magicagenda.app'],
    ['an address over HTTP', 'http://2c260a39.preview.magicagenda.app'],
    [
      'an address that carries on to a second line',
      'https://2c260a39.preview.magicagenda.app\nA=b',
    ],
  ])('never answers %s', async (_, url) => {
    const row = withRow(deployed, { deployment_urls: [url] })
    await expect(lookUp(deployed.sha, row).result).rejects.toThrow(
      new RegExp(`${deployed.sha}.*gives it only`, 's'),
    )
  })

  test.each([
    ['is not base64 JSON', 'bm90IGpzb24'],
    ['is null', encode(null)],
    ['has no rows', encode({ worker_name: 'magic-agenda' })],
    ['has rows that are not a list', encode({ worker_name: 'magic-agenda', rows: 'none' })],
    ['has an empty row', encode({ worker_name: 'magic-agenda', rows: [null] })],
    [
      'has a row with no addresses field',
      encode({ worker_name: 'magic-agenda', rows: [{ commit_hash: deployed.sha }] }),
    ],
    [
      'has addresses that are not a list',
      encode({
        worker_name: 'magic-agenda',
        rows: [{ commit_hash: deployed.sha, deployment_urls: 'none' }],
      }),
    ],
  ])('waits, then fails naming the commit, when the data %s', async (_, data) => {
    const broken = withData(deployed, data)
    await expect(lookUp(deployed.sha, broken).result).rejects.toThrow(
      new RegExp(`No Worker preview to test for ${deployed.sha}`),
    )
    await expect(lookUp(deployed.sha, broken, deployed).result).resolves.toBe(
      'https://2c260a39.preview.magicagenda.app',
    )
  })
})
