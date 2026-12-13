---
"@kobalte/core": minor
---

Add a `boundary` to every popper-based component (Popover, Select, Combobox, Search, the menus, Tooltip, HoverCard, NavigationMenu, DatePicker, ColorPicker) and a `PopperBoundaryProvider` to set it once for a whole tree.

Until now the content was only ever kept inside its clipping ancestors within the viewport (floating-ui's default boundary), with `overflowPadding` as the margin. An app that owns only part of the viewport, for example one embedded in a page with its own header and sidebar, had no way to keep portalled content inside its own area.

- `boundary` accepts floating-ui's `Boundary` (an element, a list of elements, or a `Rect` in viewport coordinates) or a function returning one. `null`, or a function returning `null` or `undefined`, means floating-ui's default. A function is called on every position update and never cached, so it follows a layout that moves.
- The value is read once per update and passed to `flip`, `shift` and `size`. `hide` and `arrow` are unchanged.
- `PopperBoundaryProvider`, exported from `@kobalte/core/popper`, sets the default for every popper below it. Precedence: the component's `boundary` prop, then the nearest provider, then floating-ui's default. `boundary={null}` on a component skips the provider. A nested provider without a `boundary` restores the default.

Nothing changes for apps that set neither.
