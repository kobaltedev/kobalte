---
"@kobalte/core": patch
---

Pressing `Escape` in the calendar of a `DatePicker` with `selectionMode="range"` now closes the popover when no range selection is in progress. The same applies to a range `Calendar` inside a `Dialog` or `Popover`. While a range is in progress, `Escape` still only cancels it.
