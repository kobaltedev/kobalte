---
"@kobalte/core": patch
---

`Popover.Root` accepts `onCurrentPlacementChange` in its types. The callback already ran, but passing it was a type error.
