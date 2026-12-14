---
"@kobalte/core": patch
---

Calendar: a duration with both years and months (in `visibleDuration` or a grid `offset`) now clamps the day once, as `@internationalized/date` did, so Feb 29 plus 1 year and 1 month is Mar 29 instead of Mar 28.
