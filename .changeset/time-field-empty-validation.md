---
"@kobalte/core": patch
---

`TimeField`: don't mark an empty or cleared field as invalid when `min` is set. A partly filled field is only invalid when no value of the missing segments would be within `min` and `max`.
