---
"@kobalte/core": patch
---

`disabled` on `Pagination` now disables `Pagination.Item`, `Pagination.Previous` and `Pagination.Next`. Before, it only set `data-disabled` on the root, and the page could still be changed.
