### Fixed

- **A fast drag across crowded days no longer leaves a card's title half hidden.** While a card is
  carried, the list under the pointer scrolls so it can be placed low in a crowded day, and nothing
  scrolled those lists back afterwards. A quick sweep across the Calendar left the day cells it
  crossed slightly scrolled, with a card's title partly out of view. Now every list goes back to
  where it was when the drag ends: all of them when the drag is cancelled, and all but the one the
  card was dropped into, which keeps its scroll so the card stays where it was put. This applies to
  Calendar and Week day cells, the Inbox and Kanban columns alike. (#595)

### Internal

- The E2E seed takes an opt-in `crowd` count that adds Tasks to the anchor day, so its Calendar cell
  scrolls. The default adds none, so the shared rows every scan and canary counts against are
  unchanged.
