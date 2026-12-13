---
"@kobalte/core": patch
---

Dialog, Popover, Select and Combobox: restore focus to the previously focused element on close when there is no trigger (#768), and keep portalled child layers out of `createInertOthers` so they are not aria-hidden (#766).

