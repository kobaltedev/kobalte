---
"@kobalte/core": patch
---

Combobox: the default `countAnnouncement` now returns "N options available" for any count other than one. The `default` branch had no `return`, so the live region was announced empty for 0 or 2 and more options.
