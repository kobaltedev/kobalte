---
"@kobalte/core": patch
---

Listbox, Select, Combobox, Menu, Tabs and ColorSwatchPicker: moving the highlight only reruns the items losing and gaining it, instead of every item in the collection. This removes the `HUGE_FAN_OUT` dev warning with long lists (#943).
