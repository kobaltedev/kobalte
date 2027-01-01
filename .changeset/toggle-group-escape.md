---
"@kobalte/core": patch
---

`ToggleGroup` no longer handles the `Escape` key, so pressing it on an item closes a parent `Dialog` or `Popover` without clearing the pressed items.
