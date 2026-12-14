---
"@kobalte/core": patch
---

Stop reading reactive props in effect callbacks, which logged `STRICT_READ_UNTRACKED` and sometimes used stale values.

- `NumberField`: changing a controlled `rawValue` no longer logs `STRICT_READ_UNTRACKED`, and every out-of-range controlled value is clamped to `minValue`/`maxValue` (a second out-of-range value was shown unclamped before). A `minValue` or `maxValue` of `0` now clamps too.
- `Resizable.Handle`: a signal-driven `startIntersection`/`endIntersection` no longer logs `STRICT_READ_UNTRACKED` when handles meet, and changing the prop later now adds or removes the intersection. A changed `altKey` now applies to the next drag.
- `Resizable.Panel`: changes to `minSize`, `maxSize`, `collapsible`, `collapsedSize`, `collapseThreshold` and `onResize` after mount are now used; they were captured once at registration.
- `ColorModeProvider`: a signal-driven `storageManager` or `disableTransitionOnChange` no longer logs `STRICT_READ_UNTRACKED`. Changing `disableTransitionOnChange` alone does not re-apply the stored color mode, so it cannot revert a toggled mode.
- `Listbox`, `Select`, `Combobox`: a signal-driven `scrollToItem` on a virtualized list no longer logs `STRICT_READ_UNTRACKED`.
