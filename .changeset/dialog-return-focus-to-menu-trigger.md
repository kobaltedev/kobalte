---
"@kobalte/core": patch
---

Closing a modal `Dialog`, `AlertDialog` or `Drawer` that was opened from a menu item now returns focus to the menu's trigger. Focus was lost to the page body because the item no longer existed.
