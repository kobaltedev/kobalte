---
"@kobalte/core": patch
---

Resetting a form now clears the files listed in a `FileField` and calls `onFileChange`. Before, only the hidden input was emptied.
