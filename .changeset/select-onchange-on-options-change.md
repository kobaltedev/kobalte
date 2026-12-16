---
"@kobalte/core": patch
---

`Select` no longer calls `onChange` when its `options` change but the selection stays the same. It still reports the change when a selected option is removed from `options`.
