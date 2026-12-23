---
"@kobalte/core": patch
---

A click on a reset button no longer unchecks the inputs of a `Switch`, `Checkbox` or `RadioGroup` that are checked by default, so the form submits what is shown. They also have their default value as soon as `form.reset()` returns.
