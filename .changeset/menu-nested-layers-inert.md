---
"@kobalte/core": patch
---

menu: a modal `Menu`, `DropdownMenu` or `ContextMenu` no longer hides overlays opened from inside it. A `Popover`, `Select` or other layer portalled out of the open menu content stays out of the inert/`aria-hidden` sweep, so it can be reached by assistive technology and found by role (#766).
