---
"@kobalte/core": patch
---

A menu that stays open after an item is selected no longer takes focus back from a dialog the item opened when the pointer leaves the item. This closed non-modal dialogs, and in Safari left modal dialogs without focus.
