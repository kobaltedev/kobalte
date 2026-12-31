---
"@kobalte/core": patch
---

`Button`, and the triggers built on it, can now be activated with `Enter` and `Space` when they are rendered as another element, like a `div`. A menu trigger rendered this way can also be focused. If you added a custom `onKeyDown` workaround for non-native buttons without calling `event.preventDefault()`, remove it (or call `preventDefault()`) to avoid firing twice.
