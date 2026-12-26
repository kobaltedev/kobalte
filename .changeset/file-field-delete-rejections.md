---
"@kobalte/core": patch
---

FileField: deleting a file now calls `onFileChange` with an empty `rejectedFiles`, instead of reporting the last rejected files again.
