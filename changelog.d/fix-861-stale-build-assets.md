### Fixed

- A tab left open while Magic Agenda is updated no longer goes blank when it opens a page whose files
  the update replaced. If no page has opened yet, the app reloads itself once to get the current
  version. Otherwise, or if that does not help, it says the page didn't load and offers a Reload
  button. With no connection it says to reconnect first (#861).
- The installed app no longer keeps an HTML page in place of one of its own script or style files. The
  host answers a missing file with the app's HTML and a success status, and the service worker used to
  store that answer, which could leave the app blank on every load. A device that already holds a bad
  copy replaces it once the new version is installed (#861).
- The landing page stays up when its board preview cannot load, and keeps the preview's placeholder
  (#861).
