---
"@kobalte/core": patch
---

FileField.ItemSize: move to the next unit when rounding reaches 1024, so a file of 1048575 bytes shows `1 MB` instead of `1024 KB`, and keep sizes past the last unit in it (`1024 TB` instead of `1 undefined`).
