---
"@kobalte/core": patch
---

Slider (on mount), Tabs (on selection change) and labels rendered as another element (`RadioGroup.Label`, `Select.Label`, ...) no longer log Solid 2 dev diagnostics (`STRICT_READ_UNTRACKED`, `EFFECT_WRITES_OWN_SOURCE`, `EFFECT_RELAY_TEAR`).
