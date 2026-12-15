---
"@kobalte/utils": patch
"@kobalte/core": patch
---

Menu, Tooltip, HoverCard: the pointer grace area no longer counts a point outside the area as inside when it is on the same line as a horizontal edge, and no longer misses points inside a concave area on the line through a vertex.
