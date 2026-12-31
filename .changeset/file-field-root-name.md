---
"@kobalte/core": patch
---

`FileField` now submits its files under its own `name`. Before, only a `name` on `FileField.HiddenInput` worked.
