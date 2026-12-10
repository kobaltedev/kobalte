---
"@kobalte/core": patch
---

Dialog, Popover, Menu, Select and Combobox: aria-hide outside content with `createInertOthers` from `@solid-primitives/interaction` 1.2.0 instead of `createHideOutside`. `[data-kb-top-layer]` and `[data-live-announcer]` stay exposed through its `ignoreSelector`, including ones added while the modal is open. Live regions (`aria-live`, `role="status" | "alert" | "log"`) also stay exposed, a previous `aria-hidden` value is restored on close instead of removed, `aria-hidden` is not set on an ancestor of the focused element until focus leaves it, and stacked modals are tracked per element.
