---
"@kobalte/core": patch
---

`NumberField`: honor `readOnly` for the increment/decrement triggers and mouse wheel. Triggers rendered as another element (e.g. `as="div"`) no longer change the value of a `disabled` field.
