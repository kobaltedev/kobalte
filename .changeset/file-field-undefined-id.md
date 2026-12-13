---
"@kobalte/core": patch
---

FileField: fall back to the default id when `id` is explicitly `undefined`, so the root and hidden input don't render `undefined` / `"undefined-input"` ids.
