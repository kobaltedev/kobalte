---
"@kobalte/core": patch
---

Tabs: derive the focused and auto-selected tab instead of relaying them through an effect (part of #812).

Mounting Tabs, changing a controlled `value` while the tablist is not focused, mounting with no `value` or `defaultValue`, and removing the selected tab no longer log `EFFECT_RELAY_TEAR` or `EFFECT_WRITES_OWN_SOURCE`. The first enabled tab is selected in the same flush when there is no selection or the selected tab is gone, and `onChange` is still called with it once. A controlled `value` that matches no tab still shows no tab selected until the parent accepts the reported tab, as before.
