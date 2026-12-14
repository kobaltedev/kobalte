---
"@kobalte/core": patch
---

Calendar: the visible range moves in the same update as the focused date (keyboard navigation across a month, a controlled `focusedValue`, or a new `minValue`/`maxValue`), so a frame no longer shows the old month around a focused date it doesn't contain. Moving DOM focus onto the already-focused cell no longer calls `onFocusChange` with the same date. When `minValue`/`maxValue` push an uncontrolled focused date into range, that date is no longer reported through `onFocusChange`; it is still kept when the bounds loosen again. Moving focus between two cells no longer toggles the grid's focused state off and on.
