---
"@kobalte/core": patch
---

Toast: `Toast.List` and `Toast` now render `div` elements by default instead of `ol` and `li`. Each toast keeps `role="status"`, which is not allowed on an `li` inside a list, so this resolves the `aria-allowed-role` and `list` axe violations.

Styles that target the toast list or toasts by tag name (for example `ol > li`), or that rely on the browser's default list styles, need to be updated. To keep list markup, set `as="ol"` on `Toast.List` and either wrap each toast in an `li`, or render the toast with `as="li"` and `role={undefined}`. Using `as="li"` on its own brings back the axe violations. The `SwipeEvent` type's `currentTarget` is now `HTMLElement` instead of `HTMLLIElement`.
