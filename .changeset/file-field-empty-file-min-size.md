---
"@kobalte/core": patch
---

FileField: an empty file is now rejected with `FILE_TOO_SMALL` when `minFileSize` is set, instead of bypassing the minimum-size check.
