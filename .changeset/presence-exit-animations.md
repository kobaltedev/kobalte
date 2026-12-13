---
"@kobalte/core": patch
---

Wait for CSS exit animations before unmounting parts that mount through `createPresence`: Collapsible (and Accordion), Dialog (and AlertDialog and Drawer), Popover (and DatePicker and ColorPicker), Tooltip, HoverCard, Menu (and DropdownMenu, ContextMenu and Menubar), Select, Combobox, NavigationMenu, Toast, Tabs, and the Checkbox and RadioGroup indicators.

DismissableLayer now restores body `pointer-events` as soon as `disableOutsidePointerEvents` turns off, so a modal layer stops blocking the page when it starts closing, not when its exit animation ends.

Two visible changes to expect:

- Tabs: while the outgoing panel plays its exit animation, two `role="tabpanel"` elements are mounted at once (the outgoing one is not hidden) until the animation settles.
- Timing: in browsers where `element.getAnimations` exists, an exit always waits at least one promise, even when no animation is running. Tests that expect the part to unmount on the very next tick may need an extra flush.
