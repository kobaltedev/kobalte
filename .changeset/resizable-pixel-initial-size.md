---
"@kobalte/core": patch
---

Fix `Resizable.Panel` pixel `initialSize` (e.g. `"200px"`) resolving to 100% on mount. The root's size is now measured when a panel registers instead of read from a signal that Solid 2 had not flushed yet.
