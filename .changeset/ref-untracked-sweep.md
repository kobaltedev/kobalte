---
"@kobalte/core": patch
---

Read the caller's `ref` untracked in every remaining part, as `Button.Root`, `TextField.Input` and `Select.Trigger` already do, so spreading props from a function no longer logs `STRICT_READ_UNTRACKED`.
