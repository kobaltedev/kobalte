---
"@kobalte/core": patch
---

Tabs: stop relaying the focused and auto-selected tab through an effect (#812).

The focused tab now follows the selected tab inside the list state's own computation, so mounting Tabs and changing a controlled `value` while the tablist is not focused no longer log `EFFECT_RELAY_TEAR`. With no `value` or `defaultValue`, or when the selected tab is removed, the first enabled tab is now resolved as the selected key in the same flush (no `EFFECT_WRITES_OWN_SOURCE`). `onChange` is still called with it once. A controlled `value` that matches no tab now shows the first enabled tab as selected, even if the parent ignores the `onChange` call that reports it.
