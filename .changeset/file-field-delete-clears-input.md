---
"@kobalte/core": patch
---

FileField: deleting a file now sets `FileField.HiddenInput`'s files to the remaining accepted files, including files added earlier or by drag and drop. The same file can be picked again right after it was deleted, and an HTML form no longer submits a deleted file.
