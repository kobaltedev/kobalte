---
"@kobalte/core": patch
---

Escape item keys before looking up their elements with `querySelector`. A `Combobox`, `Select`, `Listbox` or `Menu` option whose value contains a double quote or a backslash no longer throws `Invalid selector` when it gets focus.
