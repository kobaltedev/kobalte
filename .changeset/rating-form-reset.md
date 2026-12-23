---
"@kobalte/core": patch
---

Resetting the form of a `Rating` without a `defaultValue` sets it back to 0 instead of `undefined`, which made the next arrow key throw. The hidden input keeps the rating's value on reset instead of going empty.
