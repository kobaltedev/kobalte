---
"@kobalte/core": patch
---

`FileField` accepts every file with `accept="*/*"`. Before, all files were rejected with `FILE_INVALID_TYPE`.
