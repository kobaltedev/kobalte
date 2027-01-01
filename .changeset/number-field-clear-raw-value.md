---
"@kobalte/core": patch
---

Setting `rawValue` to `NaN` now clears a `NumberField`. Before, it kept showing the old number, although `onRawValueChange` reports `NaN` for an empty field.
