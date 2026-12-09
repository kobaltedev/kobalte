---
"@kobalte/core": patch
---

Dialog, Popover, Menu, Select and Combobox: aria-hide outside content through `createInertOthers` from `@solid-primitives/interaction` (strategy `"aria-hidden"`) instead of `createHideOutside`. Live regions (`aria-live`, `role="status" | "alert" | "log"`) now stay exposed while a modal is open, a previous `aria-hidden` value is restored on close instead of removed, and `aria-hidden` is not set on an ancestor of the focused element until focus leaves it. An empty list of targets no longer hides the whole page, and a `[data-kb-top-layer]` element stays visible even when it is nested inside content added while the modal is open.
