---
"@kobalte/core": patch
---

TextField and Select: read the caller's `ref` untracked in `TextField.Input`, `TextField.TextArea` and `Select.Trigger`, so spreading props from a function no longer logs `STRICT_READ_UNTRACKED`.
