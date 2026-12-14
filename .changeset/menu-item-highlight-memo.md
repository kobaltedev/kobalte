---
"@kobalte/core": patch
---

Menu, DropdownMenu, ContextMenu, Menubar, Listbox, Select and Combobox items no longer rerun their `data-*` state in every item each time keyboard focus moves, which removes the `UNSTABLE_MEMO_OUTPUT` dev warning on the item `dataset` memo (#829). Each item now memoizes whether it is highlighted, so only the item losing and the item gaining the highlight update. Menu sub triggers, Tabs triggers and ColorSwatchPicker items get the same change.
