import { usePublicPalette } from '../theme/publicPalette'
import { AuthCard } from './AuthCard'
import { authChrome } from './authChrome'

/**
 * What stands in for a page whose code could not be loaded (#861). `lazyPage` decides when to show
 * it, and has already tried one reload where that was safe.
 */
export function PageLoadFailed({ offline }: { offline: boolean }) {
  const chrome = authChrome(usePublicPalette())
  return (
    <AuthCard>
      <div role="alert">
        <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>This page didn’t load</h2>
        <p style={{ margin: '0 0 14px', fontSize: 14, lineHeight: 1.5 }}>
          {offline
            ? 'Magic Agenda can’t be reached right now. Reconnect, then reload.'
            : 'Magic Agenda may have been updated since you opened it. Reload to get the current version.'}
        </p>
      </div>
      <button
        type="button"
        onClick={() => window.location.reload()}
        style={{ ...chrome.submit, width: '100%', cursor: 'pointer' }}
      >
        Reload
      </button>
    </AuthCard>
  )
}
