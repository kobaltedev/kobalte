---
"@kobalte/core": patch
---

Unmounting a `Tooltip` now cancels its pending open delay, and no longer leaves later tooltips ignoring `openDelay`.
