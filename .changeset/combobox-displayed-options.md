---
"@kobalte/core": patch
---

Derive the Combobox's displayed options instead of relaying them through effects, removing `EFFECT_RELAY_TEAR` and `UNSTABLE_MEMO_OUTPUT` dev diagnostics. The options now stay frozen for the whole exit when selecting an option closes the combobox.
