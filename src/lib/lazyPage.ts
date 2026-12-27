import { createElement, lazy, type ComponentType } from 'react'
import { PageLoadFailed } from '../pages/PageLoadFailed'
import { buildInfo } from './buildInfo'

/**
 * Lazy-loading a page, with an answer for when its file does not arrive (#861).
 *
 * Every deploy replaces the hashed files, so a tab opened before one asks for files that are gone.
 * An unhandled `lazy()` rejection makes React remove the whole app, which leaves a blank page.
 *
 * A failed import resolves to a page that says so, rather than throwing to an error boundary, so
 * an error thrown while rendering a page that did load behaves as it always has.
 */

const RELOADED_KEY = 'ma-page-load-reloads'
const REACHABILITY_TIMEOUT_MS = 5000

// Whether this document has already opened a lazy page. Those are the pages where someone can
// change something, and a save may still be on its way when they move to another.
let pageOpened = false

/** Whether the server answers. `navigator.onLine` alone calls a dead connection online. */
async function serverAnswers(): Promise<boolean> {
  if (navigator.onLine === false) return false
  try {
    // HEAD, because the service worker leaves anything but GET to the network.
    const response = await fetch('/', {
      method: 'HEAD',
      cache: 'no-store',
      signal: AbortSignal.timeout(REACHABILITY_TIMEOUT_MS),
    })
    return response.ok
  } catch {
    return false
  }
}

/**
 * Take this build's one automatic reload in this tab, or return false when it is spent.
 *
 * The builds are kept as a list, not just the last one. While a deploy spreads, two reloads can
 * get two different builds, and remembering one would let a tab go back and forth between them.
 */
function takeReload(): boolean {
  const build = buildInfo.commit ?? 'unknown'
  try {
    const builds = (sessionStorage.getItem(RELOADED_KEY) ?? '').split(' ').filter(Boolean)
    if (builds.includes(build)) return false
    sessionStorage.setItem(RELOADED_KEY, [...builds, build].join(' '))
    return true
  } catch {
    // With nowhere to remember the reload, a second one could not be prevented.
    return false
  }
}

/** Load a page, or decide what to show instead. Exported for its tests. */
export async function loadPage(load: () => Promise<ComponentType>): Promise<ComponentType> {
  try {
    const page = await load()
    pageOpened = true
    return page
  } catch {
    if (!(await serverAnswers())) return () => createElement(PageLoadFailed, { offline: true })
    if (!pageOpened && takeReload()) {
      window.location.reload()
      // Keep the loading state up until the reload replaces this document.
      return new Promise<never>(() => {})
    }
    return () => createElement(PageLoadFailed, { offline: false })
  }
}

export function lazyPage(load: () => Promise<ComponentType>) {
  return lazy(async () => ({ default: await loadPage(load) }))
}
