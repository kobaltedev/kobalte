---
"@kobalte/core": patch
---

Wait for CSS exit animations before unmounting parts that mount through `createPresence`: Collapsible (and Accordion), Dialog (and AlertDialog and Drawer), Popover (and DatePicker and ColorPicker), Tooltip, HoverCard, Menu (and DropdownMenu, ContextMenu and Menubar), Select, Combobox, NavigationMenu, Toast, Tabs, and the Checkbox and RadioGroup indicators.

DismissableLayer now restores body `pointer-events` as soon as `disableOutsidePointerEvents` turns off, so a modal layer stops blocking the page when it starts closing, not when its exit animation ends.
