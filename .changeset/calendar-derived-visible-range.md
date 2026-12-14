---
"@kobalte/core": patch
---

Calendar: the visible range moves in the same update as the focused date (keyboard navigation across a month, a controlled `focusedValue`, or a new `minValue`/`maxValue`), so a frame no longer shows the old month around a focused date it doesn't contain. Moving DOM focus onto the already-focused cell no longer calls `onFocusChange` with the same date. When `minValue`/`maxValue` push the focused date into range, the constrained date is no longer reported through `onFocusChange` (controlled or uncontrolled, focused or not); an uncontrolled calendar still keeps it when the bounds loosen again. Focusing or clicking the constrained cell does report it. Moving focus between two cells, in one grid or across grids, no longer toggles the calendar's focused state off and on.
