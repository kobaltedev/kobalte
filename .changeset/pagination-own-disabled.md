---
"@kobalte/core": patch
---

`disabled` on `Pagination.Previous` and `Pagination.Next` now also works when they are rendered as another element, like a `div`: they get `aria-disabled` and `data-disabled`, and clicking them doesn't change the page. When enabled, they can be focused with the keyboard again.
