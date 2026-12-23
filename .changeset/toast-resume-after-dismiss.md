---
"@kobalte/core": patch
---

Toast: resume the close timers when the last toast is removed. Dismissing the toast under the pointer or with focus never fired `pointerleave` or `focusout` on the list, so the region stayed paused and later toasts never closed.
