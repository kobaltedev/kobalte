---
"@kobalte/core": patch
---

A modal `DropdownMenu` no longer takes focus back to its trigger when selecting an item moved it elsewhere, such as to a dialog the item opens. Calling `preventDefault()` in `onCloseAutoFocus` now keeps the trigger from being focused, as documented.
