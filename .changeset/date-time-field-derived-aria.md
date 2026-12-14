---
"@kobalte/core": patch
---

DateField and TimeField: segment `aria-label`, `aria-labelledby` and `aria-describedby`, the Input's `aria-describedby`, the segments' valid/placeholder state and each segment's `aria-valuetext` are now derived from props and the value in the same update instead of being copied by effects one update late. A segment's `aria-valuetext` now follows the value: the month no longer grows with every change ("1 – January – February ..."), and the day, year and other segments no longer keep the text they had at mount.
