---
"@kobalte/core": patch
---

Toast: resume the close timers when a toast is removed and neither focus nor the pointer is still inside the list. Dismissing the toast under the pointer or with focus never fired `pointerleave` or `focusout` on the list, so the region stayed paused and the remaining and later toasts never closed.
