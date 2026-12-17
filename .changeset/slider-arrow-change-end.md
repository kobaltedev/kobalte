---
"@kobalte/core": patch
---

Fix `Slider` reporting the previous value to `onChangeEnd` when a thumb blurs right after an arrow key or PageUp/PageDown press, before the update commits.
