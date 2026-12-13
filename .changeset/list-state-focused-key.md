---
"@kobalte/core": patch
---

List state: derive the focused key reset from the collection instead of writing it from an effect (fixes `EFFECT_WRITES_OWN_SOURCE` in Menu, Listbox, Select and Combobox).
