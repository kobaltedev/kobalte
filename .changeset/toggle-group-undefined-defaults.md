---
"@kobalte/core": patch
---

ToggleGroup: fall back to the default `id`, `orientation` and `selectionMode` when they are passed as `undefined`. Solid 2's `merge` keeps an explicit `undefined`, so `orientation={undefined}` removed `data-orientation` and the arrow keys no longer moved focus.
