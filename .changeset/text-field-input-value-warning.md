---
"@kobalte/core": patch
---

Warn in development when `value` or `defaultValue` is passed to `TextField.Input`, `TextField.TextArea`, `PasswordInput.Input` or `ColorField.Input`, including a value that arrives after mount. The root overwrites it, so the field would otherwise render empty without any hint. Set `value` or `defaultValue` on the root instead.
