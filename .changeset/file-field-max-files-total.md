---
"@kobalte/core": patch
---

FileField: `maxFiles` now limits the total number of files in a `multiple` field. Files already in the field count toward the limit, so a later selection or drop that would go past it is rejected with `TOO_MANY_FILES`, as a single selection over the limit already was. Deleting a file frees its slot again.

A `multiple` field without `maxFiles` uses the default of `1`, so it now holds one file in total. Before, it accepted one file per selection. Set `maxFiles` to allow more.
