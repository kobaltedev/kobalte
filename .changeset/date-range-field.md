---
"@kobalte/core": minor
---

Add `DateRangeField` (`@kobalte/core/date-range-field`) and `TimeRangeField` (`@kobalte/core/time-range-field`): a start and an end segmented input that share one label, focus order, validation and form submission. `onChange` receives a complete range or `null`, so the value can be shared with a range `Calendar` or `DatePicker`.

Fix `DateField` clearing every segment when one segment of a complete date is cleared, and not committing when the last placeholder segment is set with the arrow keys.

Fix `TimeField` describing and submitting midnight as "0 AM" and noon as "12 AM" with a 12-hour cycle, and minutes and seconds without a leading zero ("9:5" is now "9:05").
