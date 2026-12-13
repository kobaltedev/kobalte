---
"@kobalte/core": patch
---

Update `@solid-primitives/focus` to 1.1.1, `@solid-primitives/form` to 1.0.2 and `@solid-primitives/presence` to 1.1.1. Presence now unmounts timer-only zero-duration exits in the same reactive flush instead of a `setTimeout(..., 0)` later.
