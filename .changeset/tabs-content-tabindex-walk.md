---
"@kobalte/core": patch
---

Tabs: `Tabs.Content` checks its content for tabbable elements once per burst of mutations instead of once per mutation, does not walk a panel that is not rendered, and checks a `forceMount` panel again when it is selected or deselected.
