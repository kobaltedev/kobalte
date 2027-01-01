---
"@kobalte/core": patch
---

`rejectedFiles` in `FileField.Context` has all the files of the last pick or drop which were rejected. Before, a single file field left it unchanged when more than one file was rejected.
