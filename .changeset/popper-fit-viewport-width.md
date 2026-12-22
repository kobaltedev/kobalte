---
"@kobalte/core": patch
---

Popper: `fitViewport` now limits the width of the content to the available width. The positioner's `min-width: max-content` used to win over the `max-width` set by `fitViewport`, so long content in a Tooltip, Popover, Select and other popper-based components overflowed the viewport. With `sameWidth`, the anchor width stays the minimum width (#539).
