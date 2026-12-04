---
"@kobalte/core": patch
---

Form controls can now inherit disabled and read-only state from a grouping component and errors from a form, through internal contexts. `FileField` now reads its disabled state from the form control context.

Fix `DateField` clearing every segment when one segment of a complete date is cleared, and not committing when the last placeholder segment is set with the arrow keys.

Fix `TimeField` describing and submitting midnight as "0 AM" and noon as "12 AM" with a 12-hour cycle, and minutes and seconds without a leading zero ("9:5" is now "9:05").
