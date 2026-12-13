---
"@kobalte/core": patch
---

Stop logging `STRICT_READ_UNTRACKED` when props are spread from a function onto any part. Default ids built through a root's or item's `generateId`, one-time initial reads, and reads inside effect callbacks are now untracked. Handler props that were captured once at mount (`onOpenAutoFocus` on Dialog/Popover content; `onCloseAutoFocus`, `onKeyDown`, `onMouseDown`, `onFocusIn` and `onFocusOut` on menu content; `onAutoFocusMenuChange` on Menubar/NavigationMenu; `onChange`, `onChangeEnd` and `getValueLabel` on Slider; `getValueLabel` on ColorWheel; `onPageChange` on Pagination; `onSizesChange` on Resizable; `onActiveSnapPointChange`, `dampFunction` and `velocityFunction` on Drawer) are now read when called, so changing them after mount takes effect.
