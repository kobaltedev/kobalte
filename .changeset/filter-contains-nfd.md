---
"@kobalte/core": patch
---

Combobox: the `contains` filter now finds a match when the input or an option is written in decomposed (NFD) form, such as `e` followed by a combining accent, as `startsWith` and `endsWith` already did.
