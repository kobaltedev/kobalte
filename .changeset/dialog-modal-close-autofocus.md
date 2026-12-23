---
"@kobalte/core": patch
---

Dialog: calling `event.preventDefault()` in `onCloseAutoFocus` now prevents a modal dialog from moving focus back to `Dialog.Trigger`.
