---
"@kobalte/core": patch
---

Popover: move focus into the content on open and back to the trigger on close when not modal, and call `onOpenAutoFocus` and `onCloseAutoFocus` for it. Both only ran through the focus trap, which is enabled for a modal popover only. `ColorPicker.Content` drops its own copy of this, so its handlers are not called twice.
