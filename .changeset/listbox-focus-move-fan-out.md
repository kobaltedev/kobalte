---
"@kobalte/core": patch
---

Listbox, Select and Combobox: moving the highlight only reruns the options losing and gaining it, instead of every option in the list. This removes the `HUGE_FAN_OUT` dev warning with long lists (#943).
