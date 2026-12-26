---
"@kobalte/core": patch
---

Popper: `onCurrentPlacementChange` is now called only when the placement changes. It used to run on every position update, such as each scroll event, with the same placement. The first placement after the popper mounts is still reported. With `forceMount`, reopening with the same placement is not.
