---
"@kobalte/core": patch
---

A form now submits the files listed in a `FileField`. Before, `FileField.HiddenInput` only held the last pick, so dropped files and earlier picks were missing, and rejected files were submitted.
