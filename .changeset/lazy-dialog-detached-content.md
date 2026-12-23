---
"@kobalte/core": patch
---

Dialog, AlertDialog, Popover, Menu, Select, Combobox and other overlays: support content that Solid inserts after its effects run. Opening a lazy-loaded modal could throw `Cannot read properties of null (reading 'querySelectorAll')` and never appear (#958).
