---
"@kobalte/core": patch
---

A `required` `Rating` now blocks its form until it has a value. Before, the hidden input held `0` and always passed validation.
