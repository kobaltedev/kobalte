---
"@kobalte/core": patch
---

FileField: give the hidden input its own id (`<root id>-input`) so `FileField.Label` points at the input and not at the root, and stop the root from rendering its own options (`multiple`, `accept`, `translations`, ...) as attributes on the `div`.
