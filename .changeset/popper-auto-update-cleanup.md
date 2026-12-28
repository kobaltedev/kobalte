---
"@kobalte/core": patch
---

Stop tracking the position of a popper (`Select`, `DropdownMenu`, `Popover` and others) once its content is unmounted. Its observers and scroll/resize listeners stayed active until the whole component was unmounted.
