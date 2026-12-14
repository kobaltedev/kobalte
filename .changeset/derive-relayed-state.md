---
"@kobalte/core": patch
---

Derive state that effects used to copy into signals, so readers see it in the same flush instead of one flush late:

- Menubar and NavigationMenu: a menu's open state now follows the menubar value directly. Opening a menu no longer briefly closes and reopens it, and `onOpenChange` fires once per change instead of `true`, `false`, `true` on a single click. The roving `tabindex` of the menubar triggers and the NavigationMenu viewport's expanded state also update in the same flush.
- Listbox, Select, Combobox, Menu and Tabs: changing the `selectionBehavior` prop no longer logs `EFFECT_RELAY_TEAR`.
- Select: changing the trigger's `aria-label` or `aria-labelledby` updates the listbox `aria-labelledby` in the same flush.
- Button, Link, Separator, Divider, MenuTrigger and form labels: the resolved tag name is a memo, so `as` changes no longer show a stale tag name.
- Menubar: a menu that starts open no longer calls `onOpenChange(true)` at mount, and a controlled `open={true}` at mount no longer loops.
- Select: `SelectContextValue` gains a required `registerListboxAriaLabelledBy` member. This only matters to code that builds a Select context by hand.
