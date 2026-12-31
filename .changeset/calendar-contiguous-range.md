---
"@kobalte/core": patch
---

`Calendar` and `DatePicker` in `"range"` mode no longer let a range cross a date marked by `isDateUnavailable` when `minValue` or `maxValue` is not set. Set `allowsNonContiguousRanges` to allow it.
