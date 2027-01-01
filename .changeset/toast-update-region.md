---
"@kobalte/core": patch
---

`toaster.update()` and `toaster.promise()` now keep a toast in its `region`. Before, an updated toast disappeared from a region with a `regionId`. Updating a dismissed toast no longer shows it again.
