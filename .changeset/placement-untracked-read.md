---
"@kobalte/core": patch
---

Tooltip, DropdownMenu and HoverCard: read the initial `placement` untracked, so passing a reactive `placement` no longer logs `STRICT_READ_UNTRACKED`.
