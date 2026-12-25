---
"@kobalte/core": patch
---

`Accordion` no longer handles the Escape key, so pressing it on a trigger closes a parent `Dialog` or `Popover`. Escape also no longer collapses the expanded items of a `collapsible` or `multiple` accordion.
