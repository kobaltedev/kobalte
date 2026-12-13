---
"@kobalte/core": patch
---

Toast: attach the region hotkey listener once the toast list is mounted. The effect read the list ref without tracking it, so when the list was not mounted yet on its first run (for example inside a `Portal`) the hotkey (`alt+T` by default) never focused the list.
